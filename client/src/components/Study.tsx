import { useCallback, useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router";
import { ApiError } from "../lib/api";
import { useHub } from "../lib/hub";
import type { VideoDoc, VideoProgress } from "../lib/types";

/* ---------------------------------------------------------------- formatting */

/** 5400 → "1 h 30 min", 300 → "5 min", 42 → "42 s" */
export function fmtDur(sec: number) {
  const s = Math.max(0, Math.round(sec));
  if (s >= 3600) { const h = Math.floor(s / 3600), m = Math.round((s % 3600) / 60); return m ? `${h} h ${m} min` : `${h} h`; }
  if (s >= 60) return `${Math.round(s / 60)} min`;
  return `${s} s`;
}

/** Length to use for totals: what the player reported, else the known length of a course video. */
export const lengthOf = (v: VideoDoc, p?: VideoProgress) => p?.durationSec || (p?.youtubeId === v.youtubeId ? v.expectedSec ?? 0 : 0);

export function studyTotals(vids: VideoDoc[], vp: Record<string, VideoProgress>) {
  let watched = 0, left = 0, unknown = 0, done = 0;
  for (const v of vids) {
    const p = vp[v.key];
    const len = lengthOf(v, p);
    watched += p?.watchedSec ?? 0;
    if (p?.status === 2) done++;
    if (len) left += Math.max(0, len - (p?.watchedSec ?? 0)); else unknown++;
  }
  return { watched, left, unknown, done, total: vids.length };
}

/* ---------------------------------------------------------------- YouTube IFrame API */

interface YTPlayer {
  getCurrentTime(): number; getDuration(): number; getPlaybackRate(): number; getPlayerState(): number;
  pauseVideo(): void; destroy(): void;
}
interface YTNamespace {
  Player: new (el: HTMLElement, opts: Record<string, unknown>) => YTPlayer;
  PlayerState: { PLAYING: number; PAUSED: number; ENDED: number; BUFFERING: number };
}
declare global { interface Window { YT?: YTNamespace; onYouTubeIframeAPIReady?: () => void } }

let ytLoading: Promise<YTNamespace> | null = null;
function loadYouTube(): Promise<YTNamespace> {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  if (!ytLoading) {
    ytLoading = new Promise((resolve, reject) => {
      const prev = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => { prev?.(); resolve(window.YT!); };
      const s = document.createElement("script");
      s.src = "https://www.youtube.com/iframe_api";
      s.onerror = () => { ytLoading = null; reject(new Error("Couldn't load the YouTube player.")); };
      document.head.appendChild(s);
    });
  }
  return ytLoading;
}

type Seg = [number, number];
const mergeSegs = (segs: Seg[]): Seg[] => {
  const out: Seg[] = [];
  for (const [a, b] of [...segs].sort((x, y) => x[0] - y[0])) {
    const last = out[out.length - 1];
    if (last && a <= last[1] + 1) last[1] = Math.max(last[1], b); else out.push([a, b]);
  }
  return out;
};
const segLen = (segs: Seg[]) => segs.reduce((t, [a, b]) => t + b - a, 0);

/* ---------------------------------------------------------------- player */

/**
 * Plays a video in the hub. For the video's owner it records real watching:
 * once a second, while the video is playing in a visible tab, it notes how far playback moved.
 * Jumps (seeking), more than 2× speed and background tabs don't count. About every 10 seconds,
 * and on pause or when leaving, it sends those parts to the server, which checks them too.
 */
function Player({ v, track }: { v: VideoDoc; track: boolean }) {
  const { vp, saveVideoProgress } = useHub();
  const p = vp[v.key];
  const host = useRef<HTMLDivElement>(null);
  const [note, setNote] = useState("");
  const [pendingSec, setPendingSec] = useState(0);
  const latest = useRef({ p, saveVideoProgress });
  latest.current = { p, saveVideoProgress };

  useEffect(() => {
    let player: YTPlayer | null = null, YT: YTNamespace | null = null;
    let disposed = false, prevT: number | null = null, sending = false, ready = false; // ready: YouTube finished setting up the player
    let pending: Seg[] = [];
    let tick: ReturnType<typeof setInterval> | undefined, beat: ReturnType<typeof setInterval> | undefined;

    const flush = async (keepalive = false) => {
      if (!track || !player || !ready || sending || !pending.length) return;
      const segments = mergeSegs(pending).map(([a, b]) => [Math.round(a * 10) / 10, Math.round(b * 10) / 10] as Seg);
      pending = [];
      if (!disposed) setPendingSec(0);
      sending = true;
      try {
        await latest.current.saveVideoProgress(v.key, { segments, position: player.getCurrentTime() || 0, duration: player.getDuration() || 0 }, keepalive);
        if (!disposed) setNote(n => (n.startsWith("Saving failed") ? "" : n));
      } catch (e) {
        if (!disposed) setNote(e instanceof ApiError && e.status === 429 ? "Skipping ahead or playing faster than 2× isn't counted." : `Saving failed: ${e instanceof Error ? e.message : "try again"}`);
      } finally { sending = false; }
    };

    const sample = () => {
      if (!player || !YT || !ready) return;
      const playing = player.getPlayerState() === YT.PlayerState.PLAYING;
      if (!playing || document.hidden) { prevT = null; return; }
      const t = player.getCurrentTime(), rate = player.getPlaybackRate();
      if (rate > 2) { setNote("Speeds above 2× aren't counted. Slow down to 2× or less."); prevT = t; return; }
      if (prevT !== null) {
        const d = t - prevT;
        if (d > 0 && d <= rate * 1.3 + 0.6) { pending.push([prevT, t]); setPendingSec(segLen(mergeSegs(pending))); }
      }
      prevT = t;
    };

    const onHidden = () => { if (document.hidden) { prevT = null; void flush(); } };
    const onLeave = () => { void flush(true); };

    loadYouTube().then(Y => {
      if (disposed || !host.current) return;
      YT = Y;
      const el = document.createElement("div");
      host.current.appendChild(el);
      const start = latest.current.p?.lastPosition && latest.current.p.status !== 2 ? Math.max(0, latest.current.p.lastPosition - 3) : 0;
      player = new Y.Player(el, {
        videoId: v.youtubeId ?? latest.current.p?.youtubeId,
        width: "100%", height: "100%",
        playerVars: { start: Math.floor(start), rel: 0, modestbranding: 1, playsinline: 1, enablejsapi: 1, origin: location.origin },
        events: {
          onReady: () => { ready = true; },
          onStateChange: (e: { data: number }) => { if (e.data === Y.PlayerState.PAUSED || e.data === Y.PlayerState.ENDED) { sample(); void flush(); } },
          onError: (e: { data: number }) => setNote(e.data === 101 || e.data === 150 ? "This video can't be played inside the hub. Open it on YouTube instead (time there isn't counted)." : "The video couldn't load. Try again or open it on YouTube."),
        },
      });
      tick = setInterval(sample, 1000);
      if (track) beat = setInterval(() => void flush(), 10_000);
    }).catch(e => setNote(e instanceof Error ? e.message : "Couldn't load the player."));

    document.addEventListener("visibilitychange", onHidden);
    window.addEventListener("pagehide", onLeave);
    return () => {
      disposed = true;
      clearInterval(tick); clearInterval(beat);
      document.removeEventListener("visibilitychange", onHidden);
      window.removeEventListener("pagehide", onLeave);
      void flush(true).finally(() => { try { player?.destroy(); } catch { /* already gone */ } });
    };
  }, [v.key, v.youtubeId, p?.youtubeId, track]);

  return (
    <div className="vplayer">
      <div className="vframe" ref={host} />
      {track && pendingSec > 0 ? <p className="vlive">● Counting: {fmtDur(pendingSec)} since the last save</p> : null}
      {note ? <p className="vnote" role="status">{note}</p> : null}
    </div>
  );
}

/* ---------------------------------------------------------------- TV mode */

/**
 * Shows the player as big as the browser window allows (16:9), over the page, so nobody needs to open YouTube.
 * Esc or Close shuts it; the page behind doesn't scroll while it's open.
 */
function TvMode({ title, sub, onClose, children }: { title: string; sub: ReactNode; onClose: () => void; children: ReactNode }) {
  const close = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    close.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", onKey); document.body.style.overflow = overflow; before?.focus?.(); };
  }, [onClose]);
  return createPortal(
    <div className="tv" role="dialog" aria-modal="true" aria-label={title} onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="tv-box">
        <div className="tv-head">
          <span className="tv-title"><b>{title}</b><small>{sub}</small></span>
          <button ref={close} type="button" className="btn sm tv-close" onClick={onClose}>✕ Close</button>
        </div>
        {children}
      </div>
    </div>,
    document.body,
  );
}

/* ---------------------------------------------------------------- one study item */

export function StudyItem({ v, ownerName, ownerSlug }: { v: VideoDoc; ownerName: string; ownerSlug: string }) {
  const { vp, user, pickVideo } = useHub();
  const p = vp[v.key];
  const mine = user?.member === ownerSlug;
  const [open, setOpen] = useState(false);
  const [url, setUrl] = useState("");
  const [picking, setPicking] = useState(false);
  const [err, setErr] = useState("");
  const [changing, setChanging] = useState(false);
  const youtubeId = p?.youtubeId ?? v.youtubeId;
  const len = lengthOf(v, p);
  const watched = p?.watchedSec ?? 0;
  const pct = len ? Math.min(100, Math.round((100 * watched) / len)) : 0;
  const status = p?.status ?? 0;
  const title = v.search && p?.pickedTitle ? p.pickedTitle : v.title;
  const closePlayer = useCallback(() => setOpen(false), []);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setPicking(true); setErr("");
    try { await pickVideo(v.key, url); setUrl(""); setChanging(false); setOpen(true); }
    catch (x) { setErr(x instanceof Error ? x.message : "Couldn't use that link."); }
    finally { setPicking(false); }
  };

  return (
    <li className={"sitem" + (status === 2 ? " done" : "")}>
      <div className="shead">
        <span className={"play" + (youtubeId ? "" : " s")} aria-hidden="true"></span>
        <span className="stitle">
          <b>{title}</b>
          <small>{v.search ? `Topic: ${v.title} · ${v.why}` : `${v.meta} · ${v.why}`}</small>
        </span>
        <span className={"sstat s" + status}>{status === 2 ? "Watched ✓" : status === 1 ? `Watching · ${pct}%` : youtubeId ? "Not started" : "Pick a video"}</span>
      </div>

      {youtubeId ? (
        <div className="sprog">
          <div className="meter"><span style={{ width: pct + "%" }}></span></div>
          <span className="stime">
            {len
              ? <><b>{fmtDur(watched)}</b> watched · <b>{fmtDur(Math.max(0, len - watched))}</b> left of {fmtDur(len)}{status !== 2 ? ` · counts as watched at 90%` : ""}</>
              : watched ? <><b>{fmtDur(watched)}</b> watched</> : "Length shows once it starts playing"}
          </span>
        </div>
      ) : null}

      <div className="sacts">
        {youtubeId ? <button type="button" className="btn sm" aria-expanded={open} onClick={() => setOpen(o => !o)}>{status === 1 ? "▶ Resume here" : "▶ Watch here"}</button> : null}
        <a className="linkbtn" href={youtubeId ? `https://www.youtube.com/watch?v=${youtubeId}` : v.url} target="_blank" rel="noopener">{youtubeId ? "Open on YouTube ↗" : "Open the YouTube search ↗"}</a>
        {mine && v.search && youtubeId && !changing ? <button type="button" className="linkbtn danger" onClick={() => setChanging(true)}>Change video</button> : null}
      </div>

      {mine && v.search && (!youtubeId || changing) ? (
        <form className="spick" onSubmit={submit}>
          <p className="note" style={{ margin: 0 }}>
            {youtubeId ? "Paste a different video's link. Progress starts again for the new video." : "Pick one video for this topic: open the YouTube search, choose a video, copy its link, and paste it here."}
          </p>
          <div className="spickrow">
            <input value={url} onChange={e => setUrl(e.target.value)} placeholder="https://www.youtube.com/watch?v=…" aria-label="YouTube video link" />
            <button className="btn sm" type="submit" disabled={picking || !url.trim()}>{picking ? "Checking…" : "Use this video"}</button>
            {changing ? <button type="button" className="linkbtn" onClick={() => { setChanging(false); setErr(""); }}>Cancel</button> : null}
          </div>
          {err ? <p className="err">{err}</p> : null}
        </form>
      ) : null}
      {!mine && v.search && !youtubeId ? <p className="note" style={{ margin: "6px 0 0" }}>{ownerName} hasn't picked a video for this topic yet.</p> : null}

      {open && youtubeId ? (
        <TvMode
          title={title}
          onClose={closePlayer}
          sub={len ? <>{fmtDur(watched)} watched · {fmtDur(Math.max(0, len - watched))} left of {fmtDur(len)}</> : v.search ? `Topic: ${v.title}` : v.meta}
        >
          <Player v={{ ...v, youtubeId }} track={mine} />
          {!mine ? (
            <p className="note tv-note">
              You're watching {ownerName}'s video as a guest, so your time isn't counted. {user ? null : <><Link to="/login" onClick={closePlayer}>Log in</Link> to track your own study plan.</>}
            </p>
          ) : null}
        </TvMode>
      ) : null}
    </li>
  );
}
