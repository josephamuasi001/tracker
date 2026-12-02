import { useEffect, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import { Link } from "react-router";
import { useHub } from "../lib/hub";
import { first, targets } from "../lib/logic";
import type { Item } from "../lib/types";
import { Chk } from "./bits";
import { MilestoneGuideView } from "./Guide";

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

export default function MilestoneBoard() {
  const { items, done, miles, phases, members, milestoneGuides, user, cw, ready } = useHub();
  const T = targets(cw);
  const grow = useGrow();
  const stats = miles.map((_, k) => {
    const list = items.filter(i => i.w === k + 1);
    const d = list.filter(i => done[i.id]).length;
    return { list, done: d, total: list.length, pct: list.length ? Math.round((100 * d) / list.length) : 0 };
  });
  const current = stats.findIndex(s => s.pct < 100);
  const [picked, setPicked] = useState<number | null>(null);
  const active = picked ?? (current < 0 ? Math.max(0, miles.length - 1) : current);

  const onKey = (e: KeyboardEvent) => {
    const k = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
    if (!k) return;
    e.preventDefault();
    const next = (active + k + miles.length) % miles.length;
    setPicked(next);
    document.getElementById(`chev-${next}`)?.focus();
  };

  if (!ready || !miles.length) return <div className="mboard-wrap" aria-busy="true" />;

  return (
    <div className="mboard-wrap">
      <div className="mboard" role="tablist" aria-label="Milestones" onKeyDown={onKey}>
        {miles.map((m, k) => {
          const s = stats[k];
          const state = s.pct === 100 ? "done" : k === current ? "now" : s.pct > 0 ? "started" : "todo";
          const points = m[1].split(/;\s*/).filter(Boolean);
          return (
            <div className={"mcol " + state + (active === k ? " sel" : "")} key={k} style={{ "--c": stage(k).c } as CSSProperties}>
              <button
                type="button" role="tab" id={`chev-${k}`} aria-selected={active === k} aria-controls="mdetail" tabIndex={active === k ? 0 : -1}
                className={"chev" + (k === 0 ? " first" : "")} onClick={() => setPicked(k)}
              >
                <span className="chev-top">
                  <span className="chev-ic">{stage(k).icon}</span>
                  {state === "done" ? <span className="chev-badge">✓</span> : state === "now" ? <span className="chev-badge now">Now</span> : null}
                </span>
                <span className="chev-n">M{k + 1} · by {T[k]}</span>
                <b className="chev-title">{m[0]}</b>
                <span className="chev-bar" aria-hidden="true"><span style={{ width: (grow ? s.pct : 0) + "%" }} /></span>
                <span className="chev-pct">{s.pct === 100 ? "Complete" : `${s.pct}% · ${s.done} of ${s.total} tasks`}</span>
              </button>
              <ul className="mpoints">{points.map(p => <li key={p}>{p.charAt(0).toUpperCase() + p.slice(1)}</li>)}</ul>
            </div>
          );
        })}
      </div>
      <p className="mlater"><span>After the course</span> Real online payments (e.g. Mobile Money) instead of the simulated checkout</p>

      <MilestoneDetail k={active} list={stats[active].list} title={miles[active][0]} desc={miles[active][1]} phase={phases[active]} by={T[active]}
        pct={stats[active].pct} doneCount={stats[active].done} total={stats[active].total} guide={milestoneGuides[active]} members={members} me={user?.member} done={done} />
    </div>
  );
}

function MilestoneDetail(p: {
  k: number; list: Item[]; title: string; desc: string; phase?: string; by: string; pct: number; doneCount: number; total: number;
  guide?: Parameters<typeof MilestoneGuideView>[0]["guide"]; members: ReturnType<typeof useHub>["members"]; me?: string; done: Record<string, boolean>;
}) {
  const isMember = !!p.me && p.members.some(m => m.slug === p.me);
  const [view, setView] = useState<"me" | "team">(isMember ? "me" : "team");
  const [showGuide, setShowGuide] = useState(false);
  useEffect(() => { if (!isMember) setView("team"); }, [isMember]);

  const shown = view === "me" ? p.list.filter(i => i.m.slug === p.me) : p.list;
  const left = shown.filter(i => !p.done[i.id]);
  const doneList = shown.filter(i => p.done[i.id]);
  const row = (i: Item) => <Chk key={i.id} id={i.id} t={i.t} who={view === "team" ? first(i.m) : undefined} owner={i.m.slug} withGuide />;

  return (
    <section className="mdetail" id="mdetail" role="tabpanel" aria-labelledby={`chev-${p.k}`} key={p.k} style={{ "--c": stage(p.k).c } as CSSProperties}>
      <header className="md-head">
        <span className="md-ic">{stage(p.k).icon}</span>
        <div className="md-titles">
          <span className="md-n">M{p.k + 1}{p.phase ? ` · ${p.phase}` : ""} · by {p.by}</span>
          <h3>{p.title}</h3>
          <p>{p.desc}</p>
        </div>
        <div className="md-ringbox"><Ring pct={p.pct} /><small>{p.doneCount} of {p.total} team tasks</small></div>
      </header>

      <div className="md-bar">
        <div className="md-switch" role="group" aria-label="Whose tasks">
          {isMember ? <button type="button" className={"chip" + (view === "me" ? " on" : "")} aria-pressed={view === "me"} onClick={() => setView("me")}>My tasks</button> : null}
          <button type="button" className={"chip" + (view === "team" ? " on" : "")} aria-pressed={view === "team"} onClick={() => setView("team")}>Whole team</button>
        </div>
        {!p.me ? <span className="note" style={{ margin: 0 }}><Link to="/login">Log in</Link> to see and tick your own tasks.</span> : null}
      </div>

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

      <div className="md-people">
        <h4>Who's where on M{p.k + 1}</h4>
        <div className="md-plist">
          {p.members.map(m => {
            const mine = p.list.filter(i => i.m.slug === m.slug);
            const d = mine.filter(i => p.done[i.id]).length;
            const pct = mine.length ? Math.round((100 * d) / mine.length) : 0;
            return (
              <Link to={"/" + m.slug} className={"md-person" + (pct === 100 ? " full" : "")} key={m.slug}>
                <span className="pav">{m.initials}</span>
                <span className="md-pname">{first(m)}{m.slug === p.me ? " (you)" : ""}</span>
                <span className="md-pbar"><span style={{ width: pct + "%" }} /></span>
                <span className="md-pnum">{d}/{mine.length}</span>
              </Link>
            );
          })}
        </div>
      </div>

      {p.guide ? (
        <div className="md-guide">
          <button type="button" className="gbtn" aria-expanded={showGuide} onClick={() => setShowGuide(s => !s)}>{showGuide ? "Hide" : "How the team gets there"} <span aria-hidden="true">{showGuide ? "▴" : "▾"}</span></button>
          {showGuide ? <MilestoneGuideView guide={p.guide} label="Goal" /> : null}
        </div>
      ) : null}
    </section>
  );
}
