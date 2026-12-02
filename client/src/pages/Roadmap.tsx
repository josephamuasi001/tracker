import { useState } from "react";
import { Link } from "react-router";
import { GuideView, MilestoneGuideView } from "../components/Guide";
import { Chk, LoginNote, Meter } from "../components/bits";
import { useHub } from "../lib/hub";
import { first, groupWeek, pctOf, targets } from "../lib/logic";

export default function Roadmap() {
  const { members, items, phases, miles, done, cw, user, setWeek, setDone, milestoneGuides } = useHub();
  const [openMile, setOpenMile] = useState<number | null>(null);
  const T = targets(cw);

  return (
    <section data-view="roadmap" className="band on"><div className="wrap">
      <h1>From setup to Week 11</h1>
      <p className="lede">The app must be deployed by Week 11, and presentations run in Weeks 11 and 12. Set the current course week and the target weeks below update to fit the time we have left.</p>
      <div className="cw">
        <label htmlFor="cw">Current course week</label>
        <select id="cw" value={String(cw || 0)} disabled={!user} onChange={e => setWeek(+e.target.value || 0)}>
          <option value="0">Not set</option>
          {[1,2,3,4,5,6,7,8,9,10,11,12].map(n => <option key={n} value={n}>Week {n}</option>)}
        </select>
        <span className="note" id="cwNote" style={{ margin: 0 }}>{cw ? "Milestones run from Week " + Math.min(cw, 10) + " to Week 10, leaving Weeks 11–12 to present." : "Not set yet."}</span>
      </div>
      <LoginNote style={{ marginTop: 8 }} />
      {user ? <p className="note" style={{ marginTop: 8 }}>You can tick only your own tasks, including your own circle in the shared rows. Everyone else's are view-only.</p> : null}

      <h2 style={{ marginTop: 28 }}>Milestones</h2>
      <p className="lede">A milestone is complete when every task in its phase is ticked. Tap <b>Steps</b> on a milestone for how the team gets there, and on any task for how to do it.</p>
      <div className="miles" id="miles">
        {miles.map((x, k) => {
          const l = items.filter(i => i.w === k + 1), p = pctOf(l, done);
          return (
            <div className={"mile" + (p === 100 ? " done" : "")} key={k}>
              <span className="n">M{k + 1} · by {T[k]}</span><b>{x[0]}</b><small>{x[1]}</small><Meter pct={p} />
              {p === 100 ? <span className="st d">Complete</span> : p > 0 ? <span className="st p">In progress</span> : <span className="st">Not started</span>}
              {milestoneGuides[k] ? <button type="button" className="gbtn" aria-expanded={openMile === k} aria-controls="mile-guide" onClick={() => setOpenMile(o => (o === k ? null : k))}>{openMile === k ? "Hide steps ▴" : "Steps ▾"}</button> : null}
            </div>
          );
        })}
        {miles.length ? <div className="mile future"><span className="n">After the course</span><b>Payments</b><small>Real online payment (e.g. Mobile Money) instead of the simulated checkout</small><span className="st">Later version</span></div> : null}
      </div>
      {openMile !== null && milestoneGuides[openMile] ? (
        <div className="box mileguide">
          <h3>M{openMile + 1} · {miles[openMile]?.[0]} · by {T[openMile]}</h3>
          <MilestoneGuideView guide={milestoneGuides[openMile]} label="Goal" id="mile-guide" />
        </div>
      ) : null}

      <h2 style={{ marginTop: 40 }}>Tasks by phase</h2>
      <div className="legend" id="legend">
        {members.map(m => <Link key={m.slug} className="tag" to={"/" + m.slug} style={{ textDecoration: "none" }}>{first(m)} · {m.role}</Link>)}
      </div>
      <div className="weeks" id="weeks">
        {phases.length ? [1,2,3,4,5,6].map(w => {
          const list = items.filter(i => i.w === w);
          return (
            <div className="wcol" key={w}>
              <h3>{phases[w - 1]}<small>M{w} · by {T[w - 1]}</small></h3>
              <p><span>{list.filter(i => done[i.id]).length + "/" + list.length + " done"}</span></p>
              {groupWeek(list).map(u => "group" in u ? (
                <div className="grp" key={u.group}>
                  <span>{u.group}</span>
                  <span className="dots">
                    {u.items.map(i => (
                      <label title={first(i.m)} key={i.id}>
                        <input type="checkbox" data-id={i.id} checked={!!done[i.id]} disabled={!user || user.member !== i.m.slug} onChange={e => setDone(i.id, e.target.checked)} aria-label={`${u.group}: ${first(i.m)}`} />
                        <i>{i.m.initials}</i>
                      </label>
                    ))}
                  </span>
                  <GroupGuide id={u.items[0].id} />
                </div>
              ) : <Chk key={u.item.id} id={u.item.id} t={u.item.t} who={first(u.item.m)} owner={u.item.m.slug} withGuide />)}
            </div>
          );
        }) : null}
      </div>
    </div></section>
  );
}

/** "Steps" for a grouped row (the same task for everyone). */
function GroupGuide({ id }: { id: string }) {
  const { guides } = useHub();
  const [open, setOpen] = useState(false);
  const g = guides[id];
  if (!g) return null;
  return (
    <>
      <button type="button" className="gbtn" aria-expanded={open} onClick={() => setOpen(o => !o)}>{open ? "Hide ▴" : "Steps ▾"}</button>
      {open ? <GuideView guide={g} /> : null}
    </>
  );
}
