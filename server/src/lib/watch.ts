/**
 * Watch-time maths for in-hub videos.
 *
 * The browser reports the parts of the video it actually played ("segments", in video seconds).
 * The server merges them, so re-watching the same part never counts twice, and checks every
 * report against its own clock: a report can't claim more than 2× the real time since the
 * previous one (the fastest YouTube speed we accept), plus a few seconds of slack.
 */
export type Seg = [number, number];

export const MAX_RATE = 2;
export const COMPLETE_SHARE = 0.9; // 90% really watched = "Watched ✓"
const SLACK_SEC = 4;
const MAX_WINDOW_SEC = 60; // a long pause doesn't build up "credit"
const FIRST_WINDOW_SEC = 15; // first report of a fresh session

/** Sort and merge overlapping or touching segments (gaps of 1 s or less are joined). */
export function merge(segs: Seg[]): Seg[] {
  const s = segs.filter(([a, b]) => b > a).map(([a, b]) => [a, b] as Seg).sort((x, y) => x[0] - y[0]);
  const out: Seg[] = [];
  for (const [a, b] of s) {
    const last = out[out.length - 1];
    if (last && a <= last[1] + 1) last[1] = Math.max(last[1], b);
    else out.push([a, b]);
  }
  return out.map(([a, b]) => [Math.round(a * 10) / 10, Math.round(b * 10) / 10] as Seg);
}

export const covered = (segs: Seg[]) => merge(segs).reduce((t, [a, b]) => t + (b - a), 0);

/** Most video seconds a report may claim, given when the previous accepted report arrived. */
export function allowedSeconds(lastBeatAt: Date | undefined, now = Date.now()) {
  const windowSec = lastBeatAt ? Math.min((now - lastBeatAt.getTime()) / 1000, MAX_WINDOW_SEC) : FIRST_WINDOW_SEC;
  return Math.max(0, windowSec) * MAX_RATE + SLACK_SEC;
}

/** "freeCodeCamp · 11 h 55 min" → 42900 seconds; undefined when there's no length in the text. */
export function lengthFromMeta(meta: string): number | undefined {
  const h = /(\d+)\s*h\b/.exec(meta), m = /(\d+)\s*min\b/.exec(meta);
  if (!h && !m) return undefined;
  return (h ? +h[1] * 3600 : 0) + (m ? +m[1] * 60 : 0);
}

/** Does the length the player reports match the known length? (lists round to the minute) */
export const lengthMatches = (reported: number, expected: number) => Math.abs(reported - expected) <= Math.max(180, expected * 0.05);

/** 11-character YouTube id from a watch, share, embed or shorts link (or a bare id). */
export function youtubeIdFrom(input: string): string | null {
  const s = input.trim();
  if (/^[\w-]{11}$/.test(s)) return s;
  let u: URL;
  try { u = new URL(s); } catch { return null; }
  const host = u.hostname.replace(/^www\.|^m\./, "");
  let id: string | null = null;
  if (host === "youtu.be") id = u.pathname.slice(1, 12);
  else if (host === "youtube.com" || host === "youtube-nocookie.com") {
    id = u.searchParams.get("v") ?? (/^\/(?:embed|shorts|live|v)\/([\w-]{11})/.exec(u.pathname)?.[1] ?? null);
  }
  return id && /^[\w-]{11}$/.test(id) ? id : null;
}
