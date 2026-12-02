import { useState } from "react";
import { Link, Navigate, useParams } from "react-router";
import { MilestoneGuideView } from "../components/Guide";
import { Chk, LoginNote, Meter } from "../components/bits";
import { useHub } from "../lib/hub";
import { G, first, gitOk, gitPct, pctOf, targets, VLAB } from "../lib/logic";
import type { GitKey } from "../lib/types";

export default function MemberPage() {
  const { slug = "" } = useParams();
  const { ready, members, items, videos, phases, done, vs, git, cw, GT, user, authChecked, cycleVideo, bumpGit } = useHub();
  if (!ready) return <section data-view="member" className="band on"><div className="wrap" id="member"></div></section>;
  const m = members.find(x => x.slug === slug);
  if (!m) return <Navigate to="/team" replace />;

  const T = targets(cw);
  const mine = items.filter(i => i.m.slug === m.slug);
  const byW = [1,2,3,4,5,6].map(w => [w, mine.filter(i => i.w === w)] as const).filter(x => x[1].length);
  const vids = videos[m.slug] ?? [];
  const vc = vids.filter(x => (vs[x.key] || 0) === 2).length, vt = vids.length;
  const p = pctOf(mine, done);
  const g = G(git, m.slug), tot = g.fe + g.be, ok = gitOk(git, m.slug, GT), gp = gitPct(g, GT);
  const canGit = user?.member === m.slug;
  const GROWS: [GitKey, string, number][] = [["fe","Frontend commits",GT.fe],["be","Backend commits",GT.be],["pro","Pull requests opened",GT.pro],["prr","PRs reviewed & merged",GT.prr]];

  return (
    <section data-view="member" className="band on"><div className="wrap" id="member">
      <Link className="back" to="/team">← All members</Link>
      <div className="mhead"><span className="av">{m.initials}</span><div><h1>{m.name}{m.lead ? " 👑" : ""}</h1><p className="lede" style={{ marginTop: 6 }}><span className="tag">{m.role}</span> · Student ID {m.sid}</p></div></div>
      <div className="trio">
        <div><Meter pct={p} /><p className="note"><b>{p}%</b> of your checklist done</p></div>
        <div><Meter pct={vt ? Math.round(100 * vc / vt) : 0} /><p className="note"><b>{vc + " of " + vt}</b> study videos watched</p></div>
        <div><Meter pct={gp} /><p className="note"><b>{ok ? "All Git targets met ✓" : gp + "% of Git targets met"}</b></p></div>
      </div>
      <div className="cols">
        <div style={{ display: "grid", gap: 20, alignContent: "start" }}>
          <div className="box"><h3>Your feature</h3><p style={{ margin: "0 0 8px" }}><b>{m.feature}</b></p>
            {m.models.length ? <p className="note" style={{ margin: "0 0 10px" }}>Model{m.models.length > 1 ? "s" : ""} you own: {m.models.map((x, i) => <span key={x}>{i ? " " : ""}<span className="tag">{x}</span></span>)}</p> : null}
            <ul className="plain">{m.tasks.map(t => <li key={t}>{t}</li>)}</ul>
            <p className="note">Suggested branches: {m.branches.map((b, i) => <span key={b}>{i ? ", " : ""}<code>{b}</code></span>)}</p></div>

          <div className="box"><h3>Your Git record</h3><p className="note" style={{ margin: "0 0 10px" }}>Update this as you go: real commits only, and PRs a teammate merged.</p>
            <div className="gitgrid">
              {GROWS.map(([k, label, t]) => (
                <div className="grow" key={k}>
                  <span>{label}<small>target {t}+</small></span>
                  <span className="ctr">
                    <button type="button" disabled={!canGit} onClick={() => bumpGit(m.slug, k, -1)} aria-label={`Decrease ${label}`}>−</button>
                    <b>{g[k]}</b>
                    <button type="button" disabled={!canGit} onClick={() => bumpGit(m.slug, k, 1)} aria-label={`Increase ${label}`}>+</button>
                  </span>
                  <em className={g[k] >= t ? "ok" : ""}>{g[k] >= t ? "✓" : (t - g[k]) + " to go"}</em>
                </div>
              ))}
              <div className="grow"><span>Total commits<small>target {GT.total}+</small></span><span className="ctr"><b>{tot}</b></span><em className={tot >= GT.total ? "ok" : ""}>{tot >= GT.total ? "✓" : (GT.total - tot) + " to go"}</em></div>
            </div>
            <LoginNote />
            {user && !canGit && authChecked ? <p className="note lock">Only {first(m)} can change these counters.</p> : null}
          </div>

          <div className="box"><h3>Study plan</h3>
            <ul className="study">
              {vids.map(x => {
                const n = vs[x.key] || 0;
                return (
                  <li className="vrow" key={x.key}>
                    <a href={x.url} target="_blank" rel="noopener"><span className={"play" + (x.search ? " s" : "")}></span><span><b>{x.title}</b><small>{x.search ? "YouTube search · " + x.meta : x.meta + " · " + x.why}</small></span></a>
                    <button type="button" className="vbtn" data-s={n} disabled={!user} onClick={() => cycleVideo(x.key)}>{VLAB[n]}</button>
                  </li>
                );
              })}
            </ul>
            <p className="note">Tap the button beside a video to move it from Not started to Watching to Watched. Red icons open a specific video; grey ones open a YouTube search.</p>
            <LoginNote style={{ marginTop: 6 }} />
          </div>
        </div>
        <div className="box"><h3>Your checklist</h3>
          <p className="note" style={{ margin: "0 0 6px" }}>Tap <b>Steps</b> on any task for exactly how to do it, and when it counts as done.</p>
          <LoginNote style={{ margin: "0 0 6px" }} />
          {byW.map(([w, list]) => (
            <div className="week" key={w}>
              <h4>M{w} · {phases[w - 1]} · by {T[w - 1]}</h4>
              <MilestoneToggle w={w} />
              {list.map(i => <Chk key={i.id} id={i.id} t={i.t} withGuide />)}
            </div>
          ))}
        </div>
      </div>
    </div></section>
  );
}

/** Opens the milestone's guide (how the whole team reaches it) under the phase heading. */
function MilestoneToggle({ w }: { w: number }) {
  const { milestoneGuides, miles } = useHub();
  const [open, setOpen] = useState(false);
  const g = milestoneGuides[w - 1];
  if (!g) return null;
  return (
    <>
      <button type="button" className="gbtn mtoggle" aria-expanded={open} onClick={() => setOpen(o => !o)}>
        {open ? "Hide" : "How the team reaches"} M{w}{miles[w - 1] ? `: ${miles[w - 1][0]}` : ""} <span aria-hidden="true">{open ? "▴" : "▾"}</span>
      </button>
      {open ? <MilestoneGuideView guide={g} label={`M${w} goal`} /> : null}
    </>
  );
}
