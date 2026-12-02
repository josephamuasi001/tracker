/**
 * Records a meeting in the browser: draws every tile onto a canvas (gallery, or the shared
 * screen large with people beside it), mixes everyone's audio, and saves a video file.
 * Nothing is uploaded; the file downloads to the person who recorded.
 */
export interface RecTile {
  video: HTMLVideoElement | null;
  name: string;
  initials: string;
  showVideo: boolean;
  mic: boolean;
  hand: boolean;
  spotlight: boolean; // the shared screen
  mirror: boolean;
}

const W = 1280, H = 720, FPS = 25;
const TYPES = ["video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus", "video/webm", "video/mp4;codecs=avc1,mp4a", "video/mp4"];
export const canRecord = () => typeof MediaRecorder !== "undefined" && typeof HTMLCanvasElement.prototype.captureStream === "function";

export class MeetingRecorder {
  startedAt = 0;
  private canvas = document.createElement("canvas");
  private ctx = this.canvas.getContext("2d")!;
  private audio = new AudioContext();
  private dest = this.audio.createMediaStreamDestination();
  private sources = new Map<MediaStreamTrack, MediaStreamAudioSourceNode>();
  private rec: MediaRecorder | null = null;
  private chunks: Blob[] = [];
  private ticker: Worker | null = null;
  mime = "";

  constructor(private tiles: () => RecTile[], private audioTracks: () => MediaStreamTrack[], private title: string) {
    this.canvas.width = W;
    this.canvas.height = H;
  }

  start() {
    this.mime = TYPES.find(t => MediaRecorder.isTypeSupported(t)) ?? "";
    void this.audio.resume();
    this.syncAudio();
    const stream = new MediaStream([...this.canvas.captureStream(FPS).getVideoTracks(), ...this.dest.stream.getAudioTracks()]);
    this.rec = new MediaRecorder(stream, this.mime ? { mimeType: this.mime, videoBitsPerSecond: 2_500_000 } : undefined);
    this.mime = this.rec.mimeType || this.mime || "video/webm";
    this.rec.ondataavailable = e => { if (e.data.size) this.chunks.push(e.data); };
    this.rec.start(1000);
    this.startedAt = Date.now();
    // A worker timer keeps drawing even when this tab is in the background (page timers get throttled).
    this.ticker = new Worker(URL.createObjectURL(new Blob([`setInterval(() => postMessage(0), ${Math.round(1000 / FPS)})`], { type: "text/javascript" })));
    let n = 0;
    this.ticker.onmessage = () => { this.draw(); if (++n % FPS === 0) this.syncAudio(); };
    this.draw();
  }

  /** Stops and returns the recording as a file the user can download. */
  stop(): Promise<File> {
    return new Promise(resolve => {
      const finish = () => {
        this.ticker?.terminate();
        this.sources.forEach(s => s.disconnect());
        void this.audio.close();
        const ext = this.mime.includes("mp4") ? "mp4" : "webm";
        const stamp = new Date().toISOString().slice(0, 16).replace("T", "-").replace(":", "");
        resolve(new File(this.chunks, `choply-meeting-${stamp}.${ext}`, { type: this.mime.split(";")[0] }));
      };
      if (!this.rec || this.rec.state === "inactive") return finish();
      this.rec.onstop = finish;
      this.rec.stop();
    });
  }

  /** Add new people's audio to the mix, and drop people who left. */
  private syncAudio() {
    const live = new Set(this.audioTracks());
    for (const t of live) {
      if (this.sources.has(t)) continue;
      try {
        const src = this.audio.createMediaStreamSource(new MediaStream([t]));
        src.connect(this.dest);
        this.sources.set(t, src);
      } catch { /* track not ready yet; try again next second */ }
    }
    for (const [t, src] of this.sources) if (!live.has(t)) { src.disconnect(); this.sources.delete(t); }
  }

  private draw() {
    const c = this.ctx;
    const tiles = this.tiles();
    c.fillStyle = "#15110e";
    c.fillRect(0, 0, W, H);
    const spot = tiles.find(t => t.spotlight);
    const pad = 10;
    if (spot) {
      const others = tiles.filter(t => t !== spot);
      const sideW = others.length ? 260 : 0;
      this.tile(spot, pad, pad, W - sideW - pad * (others.length ? 3 : 2), H - pad * 2 - 30);
      const h = Math.min(160, (H - pad * 2 - 30 - pad * (others.length - 1)) / Math.max(1, others.length));
      others.forEach((t, i) => this.tile(t, W - sideW - pad, pad + i * (h + pad), sideW, h));
    } else {
      const n = Math.max(1, tiles.length);
      const cols = Math.ceil(Math.sqrt(n)), rows = Math.ceil(n / cols);
      const tw = (W - pad * (cols + 1)) / cols, th = (H - 30 - pad * (rows + 1)) / rows;
      tiles.forEach((t, i) => this.tile(t, pad + (i % cols) * (tw + pad), pad + Math.floor(i / cols) * (th + pad), tw, th));
    }
    // Footer: title, red dot and running time.
    const secs = Math.floor((Date.now() - this.startedAt) / 1000);
    c.fillStyle = "#d23a24";
    c.beginPath(); c.arc(20, H - 16, 6, 0, Math.PI * 2); c.fill();
    c.fillStyle = "#f4ece4";
    c.font = "600 15px 'Nunito Sans', system-ui, sans-serif";
    c.textBaseline = "middle";
    c.fillText(`REC ${String(Math.floor(secs / 60)).padStart(2, "0")}:${String(secs % 60).padStart(2, "0")} · ${this.title} · ${new Date().toLocaleString("en-GB", { timeZone: "Africa/Accra" })} GMT`, 34, H - 16);
  }

  private tile(t: RecTile, x: number, y: number, w: number, h: number) {
    const c = this.ctx;
    c.save();
    c.beginPath(); c.roundRect(x, y, w, h, 12); c.clip();
    c.fillStyle = "#2e2620"; c.fillRect(x, y, w, h);
    const v = t.video;
    if (t.showVideo && v && v.readyState >= 2 && v.videoWidth) {
      const s = Math.min(w / v.videoWidth, h / v.videoHeight); // fit inside the tile
      const dw = v.videoWidth * s, dh = v.videoHeight * s;
      const dx = x + (w - dw) / 2, dy = y + (h - dh) / 2;
      if (t.mirror) { c.translate(dx + dw, dy); c.scale(-1, 1); c.drawImage(v, 0, 0, dw, dh); c.setTransform(1, 0, 0, 1, 0, 0); }
      else c.drawImage(v, dx, dy, dw, dh);
    } else {
      const r = Math.min(w, h) * 0.18;
      c.fillStyle = "#d23a24";
      c.beginPath(); c.arc(x + w / 2, y + h / 2, r, 0, Math.PI * 2); c.fill();
      c.fillStyle = "#fff";
      c.font = `800 ${Math.round(r * 0.8)}px 'Baloo 2', system-ui, sans-serif`;
      c.textAlign = "center"; c.textBaseline = "middle";
      c.fillText(t.initials, x + w / 2, y + h / 2 + 2);
      c.textAlign = "start";
    }
    c.restore();
    const label = `${t.mic ? "" : "🔇 "}${t.name}${t.hand ? " ✋" : ""}`;
    c.font = "700 14px 'Nunito Sans', system-ui, sans-serif";
    const lw = c.measureText(label).width + 16;
    c.fillStyle = "rgba(0,0,0,.6)";
    c.beginPath(); c.roundRect(x + 8, y + h - 32, lw, 24, 8); c.fill();
    c.fillStyle = "#fff"; c.textBaseline = "middle";
    c.fillText(label, x + 16, y + h - 20);
  }
}
