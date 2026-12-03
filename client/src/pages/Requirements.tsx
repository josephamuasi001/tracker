import { Link } from "react-router";
import { Chk, LoginNote } from "../components/bits";
import { useHub } from "../lib/hub";
import { G, first, gitOk } from "../lib/logic";

export default function Requirements() {
  const { members, reqItems, modelsTable, done, git, GT, ready } = useHub();
  const name = (slug: string) => { const m = members.find(x => x.slug === slug); return m ? first(m) : slug; };

  return (
    <section data-view="requirements" className="band on"><div className="wrap">
      <h1>What the course requires</h1>
      <p className="lede">Taken from the DCIT323 final project instructions. Tick each one off as a group once it's really done.</p>
      <div className="cols">
        <div style={{ display: "grid", gap: 20, alignContent: "start" }}>
          <div className="box"><h3>The app and submission</h3>
            <LoginNote style={{ margin: "0 0 6px" }} />
            <div id="reqs">{reqItems.map(r => <Chk key={r.id} id={r.id} t={r.t} />)}</div>
            <p className="note"><b id="reqPct">{ready ? reqItems.filter(r => done[r.id]).length + " of " + reqItems.length : ""}</b> of requirements met</p></div>
          <div className="box"><h3>Our models (at least 5)</h3>
            <div className="scroll"><table className="tbl"><thead><tr><th>Model</th><th>Holds</th><th>Owner</th></tr></thead><tbody id="models">
              {modelsTable.map(x => <tr key={x[0]}><td><b>{x[0]}</b></td><td>{x[1]}</td><td><Link to={"/" + x[2]}>{name(x[2])}</Link></td></tr>)}
            </tbody></table></div>
            <p className="note">Each model needs real data, not placeholders. Six models gives us one spare.</p></div>
        </div>
        <div style={{ display: "grid", gap: 20, alignContent: "start" }}>
          <div className="box"><h3>Git rules for every member</h3>
            <ul className="plain">
              <li>Work on your feature branch, never on <code>main</code>: <code>feat/&lt;feature&gt;-&lt;your-name&gt;</code>, e.g. <code>feat/restaurant-discovery-joseph</code>. Pull the latest changes before you start.</li>
              <li><b>Make every commit yourself, from your own GitHub account.</b> Never let Claude, Copilot or any other AI tool commit, push, open or merge pull requests for you. Those commits can be credited to the AI, not to you.</li>
              <li>Merge every branch through a pull request that a teammate reviews and merges. <b>Never merge your own PR: that's a zero.</b></li>
              <li>Open at least <b>{GT.pro}</b> pull requests, and review and merge at least <b>{GT.prr}</b> of your teammates' PRs.</li>
              <li>Make at least <b>{GT.total}</b> real commits on your feature, frontend and backend, with at least <b>{GT.fe}</b> in each repository.</li>
              <li>Resolve merge conflicts with the teammate involved; never force-push over shared work.</li>
              <li>Empty, whitespace-only and README-only commits don't count.</li>
              <li>Link your Git email to your GitHub account, or your commits won't be credited.</li>
            </ul>
            <div id="gitTeam" className="gteam">
              {members.map(m => {
                const g = G(git, m.slug);
                return <Link key={m.slug} to={"/" + m.slug} className={gitOk(git, m.slug, GT) ? "ok" : ""}><b>{first(m)}</b><span>{g.fe + g.be}/{GT.total} commits · {g.pro}/{GT.pro} PRs · {g.prr}/{GT.prr} merged</span></Link>;
              })}
            </div>
          </div>
          <div className="box"><h3>Individual work</h3>
            <ul className="plain">
              <li>A <b>handwritten reflection</b>, scanned or photographed and uploaded to LabClassroom. Expect questions about one of your commits or PRs, your hardest bug, and what you'd do differently.</li>
              <li>A <b>presentation</b> of what you built, how it works and the commits and PRs behind it, with the live app ready to show.</li>
            </ul></div>
        </div>
      </div>
    </div></section>
  );
}
