import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router";
import { useHub } from "../lib/hub";
import { countdown, downloadIcs, isLive, whenLabel } from "../lib/time";
import type { TeamEvent } from "../lib/types";

const store = {
  get<T>(k: string, d: T): T { try { return JSON.parse(localStorage.getItem(k) || "null") ?? d; } catch { return d; } },
  set(k: string, v: unknown) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } },
};

/** Re-render every `ms` so countdowns stay current. */
export function useNow(ms = 30_000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), ms); return () => clearInterval(t); }, [ms]);
  return now;
}

const soon = (e: TeamEvent, now: number) => new Date(e.startsAt).getTime() - now < 7 * 86_400_000;

export function JoinLink({ e, className = "btn sm" }: { e: TeamEvent; className?: string }) {
  if (!e.online) return null;
  return <Link className={className} to={`/meet/${e.room}`}>Join meeting</Link>;
}

/** 🔔 in the top bar: upcoming events in the next 7 days, with an unseen count. */
export function NotifyBell() {
  const { events } = useHub();
  const now = useNow();
  const [open, setOpen] = useState(false);
  const [seen, setSeen] = useState<string[]>(() => store.get("choply-hub-seen-events", []));
  const ref = useRef<HTMLDivElement>(null);
  const { pathname } = useLocation();
  const list = events.filter(e => soon(e, now));
  const unseen = list.filter(e => !seen.includes(e.id)).length;

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const ids = Array.from(new Set([...seen, ...list.map(e => e.id)]));
    if (ids.length !== seen.length) { setSeen(ids); store.set("choply-hub-seen-events", ids.slice(-100)); }
    const close = (ev: MouseEvent) => { if (!ref.current?.contains(ev.target as Node)) setOpen(false); };
    const esc = (ev: KeyboardEvent) => { if (ev.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", close); document.removeEventListener("keydown", esc); };
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="bellwrap" ref={ref}>
      <button type="button" className="navbtn bell" aria-expanded={open} aria-label={`Notifications${unseen ? `, ${unseen} new` : ""}`} onClick={() => setOpen(o => !o)}>
        🔔{unseen ? <span className="badge">{unseen}</span> : null}
      </button>
      {open ? (
        <div className="bellpanel" role="dialog" aria-label="Upcoming events">
          <h4>Upcoming</h4>
          {list.length ? list.map(e => (
            <div className="bellitem" key={e.id}>
              <b>{e.title}</b>
              <span className="when">{whenLabel(e.startsAt)} GMT · <em className={isLive(e, now) ? "live" : ""}>{countdown(e, now)}</em></span>
              <span className="acts"><JoinLink e={e} className="btn sm" /><button type="button" className="linkbtn" onClick={() => downloadIcs(e)}>Add to calendar</button></span>
            </div>
          )) : <p className="note" style={{ margin: 0 }}>Nothing scheduled in the next 7 days.</p>}
          <Link className="belllink" to="/meetings">All meetings and events →</Link>
        </div>
      ) : null}
    </div>
  );
}

/** A strip under the top bar for the next event within 24 hours (or happening now). */
export function EventBanner() {
  const { events } = useHub();
  const now = useNow();
  const { pathname } = useLocation();
  const [hidden, setHidden] = useState<string[]>(() => store.get("choply-hub-hidden-banners", []));
  if (pathname.startsWith("/meet/")) return null;
  const e = events.find(x => new Date(x.startsAt).getTime() - now < 86_400_000 && countdown(x, now) !== "ended" && !hidden.includes(x.id));
  if (!e) return null;
  const live = isLive(e, now);
  return (
    <div className={"ebanner" + (live ? " live" : "")} role="status">
      <div className="wrap">
        <span className="eb-txt"><b>{live ? "Starting now:" : "Upcoming:"}</b> {e.title} · {whenLabel(e.startsAt)} GMT · <em>{countdown(e, now)}</em></span>
        <span className="eb-acts">
          <JoinLink e={e} className={"btn sm" + (live ? "" : " ghost")} />
          <button type="button" className="linkbtn" onClick={() => downloadIcs(e)}>Add to calendar</button>
          <button type="button" className="eb-x" aria-label="Hide this notice" onClick={() => { const h = [...hidden, e.id]; setHidden(h); store.set("choply-hub-hidden-banners", h.slice(-100)); }}>×</button>
        </span>
      </div>
    </div>
  );
}

export const remindersSupported = () => typeof window !== "undefined" && "Notification" in window;

/** While any hub page is open, pop a browser notification 15 minutes before an event and when it starts. */
export function useReminders() {
  const { events } = useHub();
  const now = useNow(20_000);
  useEffect(() => {
    if (!remindersSupported() || Notification.permission !== "granted") return;
    const sent: string[] = store.get("choply-hub-reminded", []);
    let changed = false;
    for (const e of events) {
      const start = new Date(e.startsAt).getTime();
      for (const [tag, at, text] of [["15", start - 15 * 60_000, "starts in 15 minutes"], ["0", start, "is starting now"]] as const) {
        const key = `${e.id}:${tag}`;
        if (now >= at && now < at + 10 * 60_000 && !sent.includes(key)) {
          sent.push(key); changed = true;
          const n = new Notification(`${e.title} ${text}`, { body: `${whenLabel(e.startsAt)} GMT${e.online ? " · Click to join the meeting" : ""}`, tag: key, icon: "/favicon.svg" });
          n.onclick = () => { window.focus(); if (e.online) location.assign(`/meet/${e.room}`); n.close(); };
        }
      }
    }
    if (changed) store.set("choply-hub-reminded", sent.slice(-200));
  }, [events, now]);
}
