/**
 * Meeting client: WebRTC "mesh" calls (everyone connects directly to everyone).
 *
 * - Socket.IO (same server as the API) is used only to find each other and pass messages.
 * - Each connection gets one audio and one video transceiver up front. Muting, turning the
 *   camera off and screen sharing just swap tracks with replaceTrack(), so no renegotiation
 *   is needed and the newcomer is always the one who sends the offer (no "glare").
 */
import { io, type Socket } from "socket.io-client";

export interface MediaState { mic: boolean; cam: boolean; hand: boolean; sharing: boolean }
export interface PeerInfo extends MediaState { id: string; name: string; member: string; initials: string; joinedAt: number }
export interface Peer extends PeerInfo {
  stream: MediaStream;
  conn: RTCPeerConnectionState | "new";
  /** How the call reached this person: straight between browsers, or through the TURN relay. */
  via?: "direct" | "relay";
  /** Gave up after retrying: their network (or ours) blocks the call. */
  blocked?: boolean;
}
export interface ChatMessage { id: string; from: string; name: string; member: string; text: string; at: number }
export type MeetEvent =
  | { type: "toast"; text: string }
  | { type: "reaction"; from: string; name: string; emoji: string }
  | { type: "askUnmute"; name: string };

/** Plain-language reason a microphone or camera couldn't be used. */
export function mediaError(e: unknown, what: "Microphone" | "Camera") {
  const n = (e as { name?: string })?.name;
  if (n === "NotAllowedError" || n === "SecurityError") return `${what} access is blocked for this site. Click the lock (or settings) icon next to the address, allow the ${what.toLowerCase()}, then try again.`;
  if (n === "NotFoundError" || n === "OverconstrainedError") return `No ${what.toLowerCase()} was found. Plug one in or check it isn't switched off.`;
  if (n === "NotReadableError" || n === "AbortError") return `Your ${what.toLowerCase()} is being used by another app (Zoom, Teams, WhatsApp…). Close it and try again.`;
  return `${what} couldn't be started.`;
}

type Status = "connecting" | "joined" | "reconnecting" | "error" | "left";
interface Conn { pc: RTCPeerConnection; initiator: boolean; pending: RTCIceCandidateInit[]; chain: Promise<void>; restarts: number; dropTimer?: ReturnType<typeof setTimeout>; attemptAt: number }
type Signal = { sdp?: RTCSessionDescriptionInit; candidate?: RTCIceCandidateInit; restart?: boolean };

/** Bitrate caps so calls stay smooth on slower connections (a mesh sends your video to everyone). */
const CAM_BPS = 450_000, SCREEN_BPS = 1_200_000;
/** Add ?relay=1 to a meeting link to force every connection through the TURN relay (for testing). */
const forceRelay = () => typeof location !== "undefined" && new URLSearchParams(location.search).get("relay") === "1";

export const REACTIONS = ["👍", "👏", "😂", "❤️", "🎉", "😮"];
export const canShareScreen = () => typeof navigator !== "undefined" && !!navigator.mediaDevices?.getDisplayMedia;

/** Ask for camera and/or mic, falling back gracefully if one is missing or blocked. */
export async function getLocalMedia(wantMic: boolean, wantCam: boolean) {
  const md = navigator.mediaDevices;
  if (!md?.getUserMedia) return { mic: null, cam: null, error: "This browser can't use a camera or microphone here (it needs https)." };
  // Clear voices: cancel echo from speakers, reduce background noise, even out volume.
  const AUDIO = { echoCancellation: true, noiseSuppression: true, autoGainControl: true };
  // 640×360 is plenty for meeting tiles and much lighter on mobile data.
  const video = { width: { ideal: 640 }, height: { ideal: 360 }, frameRate: { ideal: 20, max: 24 } };
  let mic: MediaStreamTrack | null = null, cam: MediaStreamTrack | null = null, error = "";
  if (wantMic || wantCam) {
    try {
      const s = await md.getUserMedia({ audio: wantMic ? AUDIO : false, video: wantCam ? video : false });
      mic = s.getAudioTracks()[0] ?? null; cam = s.getVideoTracks()[0] ?? null;
    } catch {
      // Try each on its own so one blocked device doesn't block the other.
      if (wantMic) try { mic = (await md.getUserMedia({ audio: AUDIO })).getAudioTracks()[0] ?? null; } catch (e) { error = mediaError(e, "Microphone"); }
      if (wantCam) try { cam = (await md.getUserMedia({ video })).getVideoTracks()[0] ?? null; } catch (e) { error = (error ? error + " " : "") + mediaError(e, "Camera"); }
    }
  }
  return { mic, cam, error };
}

export class MeetingClient {
  status: Status = "connecting";
  error = "";
  selfId = "";
  peers = new Map<string, Peer>();
  chat: ChatMessage[] = [];
  recorders: string[] = [];
  unread = 0;
  chatOpen = false;
  state: MediaState;
  mic: MediaStreamTrack | null;
  cam: MediaStreamTrack | null;
  screen: MediaStreamTrack | null = null;
  /** What your own tile shows: your camera (not your shared screen). */
  camView: MediaStream | null = null;
  /** Your shared screen, so you can see what everyone else sees. */
  screenView: MediaStream | null = null;
  version = 0;

  private socket: Socket;
  private conns = new Map<string, Conn>();
  private iceServers: RTCIceServer[] = [];
  /** True when the server gave us a TURN relay; without one, people on strict networks can't connect. */
  hasRelay = true;
  /** Why your microphone isn't available (blocked, missing, busy), shown as a banner. Empty when fine. */
  micError = "";
  private listeners = new Set<() => void>();
  private joinedOnce = false;
  onEvent: (e: MeetEvent) => void = () => {};

  private watchdog = setInterval(() => {
    for (const [id, c] of this.conns) {
      if (c.pc.connectionState !== "connected" && Date.now() - c.attemptAt > 20_000) this.restart(id);
    }
  }, 5000);

  /** True when joining with a typed name instead of an account. */
  private guest = false;
  /** `token` for team members; `guestName` for people joining without an account. */
  constructor(private room: string, token: string, mic: MediaStreamTrack | null, cam: MediaStreamTrack | null, start: { mic: boolean; cam: boolean }, guestName = "") {
    this.mic = mic;
    this.guest = !token;
    this.cam = cam;
    if (mic) { mic.enabled = start.mic; this.watchMic(mic); }
    this.state = { mic: !!mic && start.mic, cam: !!cam && start.cam, hand: false, sharing: false };
    if (cam && !start.cam) { cam.stop(); this.cam = null; }
    this.updateCamView();
    this.socket = io({ path: "/socket.io", auth: token ? { token } : { guestName }, transports: ["websocket", "polling"] });
    // Add ?debug to a meeting link to inspect connections from the browser console (window.__meet).
    if (new URLSearchParams(location.search).has("debug")) (window as unknown as { __meet?: MeetingClient }).__meet = this;
    this.wire();
  }

  /* ---------- store plumbing for React (useSyncExternalStore) ---------- */
  subscribe = (fn: () => void) => { this.listeners.add(fn); return () => { this.listeners.delete(fn); }; };
  getVersion = () => this.version;
  private changed() { this.version++; this.listeners.forEach(f => f()); }
  private toast(text: string) { this.onEvent({ type: "toast", text }); }

  /* ---------- socket events ---------- */
  private wire() {
    const s = this.socket;
    s.on("connect", () => this.join());
    s.on("connect_error", err => {
      if (err.message === "unauthorized") { this.status = "error"; this.error = !this.guest ? "Your login has expired. Log in again to join." : "Please enter your name (at least 2 letters) to join."; s.disconnect(); }
      else if (this.status !== "left") { this.status = this.joinedOnce ? "reconnecting" : "connecting"; }
      this.changed();
    });
    s.on("disconnect", () => {
      if (this.status === "left" || this.status === "error") return;
      this.status = "reconnecting";
      this.resetConnections();
      this.changed();
    });
    s.on("peer-joined", (p: PeerInfo) => {
      this.peers.set(p.id, { ...p, stream: new MediaStream(), conn: "new" });
      this.toast(`${p.name} joined`);
      this.changed();
    });
    s.on("peer-left", ({ id }: { id: string }) => {
      const p = this.peers.get(id);
      this.closeConn(id);
      this.peers.delete(id);
      if (p) this.toast(`${p.name} left`);
      this.changed();
    });
    s.on("peer-state", ({ id, state, loweredBy }: { id: string; state: MediaState; loweredBy?: string }) => {
      if (id === this.selfId) {
        if (this.state.hand && !state.hand && loweredBy) this.toast(`${loweredBy} lowered your hand`);
        this.state.hand = state.hand;
        this.changed();
        return;
      }
      const p = this.peers.get(id);
      if (!p) return;
      if (state.hand && !p.hand) this.toast(`✋ ${p.name} raised their hand`);
      if (state.sharing && !p.sharing) this.toast(`${p.name} is sharing their screen`);
      Object.assign(p, state);
      this.changed();
    });
    s.on("signal", ({ from, data }: { from: string; data: Signal }) => this.onSignal(from, data));
    s.on("chat", (m: ChatMessage) => {
      this.chat.push(m);
      if (this.chat.length > 200) this.chat.shift();
      if (!this.chatOpen && m.from !== this.selfId) { this.unread++; this.toast(`💬 ${m.name}: ${m.text.slice(0, 80)}`); }
      this.changed();
    });
    s.on("reaction", (r: { from: string; name: string; emoji: string }) => this.onEvent({ type: "reaction", ...r }));
    s.on("ask-unmute", ({ name }: { name: string }) => { if (!this.state.mic) this.onEvent({ type: "askUnmute", name }); });
    s.on("recording", ({ recorders, by, on }: { recorders: string[]; by?: string; on?: boolean }) => {
      this.recorders = recorders;
      if (by) this.toast(on ? `⏺ ${by} started recording this meeting` : `${by} stopped recording`);
      this.changed();
    });
  }

  private join() {
    this.resetConnections();
    this.socket.emit("join", { room: this.room, state: this.state }, (res: { error?: string; self?: PeerInfo; peers?: PeerInfo[]; chat?: ChatMessage[]; recorders?: string[]; iceServers?: RTCIceServer[] }) => {
      if (res.error || !res.self) { this.status = "error"; this.error = res.error || "Couldn't join the meeting."; this.changed(); return; }
      this.selfId = res.self.id;
      this.iceServers = res.iceServers ?? [];
      this.hasRelay = this.iceServers.some(s => !!s.username);
      this.chat = res.chat ?? [];
      this.recorders = res.recorders ?? [];
      this.peers.clear();
      for (const p of res.peers ?? []) this.peers.set(p.id, { ...p, stream: new MediaStream(), conn: "new" });
      this.status = "joined";
      this.joinedOnce = true;
      // Re-announce our state (e.g. after a reconnect while sharing) and call everyone already here.
      this.socket.emit("state", this.state);
      for (const p of res.peers ?? []) this.connect(p.id, true);
      this.changed();
    });
  }

  /* ---------- WebRTC ---------- */
  private currentVideo() { return this.screen ?? (this.state.cam ? this.cam : null); }

  private connect(id: string, initiator: boolean): Conn {
    this.closeConn(id);
    const pc = new RTCPeerConnection({ iceServers: this.iceServers, iceTransportPolicy: forceRelay() ? "relay" : "all" });
    const c: Conn = { pc, initiator, pending: [], chain: Promise.resolve(), restarts: 0, attemptAt: Date.now() };
    this.conns.set(id, c);
    pc.ontrack = e => {
      const p = this.peers.get(id);
      if (!p) return;
      const tracks = p.stream.getTracks().filter(t => t.kind !== e.track.kind);
      p.stream = new MediaStream([...tracks, e.track]); // new object so <video> picks it up
      this.changed();
    };
    pc.onicecandidate = e => { if (e.candidate) this.socket.emit("signal", { to: id, data: { candidate: e.candidate.toJSON() } }); };
    pc.onconnectionstatechange = () => {
      const p = this.peers.get(id);
      const st = pc.connectionState;
      if (p) { p.conn = st; if (st === "connected") p.blocked = false; this.changed(); }
      clearTimeout(c.dropTimer);
      if (st === "connected") { c.restarts = 0; void this.tune(pc); void this.detectRoute(id, pc); }
      // A dropped connection often comes back by itself; if not within 5 s, restart it.
      if (st === "disconnected") c.dropTimer = setTimeout(() => { if (pc.connectionState === "disconnected") this.restart(id); }, 5000);
      if (st === "failed") this.restart(id);
    };
    if (initiator) {
      pc.addTransceiver(this.mic ?? "audio", { direction: "sendrecv" });
      pc.addTransceiver(this.currentVideo() ?? "video", { direction: "sendrecv" });
      void this.offer(id);
    }
    return c;
  }

  /** Try the connection again with fresh network paths (only the person who called sends offers). */
  private restart(id: string) {
    const c = this.conns.get(id);
    const p = this.peers.get(id);
    if (!c) return;
    if (c.restarts >= 3) { if (p && !p.blocked) { p.blocked = true; this.changed(); } return; }
    c.restarts++;
    c.attemptAt = Date.now();
    if (c.initiator) void this.offer(id, true);
    else this.socket.emit("signal", { to: id, data: { restart: true } });
  }

  /** Cap video bitrate: low for cameras, higher for a shared screen so text stays readable. */
  private async tune(pc: RTCPeerConnection) {
    for (const t of pc.getTransceivers()) {
      if (t.receiver.track.kind !== "video" || t.currentDirection === "stopped") continue;
      try {
        const params = t.sender.getParameters();
        if (!params.encodings?.length) continue;
        params.encodings[0].maxBitrate = this.screen ? SCREEN_BPS : CAM_BPS;
        await t.sender.setParameters(params);
      } catch { /* not ready yet; tried again on the next change */ }
    }
  }

  /** Work out whether this person is reached directly or through the relay (shown in People). */
  private async detectRoute(id: string, pc: RTCPeerConnection) {
    try {
      const stats = await pc.getStats();
      let pair: { localCandidateId?: string } | undefined;
      stats.forEach(r => { if (r.type === "transport" && r.selectedCandidatePairId) pair = stats.get(r.selectedCandidatePairId); });
      if (!pair) stats.forEach(r => { if (r.type === "candidate-pair" && r.state === "succeeded" && (r.nominated || r.selected)) pair = r; });
      const local = pair?.localCandidateId ? stats.get(pair.localCandidateId) : undefined;
      const p = this.peers.get(id);
      if (p && local) { p.via = local.candidateType === "relay" ? "relay" : "direct"; this.changed(); }
    } catch { /* stats are optional */ }
  }

  private async offer(id: string, iceRestart = false) {
    const c = this.conns.get(id);
    if (!c) return;
    try {
      const o = await c.pc.createOffer(iceRestart ? { iceRestart: true } : undefined);
      await c.pc.setLocalDescription(o);
      this.socket.emit("signal", { to: id, data: { sdp: c.pc.localDescription?.toJSON() } });
    } catch (e) { console.warn("offer failed", e); }
  }

  private onSignal(from: string, data: Signal) {
    if (!this.peers.has(from)) return;
    const c = this.conns.get(from) ?? this.connect(from, false);
    // Handle one message at a time per person, in order.
    c.chain = c.chain.then(async () => {
      const pc = c.pc;
      try {
        if (data.restart) { if (c.initiator) { c.restarts++; await this.offer(from, true); } return; }
        if (data.sdp) {
          await pc.setRemoteDescription(data.sdp);
          if (data.sdp.type === "offer") {
            for (const t of pc.getTransceivers()) {
              if (t.currentDirection === "stopped") continue;
              t.direction = "sendrecv";
              await t.sender.replaceTrack(t.receiver.track.kind === "audio" ? this.mic : this.currentVideo());
            }
            await pc.setLocalDescription(await pc.createAnswer());
            this.socket.emit("signal", { to: from, data: { sdp: pc.localDescription?.toJSON() } });
          }
          for (const cand of c.pending.splice(0)) await pc.addIceCandidate(cand).catch(() => {});
        } else if (data.candidate) {
          if (pc.remoteDescription) await pc.addIceCandidate(data.candidate).catch(() => {});
          else c.pending.push(data.candidate);
        }
      } catch (e) { console.warn("signal failed", e); }
    });
  }

  private replace(kind: "audio" | "video") {
    const track = kind === "audio" ? this.mic : this.currentVideo();
    for (const { pc } of this.conns.values()) {
      for (const t of pc.getTransceivers()) {
        if (t.receiver.track.kind === kind && t.currentDirection !== "stopped") t.sender.replaceTrack(track).catch(() => {});
      }
      if (kind === "video") void this.tune(pc);
    }
  }

  private closeConn(id: string) {
    const c = this.conns.get(id);
    if (!c) return;
    c.pc.ontrack = c.pc.onicecandidate = c.pc.onconnectionstatechange = null;
    c.pc.close();
    this.conns.delete(id);
  }
  private resetConnections() { for (const id of [...this.conns.keys()]) this.closeConn(id); }
  private updateCamView() { this.camView = this.state.cam && this.cam ? new MediaStream([this.cam]) : null; }
  private sendState() { this.socket.emit("state", this.state); this.changed(); }

  /* ---------- controls ---------- */
  /** Phones can take the microphone away (a call, another app, the browser going to the background). Notice it. */
  private watchMic(t: MediaStreamTrack) {
    t.addEventListener("ended", () => {
      if (this.mic !== t || this.status === "left") return;
      this.mic = null;
      this.state.mic = false;
      this.micError = "Your microphone stopped (a phone call or another app may have taken it). Tap “Turn on microphone” to get it back.";
      this.replace("audio");
      this.sendState();
    });
  }

  /** How loud each person is (0–1), read from the call itself so nothing extra touches the audio. "self" is you. */
  async audioLevels(): Promise<Record<string, number>> {
    const out: Record<string, number> = {};
    let self: number | undefined;
    for (const [id, c] of this.conns) {
      for (const t of c.pc.getTransceivers()) {
        if (t.currentDirection === "stopped" || t.receiver.track.kind !== "audio") continue;
        out[id] = t.receiver.getSynchronizationSources?.()[0]?.audioLevel ?? 0;
        if (self === undefined && this.mic && this.state.mic && c.pc.connectionState === "connected") {
          try {
            (await t.sender.getStats()).forEach(r => { if (r.type === "media-source" && r.kind === "audio" && typeof r.audioLevel === "number") self = r.audioLevel; });
          } catch { /* stats are optional */ }
        }
      }
    }
    out.self = self ?? 0;
    return out;
  }

  async toggleMic() {
    if (!this.mic || this.mic.readyState === "ended") {
      const { mic, error } = await getLocalMedia(true, false);
      if (!mic) { this.micError = error || "Couldn't turn on your microphone."; this.changed(); return; }
      this.micError = "";
      this.mic = mic;
      this.watchMic(mic);
      this.replace("audio");
    } else {
      this.mic.enabled = !this.mic.enabled;
    }
    this.state.mic = this.mic.enabled;
    this.sendState();
  }

  async toggleCam() {
    if (this.state.cam) {
      this.cam?.stop();
      this.cam = null;
      this.state.cam = false;
    } else {
      const { cam, error } = await getLocalMedia(false, true);
      if (!cam) { this.toast(error || "Couldn't turn on your camera."); return; }
      this.cam = cam;
      this.state.cam = true;
    }
    this.updateCamView();
    if (!this.screen) this.replace("video");
    this.sendState();
  }

  async toggleShare() {
    if (this.screen) return this.stopShare();
    try {
      const s = await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: { ideal: 15 } }, audio: false });
      const t = s.getVideoTracks()[0];
      if (!t) return;
      t.contentHint = "detail";
      t.onended = () => this.stopShare();
      this.screen = t;
      this.screenView = new MediaStream([t]);
      this.state.sharing = true;
      this.replace("video");
      this.sendState();
    } catch { /* picker cancelled */ }
  }

  stopShare() {
    if (!this.screen) return;
    this.screen.onended = null;
    this.screen.stop();
    this.screen = null;
    this.screenView = null;
    this.state.sharing = false;
    this.replace("video");
    this.sendState();
  }

  toggleHand() { this.state.hand = !this.state.hand; this.sendState(); }
  lowerHand(id: string) { this.socket.emit("lower-hand", { id }); }
  react(emoji: string) { this.socket.emit("reaction", { emoji }); }
  /** Ask one person (by id) or everyone to unmute: they get a prompt with an Unmute button. */
  askUnmute(to: string | "all") { this.socket.emit("ask-unmute", { to }); }
  sendChat(text: string) { if (text.trim()) this.socket.emit("chat", { text }); }
  setChatOpen(open: boolean) { this.chatOpen = open; if (open) this.unread = 0; this.changed(); }
  setRecording(on: boolean) { this.socket.emit("recording", { on }); }

  /** Every audio track in the call (yours and everyone's), for the recorder. */
  audioTracks() {
    const list = [...this.peers.values()].flatMap(p => p.stream.getAudioTracks());
    if (this.mic) list.push(this.mic);
    return list.filter(t => t.readyState === "live");
  }

  leave() {
    if (this.status === "left") return;
    this.status = "left";
    clearInterval(this.watchdog);
    this.socket.emit("leave");
    this.socket.disconnect();
    this.resetConnections();
    for (const t of [this.mic, this.cam, this.screen]) t?.stop();
    this.mic = this.cam = this.screen = null;
    this.camView = null;
    this.screenView = null;
    this.peers.clear();
    this.changed();
  }
}
