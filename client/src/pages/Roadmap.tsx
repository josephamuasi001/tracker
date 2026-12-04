import BuildMap from "../components/BuildMap";
import MilestoneBoard from "../components/MilestoneBoard";
import { LoginNote } from "../components/bits";
import { GithubLine } from "../components/GithubBits";
import { useHub } from "../lib/hub";

export default function Roadmap() {
  const { cw, user, setWeek } = useHub();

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
      <GithubLine />
      {user ? <p className="note" style={{ marginTop: 8 }}>You can tick only your own tasks. Everyone else's are view-only.</p> : null}

      <h2 style={{ marginTop: 28 }}>How everyone's parts build Choply</h2>
      <p className="lede">A student's journey through the app, stop by stop. Each stop shows who builds it and how many of its parts are done. Click a stop to see the parts. Below, every member has a pickup truck that drives to the level they've reached. Everyone sees the same trucks, and they move as soon as tasks are ticked.</p>
      <BuildMap />

      <h2 style={{ marginTop: 36 }}>Milestones</h2>
      <p className="lede">Follow the road from Start to M6. The pickup truck and the coloured part of the road show how far the team has got, and it grows as tasks are ticked. Click a milestone to see what's done and what's still to do, for you or the whole team.</p>
      <MilestoneBoard />

    </div></section>
  );
}
