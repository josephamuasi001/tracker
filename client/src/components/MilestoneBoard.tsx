import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Link } from "react-router";
import { useHub } from "../lib/hub";
import { first, groupWeek, targets } from "../lib/logic";
import type { Item, Member } from "../lib/types";
import { Chk } from "./bits";
import { Avatar } from "./Avatar";
import { GuideView, MilestoneGuideView } from "./Guide";
import { reducedMotion } from "../lib/motion";

/* One colour and icon per milestone, like a project-phase board. White text on all of them. */
const ic = (d: ReactNode) => (
  <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{d}</svg>
);
const STAGES: { c: string; icon: ReactNode }[] = [
  { c: "#2f62d9", icon: ic(<path d="M3 11.5 21 3l-8.5 18-2.2-7.3L3 11.5Zm7.3 2.2L21 3" />) },                                   // Planning & setup: paper plane
  { c: "#0e9384", icon: ic(<path d="M8 6 2 12l6 6M16 6l6 6-6 6M13.5 4l-3 16" />) },                                              // Module development: code
  { c: "#c0267a", icon: ic(<path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1 1M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1-1" />) }, // Integration: link
  { c: "#e08a00", icon: ic(<><rect x="3" y="4" width="18" height="13" rx="2" /><path d="M6 11h2.5l1.5-3 2.5 6 1.5-3H18M9 21h6M12 17v4" /></>) }, // Testing: monitor pulse
  { c: "#e8590c", icon: ic(<path d="M7 18a4.5 4.5 0 0 1-.5-9 6 6 0 0 1 11.5 1.5A3.5 3.5 0 0 1 17.5 18H7ZM12 15v-5m-2.5 2.5L12 10l2.5 2.5" />) }, // Deploy: cloud upload
  { c: "#d23a24", icon: ic(<><path d="M3 4h18M5 4v10h14V4M12 14v3M8 21l4-4 4 4" /><path d="M9 11l2-2 2 1.5L16 7" /></>) },   // Present: presentation
];
const stage = (k: number) => STAGES[k % STAGES.length];

/** Fills from 0 on first show, then glides (CSS transition). */
function useGrow() {
  const [ready, setReady] = useState(false);
  useEffect(() => { const f = requestAnimationFrame(() => setReady(true)); return () => cancelAnimationFrame(f); }, []);
  return ready;
}

function Ring({ pct, size = 88 }: { pct: number; size?: number }) {
  const ready = useGrow();
  const r = (size - 10) / 2, len = 2 * Math.PI * r;
  return (
    <svg className="mring" width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={`${pct}% done`}>
      <circle cx={size / 2} cy={size / 2} r={r} className="mring-track" />
      <circle cx={size / 2} cy={size / 2} r={r} className="mring-fill" strokeDasharray={len} strokeDashoffset={ready ? len * (1 - pct / 100) : len} transform={`rotate(-90 ${size / 2} ${size / 2})`} />
      <text x="50%" y="50%" dominantBaseline="central" textAnchor="middle">{pct}%</text>
    </svg>
  );
}

/** True while the screen is narrower than `px`. */
function useNarrow(px = 720) {
  const q = `(max-width: ${px}px)`;
  const [narrow, setNarrow] = useState(() => typeof window !== "undefined" && window.matchMedia(q).matches);
  useEffect(() => {
    const m = window.matchMedia(q);
    const on = () => setNarrow(m.matches);
    m.addEventListener("change", on);
    return () => m.removeEventListener("change", on);
  }, [q]);
  return narrow;
}

/**
 * The roadmap as a winding road from Start to M6. The coloured part of the road is the loading
 * bar: it reaches a milestone's marker once that milestone's tasks are all ticked (partial
 * progress adds up), and a pulsing dot shows how far the team has got.
 */
export default function MilestoneBoard({ member }: { member?: Member } = {}) {
  const { items, done, miles, phases, members, milestoneGuides, user, cw, ready } = useHub();
  const T = targets(cw);
  const narrow = useNarrow();
  const grow = useGrow();
  const box = useRef<HTMLDivElement>(null);
  const progressPath = useRef<SVGPathElement>(null);
  const [width, setWidth] = useState(1000);
  const [tip, setTip] = useState<{ x: number; y: number; angle: number } | null>(null);
  const carAt = useRef(0); // how far along the road the car is (0–1), for driving to the next spot

  const stats = miles.map((_, k) => {
    const list = items.filter(i => i.w === k + 1 && (!member || i.m.slug === member.slug));
    const d = list.filter(i => done[i.id]).length;
    return { list, done: d, total: list.length, pct: list.length ? Math.round((100 * d) / list.length) : 0 };
  });
  const current = stats.findIndex(s => s.pct < 100);
  const [picked, setPicked] = useState<number | null>(null);
  const active = picked ?? (current < 0 ? Math.max(0, miles.length - 1) : current);
  const n = miles.length || 6;
  // How far along the road: one "stop" per milestone; partial progress adds up.
  const covered = n ? stats.reduce((t, s) => t + s.pct / 100, 0) / n : 0;
  const allDone = stats.reduce((t, s) => t + s.done, 0), allTotal = stats.reduce((t, s) => t + s.total, 0);

  // Road geometry (viewBox units: x 0–1000, y in px). Markers alternate right / left like a winding road.
  const ROW = narrow ? 168 : 196, TOP = narrow ? 70 : 80;
  const H = TOP + n * ROW + 10;
  const xs = (k: number) => (narrow ? (k % 2 ? 150 : 90) : k % 2 ? 330 : 670);
  const start = { x: narrow ? 120 : 500, y: 22 };
  const pts = Array.from({ length: n }, (_, k) => ({ x: xs(k), y: TOP + k * ROW + ROW / 2 - 20 }));
  const d = [start, ...pts].reduce((acc, p, i, arr) => {
    if (i === 0) return `M ${p.x} ${p.y}`;
    const a = arr[i - 1], dy = (p.y - a.y) / 2;
    return `${acc} C ${a.x} ${a.y + dy}, ${p.x} ${p.y - dy}, ${p.x} ${p.y}`;
  }, "");

  // Keep the "you are here" dot on the road as the page resizes.
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    setWidth(el.clientWidth || 1000);
    const ro = new ResizeObserver(() => setWidth(el.clientWidth || 1000));
    ro.observe(el);
    return () => ro.disconnect();
  }, [ready, miles.length]); // the road only exists once the data has loaded
  // The toy car drives along the road to the progress point, turning with the bends.
  useEffect(() => {
    const path = progressPath.current, el = box.current;
    if (!path || !el || !width) return;
    const L = path.getTotalLength();
    const place = (f: number) => {
      const m = path.getScreenCTM();
      if (!m) return;
      const at = Math.min(L - 0.5, Math.max(0.5, L * f));
      // Map road units to pixels inside the road box (handles any stretching), and face along the road.
      const r = el.getBoundingClientRect();
      const toBox = (len: number) => { const p = path.getPointAtLength(len); const q = new DOMPoint(p.x, p.y).matrixTransform(m); return { x: q.x - r.left, y: q.y - r.top }; };
      const here = toBox(at), back = toBox(Math.max(0, at - 6)), ahead = toBox(Math.min(L, at + 6));
      setTip({ x: here.x, y: here.y, angle: (Math.atan2(ahead.y - back.y, ahead.x - back.x) * 180) / Math.PI });
    };
    const from = carAt.current, to = covered;
    if (reducedMotion() || Math.abs(to - from) < 1e-4) { carAt.current = to; place(to); return; }
    const t0 = performance.now(), ms = 1600;
    let raf = 0;
    const step = (t: number) => {
      const k = Math.min(1, (t - t0) / ms), e = 1 - Math.pow(1 - k, 3);
      carAt.current = from + (to - from) * e;
      place(carAt.current);
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [covered, width, d, ready]);

  if (!ready || !miles.length) return <div className="road-wrap" aria-busy="true" />;

  return (
    <div className="road-wrap">
      <div className="road-sum">
        <span className="road-flag" aria-hidden="true">🚩</span>
        <b>{Math.round(covered * 100)}% of {member ? (member.slug === user?.member ? "your" : `${first(member)}'s`) : "the"} road covered</b>
        <span className="road-sumbar" aria-hidden="true"><span style={{ width: (grow ? covered * 100 : 0) + "%" }} /></span>
        <span className="note" style={{ margin: 0 }}>{allDone} of {allTotal} {member ? "tasks" : "team tasks"} ticked · click a milestone to see what's done and what's left</span>
      </div>

      <div className={"road" + (narrow ? " narrow" : "")} ref={box} style={{ height: H }}>
        <svg className="road-svg" viewBox={`0 0 1000 ${H}`} preserveAspectRatio="none" width="100%" height={H} aria-hidden="true">
          <defs>
            <linearGradient id="roadfill" x1="0" y1="0" x2="0" y2="1">
              {STAGES.slice(0, n).map((s, k) => <stop key={k} offset={`${(k / Math.max(1, n - 1)) * 100}%`} stopColor={s.c} />)}
            </linearGradient>
          </defs>
          <path d={d} className="road-base" vectorEffect="non-scaling-stroke" />
          <path d={d} className="road-lane" vectorEffect="non-scaling-stroke" />
          <path ref={progressPath} d={d} className="road-progress" vectorEffect="non-scaling-stroke" pathLength={1000}
            strokeDasharray="1000" strokeDashoffset={grow ? 1000 * (1 - covered) : 1000} stroke="url(#roadfill)" />
        </svg>

        <span className="road-start" style={{ left: `${(start.x / 1000) * 100}%`, top: start.y }}>Start</span>
        {tip ? (
          <span className="road-car" style={{ left: tip.x, top: tip.y, transform: `translate(-50%, -50%) rotate(${tip.angle}deg)` }}
            title={`${Math.round(covered * 100)}% of the road covered`} role="img" aria-label={`Car at ${Math.round(covered * 100)}% of the road`}>
            <ToyCar />
          </span>
        ) : null}

        {miles.map((m, k) => {
          const s = stats[k];
          const state = s.pct === 100 ? "done" : k === current ? "now" : s.pct > 0 ? "started" : "todo";
          const right = !narrow && k % 2 === 0;
          return (
            <div key={k} className={`road-stop ${state}${active === k ? " sel" : ""}${right ? " r" : " l"}`} style={{ "--c": stage(k).c, top: pts[k].y } as CSSProperties}>
              <button type="button" className="road-pin" style={{ left: `${(pts[k].x / 1000) * 100}%` }} aria-pressed={active === k} aria-controls="mdetail"
                aria-label={`M${k + 1} ${m[0]}: ${s.pct}% done`} onClick={() => setPicked(k)}>
                <span className="pin-n">{String(k + 1).padStart(2, "0")}</span>
                <span className="pin-s">{state === "done" ? "✓ Done" : `${s.pct}%`}</span>
                {state === "now" ? <span className="pin-now">Now</span> : null}
              </button>
              <button type="button" className="road-card" onClick={() => setPicked(k)} aria-pressed={active === k} aria-controls="mdetail" tabIndex={-1}>
                <span className="rc-ic">{stage(k).icon}</span>
                <span className="rc-body">
                  <span className="rc-n">M{k + 1}{phases[k] ? ` · ${phases[k]}` : ""} · by {T[k]}</span>
                  <b className="rc-title">{m[0]}</b>
                  <span className="rc-desc">{m[1]}</span>
                  <span className="rc-bar"><span style={{ width: (grow ? s.pct : 0) + "%" }} /></span>
                  <span className="rc-pct">{s.pct === 100 ? "Complete" : `${s.done} of ${s.total} tasks done`}</span>
                </span>
              </button>
            </div>
          );
        })}
      </div>
      {member ? null : <p className="mlater"><span>After the course</span> Real online payments (e.g. Mobile Money) instead of the simulated checkout</p>}

      <MilestoneDetail k={active} list={stats[active].list} title={miles[active][0]} desc={miles[active][1]} phase={phases[active]} by={T[active]}
        pct={stats[active].pct} doneCount={stats[active].done} total={stats[active].total} guide={milestoneGuides[active]} members={members} me={user?.member} done={done} only={member} />
    </div>
  );
}

function MilestoneDetail(p: {
  k: number; list: Item[]; title: string; desc: string; phase?: string; by: string; pct: number; doneCount: number; total: number;
  guide?: Parameters<typeof MilestoneGuideView>[0]["guide"]; members: ReturnType<typeof useHub>["members"]; me?: string; done: Record<string, boolean>;
  /** A member's own road: only their tasks. */
  only?: Member;
}) {
  const isMember = !!p.me && p.members.some(m => m.slug === p.me);
  const [view, setView] = useState<"me" | "team">(isMember ? "me" : "team");
  const [showGuide, setShowGuide] = useState(false);
  useEffect(() => { if (!isMember) setView("team"); }, [isMember]);

  const shown = p.only ? p.list : view === "me" ? p.list.filter(i => i.m.slug === p.me) : p.list;
  const mine = !!p.only && p.only.slug === p.me;
  const whose = p.only ? (mine ? "your" : `${first(p.only)}'s`) : "team";
  const teamView = !p.only && view === "team";
  const shared = teamView ? groupWeek(shown).flatMap(r => ("group" in r ? [r] : [])) : [];
  const sharedIds = new Set(shared.flatMap(r => r.items.map(i => i.id)));
  const singles = shown.filter(i => !sharedIds.has(i.id));
  const left = singles.filter(i => !p.done[i.id]);
  const doneList = singles.filter(i => p.done[i.id]);
  const sharedTicks = shared.reduce((t, r) => t + r.items.filter(i => p.done[i.id]).length, 0);
  const sharedTotal = shared.reduce((t, r) => t + r.items.length, 0);
  const row = (i: Item) => <Chk key={i.id} id={i.id} t={i.t} who={!p.only && view === "team" ? first(i.m) : undefined} owner={i.m.slug} withGuide />;

  return (
    <section className="mdetail" id="mdetail" role="tabpanel" aria-labelledby={`chev-${p.k}`} key={p.k} style={{ "--c": stage(p.k).c } as CSSProperties}>
      <header className="md-head">
        <span className="md-ic">{stage(p.k).icon}</span>
        <div className="md-titles">
          <span className="md-n">M{p.k + 1}{p.phase ? ` · ${p.phase}` : ""} · by {p.by}</span>
          <h3>{p.title}</h3>
          <p>{p.desc}</p>
        </div>
        <div className="md-ringbox"><Ring pct={p.pct} /><small>{p.doneCount} of {p.total} {whose} tasks</small></div>
      </header>

      {p.only ? (
        p.me && !mine ? <p className="note lock" style={{ margin: 0 }}>Only {first(p.only)} can tick these. You can open any task's Steps.</p> : null
      ) : <div className="md-bar">
        <div className="md-switch" role="group" aria-label="Whose tasks">
          {isMember ? <button type="button" className={"chip" + (view === "me" ? " on" : "")} aria-pressed={view === "me"} onClick={() => setView("me")}>My tasks</button> : null}
          <button type="button" className={"chip" + (view === "team" ? " on" : "")} aria-pressed={view === "team"} onClick={() => setView("team")}>Whole team</button>
        </div>
        {!p.me ? <span className="note" style={{ margin: 0 }}><Link to="/login">Log in</Link> to see and tick your own tasks.</span> : null}
      </div>}

      {shared.length ? (
        <div className="md-shared">
          <h4><span className="md-dot" /> Everyone does these <em>{sharedTicks} of {sharedTotal} ticks</em></h4>
          {shared.map(r => <SharedRow key={r.group} text={r.group} items={r.items} me={p.me} done={p.done} />)}
        </div>
      ) : null}

      <div className="md-cols">
        <div className="md-list todo">
          <h4><span className="md-dot" /> Still to do <em>{left.length}</em></h4>
          {left.length ? left.map(row) : <p className="md-empty">{shown.length ? "Nothing left here. 🎉" : "No tasks in this milestone."}</p>}
        </div>
        <div className="md-list donecol">
          <h4><span className="md-dot ok" /> Done <em>{doneList.length}</em></h4>
          {doneList.length ? doneList.map(row) : <p className="md-empty">Nothing ticked yet.</p>}
        </div>
      </div>

      {p.only ? null : <div className="md-people">
        <h4>Who's where on M{p.k + 1}</h4>
        <div className="md-plist">
          {p.members.map(m => {
            const mine = p.list.filter(i => i.m.slug === m.slug);
            const d = mine.filter(i => p.done[i.id]).length;
            const pct = mine.length ? Math.round((100 * d) / mine.length) : 0;
            return (
              <Link to={"/" + m.slug} className={"md-person" + (pct === 100 ? " full" : "")} key={m.slug}>
                <Avatar m={m} className="pav" />
                <span className="md-pname">{first(m)}{m.slug === p.me ? " (you)" : ""}</span>
                <span className="md-pbar"><span style={{ width: pct + "%" }} /></span>
                <span className="md-pnum">{d}/{mine.length}</span>
              </Link>
            );
          })}
        </div>
      </div>}

      {p.guide ? (
        <div className="md-guide">
          <button type="button" className="gbtn" aria-expanded={showGuide} onClick={() => setShowGuide(s => !s)}>{showGuide ? "Hide" : "How the team gets there"} <span aria-hidden="true">{showGuide ? "▴" : "▾"}</span></button>
          {showGuide ? <MilestoneGuideView guide={p.guide} label="Goal" /> : null}
        </div>
      ) : null}
    </section>
  );
}

/** One task everyone has to do: a circle per member, green when they've ticked it. Only your own circle can be ticked. */
function SharedRow({ text, items, me, done }: { text: string; items: Item[]; me?: string; done: Record<string, boolean> }) {
  const { setDone, guides } = useHub();
  const [open, setOpen] = useState(false);
  const guide = guides[items[0]?.id];
  const all = items.every(i => done[i.id]);
  return (
    <div className={"grp md-grp" + (all ? " alldone" : "")}>
      <div className="md-grpline">
        <span className="md-grptext">{all ? "✓ " : ""}{text}</span>
        <span className="dots">
          {items.map(i => (
            <label title={`${first(i.m)}: ${done[i.id] ? "done" : "not yet"}`} key={i.id}>
              <input type="checkbox" data-id={i.id} checked={!!done[i.id]} disabled={!me || me !== i.m.slug}
                onChange={e => setDone(i.id, e.target.checked)} aria-label={`${text}: ${first(i.m)}`} />
              <i><Avatar m={i.m} className="gav" /></i>
            </label>
          ))}
        </span>
        {guide ? <button type="button" className="gbtn" aria-expanded={open} onClick={() => setOpen(o => !o)}>{open ? "Hide" : "Steps"} <span aria-hidden="true">{open ? "▴" : "▾"}</span></button> : null}
      </div>
      {open && guide ? <GuideView guide={guide} /> : null}
    </div>
  );
}

/** A toy wedge-shaped supercar seen from above, pointing right (our own drawing). */
function ToyCar() {
  return (
    <svg viewBox="0 0 64 32" width="64" height="32" aria-hidden="true">
      <defs>
        <linearGradient id="carbody" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffd84a" /><stop offset=".5" stopColor="#f5b800" /><stop offset="1" stopColor="#d99a00" />
        </linearGradient>
      </defs>
      <ellipse cx="32" cy="17" rx="29" ry="13" fill="#0003" />
      {/* tyres */}
      <rect x="11" y="1.5" width="11" height="5" rx="2" fill="#1c1714" /><rect x="43" y="2.5" width="10" height="4.5" rx="2" fill="#1c1714" />
      <rect x="11" y="25.5" width="11" height="5" rx="2" fill="#1c1714" /><rect x="43" y="25" width="10" height="4.5" rx="2" fill="#1c1714" />
      {/* wedge body */}
      <path d="M5 9.5 Q5 5 11 5 L46 6 Q60 8.5 62 16 Q60 23.5 46 26 L11 27 Q5 27 5 22.5 Z" fill="url(#carbody)" stroke="#b07c00" strokeWidth=".8" />
      {/* rear wing and engine vents */}
      <rect x="2.5" y="6.5" width="4" height="19" rx="1.5" fill="#1c1714" />
      <path d="M13 11h7M13 14.5h7M13 18h7M13 21.5h7" stroke="#8a6200" strokeWidth="1.1" strokeLinecap="round" />
      {/* cockpit glass */}
      <path d="M25 9 L38 9.8 Q44 16 38 22.2 L25 23 Q21.5 16 25 9 Z" fill="#1c1714" />
      <path d="M36 11 Q40.5 16 36 21" stroke="#9fd3ff" strokeWidth="1.4" fill="none" strokeLinecap="round" opacity=".85" />
      {/* racing stripe and headlights */}
      <path d="M44 16 H60" stroke="#d23a24" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M55 9.5 l4 2.5M55 22.5 l4 -2.5" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}
