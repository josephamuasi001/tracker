import { useState } from "react";
import { Link } from "react-router";
import { GuideView } from "../components/Guide";
import MilestoneBoard from "../components/MilestoneBoard";
import { Chk, LoginNote } from "../components/bits";
import { useHub } from "../lib/hub";
import { first, groupWeek, targets } from "../lib/logic";

export default function Roadmap() {
  const { members, items, phases, done, cw, user, setWeek, setDone } = useHub();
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
      <p className="lede">Each stage fills up as its tasks are ticked. Click a stage to see what's done and what's still to do, for you or the whole team.</p>
      <MilestoneBoard />

      <h2 style={{ marginTop: 40 }}>All tasks by phase</h2>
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
