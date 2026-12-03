import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { api, getToken } from "../lib/api";
import { useHub } from "../lib/hub";
import { canShareScreen, getLocalMedia, MeetingClient, REACTIONS, type MeetEvent } from "../lib/meeting";
import { canRecord, MeetingRecorder, type RecTile } from "../lib/recorder";
import { timeOf } from "../lib/time";
import { Avatar } from "../components/Avatar";

const roomTitle = (room: string) => (room === "team" ? "Team meeting room" : "Meeting: " + room.replace(/-/g, " "));

export default function Meet() {
  const { room = "team" } = useParams();
  const { user, authChecked } = useHub();
  const [client, setClient] = useState<MeetingClient | null>(null);
  const [guest, setGuest] = useState("");
  const valid = /^[a-z0-9-]{1,40}$/.test(room);

  if (!valid) return <Shell><h1>That meeting link isn't valid</h1><p className="lede"><Link to="/meetings">Back to meetings</Link></p></Shell>;
  if (!authChecked) return <Shell><p className="lede">Loading…</p></Shell>;
  if (!user && !guest) return <GuestName room={room} onDone={setGuest} />;
  const me = user ? { name: user.name, member: user.member as string | undefined } : { name: guest + " (guest)", member: undefined };
  if (!client) return <Lobby room={room} me={me} guest={user ? "" : guest} onJoin={setClient} />;
  return <Room client={client} room={room} me={me} />;
}

const GUEST_KEY = "choply-guest-name";

/** People without an account join by typing the name everyone will see. */
function GuestName({ room, onDone }: { room: string; onDone: (name: string) => void }) {
  const [name, setName] = useState(() => localStorage.getItem(GUEST_KEY) ?? "");
  const clean = name.replace(/\s+/g, " ").trim();
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (clean.length < 2) return;
    localStorage.setItem(GUEST_KEY, clean);
    onDone(clean);
  };
  return (
    <Shell>
      <h1>{roomTitle(room)}</h1>
      <p className="lede">Type your name to join. It's what everyone in the meeting will see.</p>
      <form className="guestform" onSubmit={submit}>
        <label htmlFor="guestname">Your name</label>
        <input id="guestname" value={name} onChange={e => setName(e.target.value)} maxLength={40} autoComplete="name" autoFocus placeholder="e.g. Ama Mensah" />
        <button type="submit" className="btn" disabled={clean.length < 2}>Continue</button>
      </form>
      <p className="note" style={{ marginTop: 14 }}>You'll show as “{clean || "your name"} (guest)”. Team member? <Link to={`/login?next=/meet/${room}`}>Log in</Link> instead.</p>
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return <section className="band on"><div className="wrap">{children}</div></section>;
}

/* ------------------------------ sound levels ------------------------------ */

/**
 * Listens to audio tracks and reports a level per id: 0 silent, 1–3 speaking (louder = higher).
 * Used for the green "speaking" glow on tiles and the mic test in the lobby.
 */
function useLevels(sources: { id: string; track?: MediaStreamTrack | null; on: boolean }[]) {
  const list = useRef(sources);
  list.current = sources;
  const [levels, setLevels] = useState<Record<string, number>>({});
  useEffect(() => {
    const ctx = new AudioContext();
    const silent = ctx.createGain();
    silent.gain.value = 0;
    silent.connect(ctx.destination); // keeps the analysers running in every browser, without playing anything
    const nodes = new Map<string, { track: MediaStreamTrack; src: MediaStreamAudioSourceNode; an: AnalyserNode; buf: Uint8Array<ArrayBuffer> }>();
    const wake = () => { if (ctx.state === "suspended") void ctx.resume(); };
    window.addEventListener("pointerdown", wake);
    wake();
    const t = setInterval(() => {
      const seen = new Set<string>();
      for (const s of list.current) {
        const track = s.track;
        if (!track || track.readyState !== "live") continue;
        seen.add(s.id);
        const cur = nodes.get(s.id);
        if (cur && cur.track === track) continue;
        cur?.src.disconnect();
        try {
          const src = ctx.createMediaStreamSource(new MediaStream([track]));
          const an = ctx.createAnalyser();
          an.fftSize = 512;
          src.connect(an);
          an.connect(silent);
          nodes.set(s.id, { track, src, an, buf: new Uint8Array(an.fftSize) });
        } catch { /* not ready yet */ }
      }
      for (const [id, n] of nodes) if (!seen.has(id)) { n.src.disconnect(); nodes.delete(id); }
      const next: Record<string, number> = {};
      for (const [id, n] of nodes) {
        n.an.getByteTimeDomainData(n.buf);
        let sum = 0;
        for (const v of n.buf) { const x = (v - 128) / 128; sum += x * x; }
        const rms = Math.sqrt(sum / n.buf.length);
        const on = list.current.find(x => x.id === id)?.on;
        next[id] = on && rms > 0.015 ? (rms > 0.1 ? 3 : rms > 0.045 ? 2 : 1) : 0;
      }
      setLevels(prev => (JSON.stringify(prev) === JSON.stringify(next) ? prev : next));
    }, 150);
    return () => { clearInterval(t); window.removeEventListener("pointerdown", wake); nodes.forEach(n => n.src.disconnect()); void ctx.close(); };
  }, []);
  return levels;
}

function Bars({ level }: { level: number }) {
  return <span className={"lvl l" + level} aria-hidden="true"><i /><i /><i /></span>;
}

/* ------------------------------ lobby ------------------------------ */

function Lobby({ room, me, guest, onJoin }: { room: string; me: { name: string }; guest: string; onJoin: (c: MeetingClient) => void }) {
  const [mic, setMic] = useState(true);
  const [cam, setCam] = useState(true);
  const [media, setMedia] = useState<{ mic: MediaStreamTrack | null; cam: MediaStreamTrack | null; error: string } | null>(null);
  const [inRoom, setInRoom] = useState<string[]>([]);
  const joined = useRef(false);
  const preview = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    let cancelled = false;
    let got: { mic: MediaStreamTrack | null; cam: MediaStreamTrack | null } | null = null;
    getLocalMedia(true, true).then(m => {
      got = m;
      if (cancelled) { m.mic?.stop(); m.cam?.stop(); return; }
      setMedia(m);
      if (!m.mic) setMic(false);
      if (!m.cam) setCam(false);
    });
    api<{ room: string; people: { name: string }[] }[]>("/meet/rooms")
      .then(list => { if (!cancelled) setInRoom(list.find(r => r.room === room)?.people.map(p => p.name) ?? []); })
      .catch(() => {});
    return () => {
      cancelled = true;
      if (!joined.current && got) { got.mic?.stop(); got.cam?.stop(); }
    };
  }, [room]);

  useEffect(() => {
    const v = preview.current;
    if (!v) return;
    v.srcObject = cam && media?.cam ? new MediaStream([media.cam]) : null;
  }, [cam, media]);

  const micLevel = useLevels([{ id: "me", track: media?.mic, on: mic }]).me ?? 0;

  const join = () => {
    joined.current = true;
    onJoin(new MeetingClient(room, guest ? "" : getToken() || "", media?.mic ?? null, media?.cam ?? null, { mic, cam }, guest));
  };

  return (
    <section className="band on"><div className="wrap">
      <h1>{roomTitle(room)}</h1>
      <p className="lede">Check your camera and microphone, then join. {inRoom.length ? <b>In the meeting now: {inRoom.join(", ")}.</b> : "Nobody else is in the meeting yet."}</p>
      <div className="lobby">
        <div className="mtile lobbyprev">
          <video ref={preview} autoPlay playsInline muted className={"mirror" + (cam && media?.cam ? "" : " off")} />
          {!(cam && media?.cam) ? <div className="mav"><span>{initialsOf(me.name)}</span></div> : null}
          <div className="mname">{mic ? "" : "🔇 "}{me.name} (you)</div>
        </div>
        <div className="lobbyside">
          {media === null ? <p className="note">Asking for your camera and microphone… allow them in the browser prompt.</p> : null}
          {media?.error ? <p className="err">{media.error} You can still join, listen and chat.</p> : null}
          {media?.mic ? (
            <div className="mictest" aria-live="polite">
              <span>Mic test:</span>
              <span className={"mictest-bar l" + micLevel}><span /></span>
              <b>{!mic ? "mic off" : micLevel ? "we can hear you ✓" : "say something…"}</b>
            </div>
          ) : null}
          <div className="lobbybtns">
            <button type="button" className={"chip" + (mic ? " on" : "")} aria-pressed={mic} disabled={!media?.mic} onClick={() => setMic(x => !x)}>{mic ? "🎙 Mic on" : "🔇 Mic off"}</button>
            <button type="button" className={"chip" + (cam ? " on" : "")} aria-pressed={cam} disabled={!media?.cam} onClick={() => setCam(x => !x)}>{cam ? "📷 Camera on" : "📷 Camera off"}</button>
          </div>
          <button type="button" className="btn" onClick={join} disabled={media === null}>Join meeting</button>
          <p className="note">In the meeting you can mute, turn your camera on and off, share your screen, raise your hand, react, chat and record. Shortcuts: <kbd>Alt</kbd>+<kbd>A</kbd> mute, <kbd>Alt</kbd>+<kbd>V</kbd> video, <kbd>Alt</kbd>+<kbd>Y</kbd> raise hand.</p>
        </div>
      </div>
    </div></section>
  );
}

/* ------------------------------ room ------------------------------ */

/** Plays one person's voice. Kept apart from the video tiles so their sound never stops when the layout changes. */
function PeerAudio({ stream, onBlocked }: { stream: MediaStream; onBlocked: () => void }) {
  const ref = useRef<HTMLAudioElement>(null);
  const track = stream.getAudioTracks()[0];
  useEffect(() => {
    const a = ref.current;
    if (!a || !track) return;
    a.srcObject = new MediaStream([track]);
    // Browsers (often iPhone Safari) may refuse to play sound until you tap: offer a button then.
    a.play().catch(e => { if ((e as { name?: string })?.name === "NotAllowedError") onBlocked(); });
  }, [track, onBlocked]);
  return <audio ref={ref} autoPlay playsInline className="peeraudio" />;
}

/** Speaking levels for you and everyone, 0 silent to 3 loud, from the call's own measurements. */
function useCallLevels(client: MeetingClient) {
  const [levels, setLevels] = useState<Record<string, number>>({});
  useEffect(() => {
    let busy = false;
    const t = setInterval(() => {
      if (busy) return;
      busy = true;
      client.audioLevels().then(raw => {
        const next: Record<string, number> = {};
        for (const [id, v] of Object.entries(raw)) {
          const on = id === "self" ? client.state.mic : client.peers.get(id)?.mic;
          next[id] = on && v > 0.02 ? (v > 0.2 ? 3 : v > 0.07 ? 2 : 1) : 0;
        }
        setLevels(prev => (JSON.stringify(prev) === JSON.stringify(next) ? prev : next));
      }).catch(() => {}).finally(() => { busy = false; });
    }, 200);
    return () => clearInterval(t);
  }, [client]);
  return levels;
}

interface TileProps {
  id: string; stream: MediaStream | null; self?: boolean; showVideo: boolean; mirror?: boolean;
  name: string; initials: string; mic: boolean; hand: boolean; sharing: boolean; conn?: string; member?: string;
  big?: boolean; reaction?: { emoji: string; key: number }; onVideo: (id: string, v: HTMLVideoElement | null) => void; blocked?: boolean;
  level?: number;
}

function Tile(p: TileProps) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    v.muted = true; // sound plays through PeerAudio, so moving a tile never cuts a voice
    if (v.srcObject !== p.stream) v.srcObject = p.stream;
    if (p.stream) v.play().catch(() => {});
  }, [p.stream]);
  const { id, onVideo } = p;
  useEffect(() => { onVideo(id, ref.current); return () => onVideo(id, null); }, [id, onVideo]);
  const connecting = !p.self && p.conn !== "connected";
  return (
    <div className={"mtile" + (p.big ? " mbig" : "") + (p.level ? " speaking" : "")} data-peer={p.id}>
      <video ref={ref} autoPlay playsInline className={(p.mirror ? "mirror " : "") + (p.showVideo ? "" : "off")} />
      {!p.showVideo ? <div className="mav"><Avatar slug={p.member} fallback={p.initials} className="mavc" /></div> : null}
      <div className="mname">{p.mic ? <Bars level={p.level ?? 0} /> : <span aria-label="Muted" title="Muted">🔇 </span>}{p.name}{p.self && !p.big ? " (you)" : ""}</div>
      {p.hand ? <div className="mhand" title="Hand raised" aria-label="Hand raised">✋</div> : null}
      {p.sharing && !p.big ? <div className="mshare">Sharing screen</div> : null}
      {connecting ? <div className={"mconn" + (p.blocked ? " bad" : "")}>{p.blocked ? "Can't connect: a network is blocking the call" : p.conn === "failed" || p.conn === "disconnected" ? "Reconnecting…" : "Connecting…"}</div> : null}
      {p.reaction ? <div className="mreact" key={p.reaction.key}>{p.reaction.emoji}</div> : null}
    </div>
  );
}

function Room({ client, room, me }: { client: MeetingClient; room: string; me: { name: string; member?: string } }) {
  useSyncExternalStore(client.subscribe, client.getVersion);
  const user = me;
  const navigate = useNavigate();
  const [panel, setPanel] = useState<"chat" | "people" | null>(null);
  const [toasts, setToasts] = useState<{ id: number; text: string }[]>([]);
  const [reactions, setReactions] = useState<Record<string, { emoji: string; key: number }>>({});
  const [reactOpen, setReactOpen] = useState(false);
  const [recording, setRecording] = useState(false);
  const [recFile, setRecFile] = useState<{ url: string; name: string } | null>(null);
  const [, tick] = useState(0);
  const videos = useRef(new Map<string, HTMLVideoElement>());
  const recorder = useRef<MeetingRecorder | null>(null);
  const tilesRef = useRef<RecTile[]>([]);
  const [soundBlocked, setSoundBlocked] = useState(false);
  const [ask, setAsk] = useState<{ name: string; key: number } | null>(null);
  const onSoundBlocked = useCallback(() => setSoundBlocked(true), []);

  const onVideo = useCallback((id: string, v: HTMLVideoElement | null) => { if (v) videos.current.set(id, v); else videos.current.delete(id); }, []);

  // Toasts and floating reactions from the meeting.
  useEffect(() => {
    client.onEvent = (e: MeetEvent) => {
      if (e.type === "toast") {
        const id = Date.now() + Math.random();
        setToasts(t => [...t.slice(-3), { id, text: e.text }]);
        setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 4500);
      } else if (e.type === "askUnmute") {
        const key = Date.now();
        setAsk({ name: e.name, key });
        setTimeout(() => setAsk(a => (a?.key === key ? null : a)), 20000);
      } else {
        const key = Date.now() + Math.random();
        const who = e.from === client.selfId ? "self" : e.from;
        setReactions(r => ({ ...r, [who]: { emoji: e.emoji, key } }));
        setTimeout(() => setReactions(r => (r[who]?.key === key ? (({ [who]: _, ...rest }) => rest)(r) : r)), 3000);
      }
    };
    return () => { client.onEvent = () => {}; };
  }, [client]);

  const saveRecording = useCallback(async () => {
    const r = recorder.current;
    if (!r) return;
    recorder.current = null;
    setRecording(false);
    client.setRecording(false);
    const file = await r.stop();
    const url = URL.createObjectURL(file);
    setRecFile({ url, name: file.name });
    const a = document.createElement("a");
    a.href = url; a.download = file.name; a.click();
  }, [client]);

  const leave = useCallback(async () => {
    if (recorder.current) await saveRecording();
    client.leave();
    navigate("/meetings");
  }, [client, navigate, saveRecording]);

  // Leave the call when this page goes away (tab closed or navigated elsewhere).
  useEffect(() => {
    let alive = true;
    const bye = () => client.leave();
    window.addEventListener("pagehide", bye);
    return () => {
      alive = false;
      window.removeEventListener("pagehide", bye);
      // React's StrictMode remounts once in development; only leave if we really unmounted.
      setTimeout(() => { if (!alive) { if (recorder.current) void saveRecording(); client.leave(); } }, 0);
    };
  }, [client, saveRecording]);
  useEffect(() => { if (!recording) return; const t = setInterval(() => tick(x => x + 1), 1000); return () => clearInterval(t); }, [recording]);

  const s = client.state;
  const peers = [...client.peers.values()].sort((a, b) => a.joinedAt - b.joinedAt);

  const toggleRecord = useCallback(() => {
    if (recorder.current) { void saveRecording(); return; }
    const r = new MeetingRecorder(() => tilesRef.current, () => client.audioTracks(), roomTitle(room));
    try { r.start(); } catch { setToasts(t => [...t, { id: Date.now(), text: "This browser can't record. Try Chrome or Edge." }]); return; }
    recorder.current = r;
    setRecording(true);
    setRecFile(null);
    client.setRecording(true);
  }, [client, room, saveRecording]);

  // Keyboard shortcuts (like Zoom), ignored while typing.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!e.altKey || (e.target as HTMLElement)?.closest("input,textarea")) return;
      const k = e.key.toLowerCase();
      if (k === "a") { e.preventDefault(); void client.toggleMic(); }
      else if (k === "v") { e.preventDefault(); void client.toggleCam(); }
      else if (k === "y") { e.preventDefault(); client.toggleHand(); }
      else if (k === "h") { e.preventDefault(); setPanel(p => (p === "chat" ? null : "chat")); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [client]);
  useEffect(() => { client.setChatOpen(panel === "chat"); }, [client, panel]);

  const self = { id: "self", stream: client.camView, self: true, showVideo: !!client.camView, mirror: true, name: user?.name ?? "You", initials: initialsOf(user?.name), member: user?.member, mic: s.mic, hand: s.hand, sharing: s.sharing };
  const sharer = s.sharing ? null : peers.find(p => p.sharing) ?? null;
  const galleryPeers = peers.filter(p => p !== sharer);
  const levels = useCallLevels(client);
  const mutedPeers = peers.filter(p => !p.mic);

  // What the recorder draws (kept fresh on every render).
  tilesRef.current = [
    ...(s.sharing ? [{ video: videos.current.get("self-screen") ?? null, name: (user?.name ?? "You") + " (screen)", initials: self.initials, showVideo: true, mic: s.mic, hand: false, spotlight: true, mirror: false }] : []),
    ...(sharer ? [{ video: videos.current.get(sharer.id) ?? null, name: sharer.name + " (screen)", initials: sharer.initials, showVideo: true, mic: sharer.mic, hand: sharer.hand, spotlight: true, mirror: false }] : []),
    { video: videos.current.get("self") ?? null, name: self.name, initials: self.initials, showVideo: self.showVideo, mic: s.mic, hand: s.hand, spotlight: false, mirror: true },
    ...galleryPeers.map(p => ({ video: videos.current.get(p.id) ?? null, name: p.name, initials: p.initials, showVideo: p.cam || p.sharing, mic: p.mic, hand: p.hand, spotlight: false, mirror: false })),
  ];

  if (client.status === "error") {
    return <Shell><h1>Couldn't join the meeting</h1><p className="lede">{client.error}</p><p style={{ marginTop: 20 }}><Link className="btn" to="/meetings">Back to meetings</Link></p></Shell>;
  }

  const recSecs = recorder.current ? Math.floor((Date.now() - recorder.current.startedAt) / 1000) : 0;
  const hands = [{ id: "self", name: "You", hand: s.hand }, ...peers].filter(p => p.hand);
  const count = peers.length + 1;

  return (
    <div className="meet">
      <div className="meet-top">
        <b>{roomTitle(room)}</b>
        <span className="mt-meta">{count} {count === 1 ? "person" : "people"}{client.status !== "joined" ? (client.status === "reconnecting" ? " · Reconnecting…" : " · Connecting…") : ""}</span>
        {client.recorders.length ? <span className="mt-rec" role="status">● Recording{recording ? ` ${fmtSecs(recSecs)}` : ""} · {client.recorders.join(", ")}</span> : null}
        {hands.length ? <span className="mt-hands">✋ {hands.map(h => h.name).join(", ")}</span> : null}
        <span className="mt-right">
          {recFile ? <a className="linkbtn" href={recFile.url} download={recFile.name}>Download recording</a> : null}
          <CopyLink />
        </span>
      </div>

      {!client.hasRelay && client.status === "joined" ? (
        <div className="relaywarn" role="status">No relay server is set up yet, so people on mobile data or strict Wi-Fi may not be able to see or hear each other.</div>
      ) : null}
      {client.status === "joined" && (!client.mic || client.micError) ? (
        <div className="micwarn" role="alert">
          <span>🎙 {client.micError || "Your microphone isn't on, so nobody can hear you."}</span>
          <button type="button" className="btn sm" onClick={() => void client.toggleMic()}>Turn on microphone</button>
        </div>
      ) : null}
      {soundBlocked ? (
        <div className="soundwarn" role="alert">
          <span>🔈 Your browser paused the sound from the others.</span>
          <button type="button" className="btn sm" onClick={() => {
            document.querySelectorAll<HTMLAudioElement>("audio.peeraudio").forEach(a => void a.play().catch(() => {}));
            setSoundBlocked(false);
          }}>Turn on sound</button>
        </div>
      ) : null}
      <div className="meet-main">
        <div className={"stage" + (sharer || s.sharing ? " spot" : "")}>
          {sharer ? (
            <div className="spotlight">
              <Tile id={sharer.id} stream={sharer.stream} showVideo name={`${sharer.name} (screen)`} initials={sharer.initials} mic={sharer.mic} hand={sharer.hand} sharing conn={sharer.conn} blocked={sharer.blocked} big reaction={reactions[sharer.id]} onVideo={onVideo} level={levels[sharer.id]} />
            </div>
          ) : s.sharing ? (
            <div className="spotlight selfspot">
              <div className="sharebar" role="status">
                <span><b>● You're sharing your screen.</b> Everyone sees what's shown below. Tip: share a window or tab, not your whole screen, to avoid a mirror effect.</span>
                <button type="button" className="btn sm" onClick={() => client.stopShare()}>Stop sharing</button>
              </div>
              <Tile id="self-screen" stream={client.screenView} self showVideo name="Your screen (what everyone sees)" initials={self.initials} mic={s.mic} hand={false} sharing big onVideo={onVideo} />
            </div>
          ) : null}
          <div className={"gallery n" + Math.min(count, 9)}>
            <Tile {...self} reaction={reactions.self} onVideo={onVideo} level={levels.self} />
            {galleryPeers.map(p => (
              <Tile key={p.id} id={p.id} stream={p.stream} showVideo={p.cam || p.sharing} name={p.name} initials={p.initials} member={p.member} mic={p.mic} hand={p.hand} sharing={p.sharing} conn={p.conn} blocked={p.blocked} reaction={reactions[p.id]} onVideo={onVideo} level={levels[p.id]} />
            ))}
          </div>
        </div>

        {panel ? (
          <aside className="mpanel" aria-label={panel === "chat" ? "Chat" : "Participants"}>
            <div className="mp-head"><h3>{panel === "chat" ? "Chat" : `People (${count})`}</h3><button type="button" className="eb-x" aria-label="Close panel" onClick={() => setPanel(null)}>×</button></div>
            {panel === "people" && mutedPeers.length ? (
              <div className="askall"><button type="button" className="btn sm ghost" onClick={() => { client.askUnmute("all"); setToasts(t => [...t, { id: Date.now(), text: "Asked everyone who's muted to unmute" }]); }}>🎙 Ask everyone to unmute</button></div>
            ) : null}
            {panel === "chat" ? <Chat client={client} /> : (
              <ul className="plist">
                <li><Avatar slug={user?.member} fallback={self.initials} className="pav" /><span>You</span><span className="picons">{s.hand ? "✋ " : ""}{s.mic ? "🎙" : "🔇"} {s.cam ? "📷" : ""}{s.sharing ? " 🖥" : ""}</span></li>
                {peers.map(p => (
                  <li key={p.id}><Avatar slug={p.member} fallback={p.initials} className="pav" /><span>{p.name}<small className="pvia">{p.conn === "connected" ? (p.via === "relay" ? "connected via relay" : p.via === "direct" ? "connected directly" : "connected") : p.blocked ? "can't connect" : "connecting…"}</small></span>
                    <span className="picons">{p.hand ? <button type="button" className="linkbtn" onClick={() => client.lowerHand(p.id)}>Lower ✋</button> : null}{!p.mic ? <button type="button" className="linkbtn" onClick={() => { client.askUnmute(p.id); setToasts(t => [...t, { id: Date.now(), text: `Asked ${p.name} to unmute` }]); }}>Ask to unmute</button> : null} {p.mic ? <Bars level={levels[p.id] ?? 0} /> : "🔇"} {p.cam ? "📷" : ""}{p.sharing ? " 🖥" : ""}</span></li>
                ))}
              </ul>
            )}
          </aside>
        ) : null}
      </div>

      <div className="meet-bar" role="toolbar" aria-label="Meeting controls">
        <CtlBtn on={s.mic} icon={s.mic ? "🎙" : "🔇"} label={s.mic ? "Mute" : "Unmute"} onClick={() => void client.toggleMic()} off={!s.mic} />
        <CtlBtn on={s.cam} icon="📷" label={s.cam ? "Stop video" : "Start video"} onClick={() => void client.toggleCam()} off={!s.cam} />
        {canShareScreen() ? <CtlBtn on={s.sharing} icon="🖥" label={s.sharing ? "Stop share" : "Share screen"} onClick={() => void client.toggleShare()} accent={s.sharing} /> : null}
        <CtlBtn on={s.hand} icon="✋" label={s.hand ? "Lower hand" : "Raise hand"} onClick={() => client.toggleHand()} accent={s.hand} />
        <div className="reactwrap">
          <CtlBtn on={reactOpen} icon="😀" label="React" onClick={() => setReactOpen(o => !o)} />
          {reactOpen ? <div className="reactpop">{REACTIONS.map(r => <button type="button" key={r} aria-label={`React ${r}`} onClick={() => { client.react(r); setReactOpen(false); }}>{r}</button>)}</div> : null}
        </div>
        <CtlBtn on={panel === "chat"} icon="💬" label="Chat" badge={client.unread} onClick={() => setPanel(p => (p === "chat" ? null : "chat"))} />
        <CtlBtn on={panel === "people"} icon="👥" label={`People`} badge={count} badgeQuiet onClick={() => setPanel(p => (p === "people" ? null : "people"))} />
        {canRecord() ? <CtlBtn on={recording} icon="⏺" label={recording ? "Stop recording" : "Record"} onClick={toggleRecord} accent={recording} /> : null}
        <button type="button" className="mctl leave" onClick={() => void leave()}><span className="ic">⏏</span><span>Leave</span></button>
      </div>

      {ask && !s.mic ? (
        <div className="askprompt" role="alertdialog" aria-label="Asked to unmute">
          <span>🎙 <b>{ask.name}</b> is asking you to unmute.</span>
          <button type="button" className="btn sm" onClick={() => { void client.toggleMic(); setAsk(null); }}>Unmute</button>
          <button type="button" className="linkbtn" onClick={() => setAsk(null)}>Not now</button>
        </div>
      ) : null}
      {peers.map(p => <PeerAudio key={p.id} stream={p.stream} onBlocked={onSoundBlocked} />)}
      <div className="toasts" aria-live="polite">{toasts.map(t => <div className="toast" key={t.id}>{t.text}</div>)}</div>
    </div>
  );
}

function CtlBtn({ on, icon, label, onClick, badge, badgeQuiet, off, accent }: { on: boolean; icon: string; label: string; onClick: () => void; badge?: number; badgeQuiet?: boolean; off?: boolean; accent?: boolean }) {
  return (
    <button type="button" className={"mctl" + (off ? " off" : "") + (accent ? " accent" : "")} aria-pressed={on} onClick={onClick}>
      <span className="ic">{icon}{badge ? <span className={"badge" + (badgeQuiet ? " quiet" : "")}>{badge}</span> : null}</span>
      <span>{label}</span>
    </button>
  );
}

function Chat({ client }: { client: MeetingClient }) {
  const [text, setText] = useState("");
  const list = useRef<HTMLDivElement>(null);
  const n = client.chat.length;
  useEffect(() => { list.current?.scrollTo({ top: list.current.scrollHeight }); }, [n]);
  const send = (e: FormEvent) => { e.preventDefault(); client.sendChat(text); setText(""); };
  return (
    <>
      <div className="chatlist" ref={list}>
        {n ? client.chat.map(m => (
          <div className={"cmsg" + (m.from === client.selfId ? " me" : "")} key={m.id}>
            <div><b>{m.from === client.selfId ? "You" : m.name}</b> <time>{timeOf(new Date(m.at))}</time></div>
            <p>{m.text}</p>
          </div>
        )) : <p className="note">Messages go to everyone in the meeting. People who join later see them too.</p>}
      </div>
      <form className="chatform" onSubmit={send}>
        <input value={text} onChange={e => setText(e.target.value)} maxLength={1000} placeholder="Message everyone" aria-label="Chat message" />
        <button type="submit" className="btn sm" disabled={!text.trim()}>Send</button>
      </form>
    </>
  );
}

function CopyLink() {
  const [done, setDone] = useState(false);
  const url = useMemo(() => location.href.split("?")[0], []);
  return (
    <button type="button" className="linkbtn" onClick={() => { void navigator.clipboard?.writeText(url).then(() => { setDone(true); setTimeout(() => setDone(false), 2000); }); }}>
      {done ? "Link copied ✓" : "Copy invite link"}
    </button>
  );
}

const fmtSecs = (s: number) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
const initialsOf = (name = "") => name.split(" ").filter(Boolean).map(w => w[0]).join("").slice(0, 2).toUpperCase() || "?";
