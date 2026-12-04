import { Link } from "react-router";
import { StackSplit } from "../components/GithubBits";
import { CountUp, Meter, SyncLine } from "../components/bits";
import { useHub } from "../lib/hub";
import { G, gitOk, pctOf, targets } from "../lib/logic";
import { shortWhen } from "../lib/time";
import { fmtDur, studyTotals } from "../components/Study";
import { Avatar } from "../components/Avatar";
import { Linkify } from "./Chat";

export default function Team() {
  const { members, items, videos, miles, done, vp, git, cw, GT, user, ready } = useHub();
  const T = targets(cw);
  const p = pctOf(items, done);
  const nm = miles.findIndex((_x, k) => pctOf(items.filter(i => i.w === k + 1), done) < 100);
  const allCount = ready
    ? items.filter(i => done[i.id]).length + " of " + items.length + " team tasks ticked off · " +
      (nm < 0 ? "all milestones complete" : "next: M" + (nm + 1) + " " + miles[nm][0] + ", by " + T[nm])
    : "";

  return (
    <section data-view="team" className="band on"><div className="wrap">
      <AnnouncementStrip />
      <div className="hero">
        <div>
          <h1>Who's cooking what for Choply</h1>
          <p className="lede">Our DCIT323 final project: a full-stack food delivery app for students in and around the University of Ghana, Legon. Find a restaurant, order from its menu and track the delivery. Each of us builds one feature end to end, frontend and backend. It has to be live by Week 11, and each of us presents our own part. Pick your name to see your feature, your Git targets, what to study and your checklist.</p>
          <div style={{ marginTop: 24 }}>
            <div className="big"><span id="allPct"><CountUp value={p} />%</span> <small>done</small></div>
            <Meter pct={p} style={{ marginTop: 12 }} />
            <p className="note" id="allCount">{allCount}</p>
          </div>
          <SyncLine />
        </div>
        <div className="board" id="board">
          {members.map(m => {
            const mine = items.filter(i => i.m.slug === m.slug);
            const mp = pctOf(mine, done);
            const vids = videos[m.slug] ?? [];
            const st = studyTotals(vids, vp);
            const g = G(git, m.slug), tot = g.fe + g.be;
            return (
              <Link className="mcard" to={"/" + m.slug} key={m.slug}>
                <Avatar m={m} />
                <span>
                  <b>{m.name}{m.lead ? " 👑" : ""}{user?.member === m.slug ? <> <span className="tag">You</span></> : null}</b>
                  <span className="meta"> · {m.role}</span>
                  <Meter pct={mp} />
                  <StackSplit slug={m.slug} compact />
                  <span className="meta">
                    <span>{"Videos " + st.done + "/" + st.total + (st.watched ? " · " + fmtDur(st.watched) + " watched" : "")}</span> · <span>{gitOk(git, m.slug, GT) ? "Git targets met ✓" : "Git: " + tot + "/" + GT.total + " commits, " + g.pro + "/" + GT.pro + " PRs, " + g.prr + "/" + GT.prr + " merged"}</span>
                  </span>
                </span>
                <span className="pct"><CountUp value={mp} ms={700} />%</span>
              </Link>
            );
          })}
        </div>
      </div>
      <div className="stack">
        <div><h3 style={{ marginBottom: 10 }}>Required stack: two repos, TypeScript in both</h3>
          <div className="flow">
            <div><b>Frontend repo</b><small>React (Vite) + TypeScript + Tailwind CSS → Vercel or Netlify</small></div><i>→</i>
            <div><b>Backend repo</b><small>Express.js + TypeScript (Node) → Render</small></div><i>→</i>
            <div><b>Database</b><small>MongoDB Atlas, one free cluster for the group</small></div>
          </div>
          <p className="note">Both repositories are created on LabClassroom once the group leader accepts the assignment.</p>
        </div>
        <div className="later"><b>Later versions</b><p>Real online payments (e.g. Mobile Money) come after the course project. For now checkout is simulated, and payments aren't part of what we're graded on.</p></div>
      </div>
      <Link className="cta" to="/designs"><h3>See how Choply's pages will look</h3><span>Home · Restaurants · Menu · Cart · Tracking · Log in →</span></Link>
    </div></section>
  );
}

/** The latest announcements (last 14 days), shown above everything else on the Team page. */
function AnnouncementStrip() {
  const { announcements } = useHub();
  const recent = [...announcements].reverse().filter(a => Date.now() - new Date(a.createdAt).getTime() < 14 * 86_400_000).slice(0, 2);
  if (!recent.length) return null;
  return (
    <div className="annstrip" role="region" aria-label="Announcements">
      <div className="annhead"><b>📣 Announcements</b><Link to="/chat">See all and post →</Link></div>
      {recent.map(a => (
        <p key={a.id}><span className="annmeta">{a.authorName} · {shortWhen(a.createdAt)}</span><Linkify text={a.text} /></p>
      ))}
    </div>
  );
}
