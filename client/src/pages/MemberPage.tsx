import { Link, Navigate, useParams } from "react-router";
import MilestoneBoard from "../components/MilestoneBoard";
import { Avatar, PhotoControls } from "../components/Avatar";
import { LoginNote, Meter } from "../components/bits";
import { useHub } from "../lib/hub";
import { G, first, gitOk, gitPct, pctOf } from "../lib/logic";
import { fmtDur, StudyItem, studyTotals } from "../components/Study";
import type { GitKey } from "../lib/types";
import { GithubLine, StackSplit } from "../components/GithubBits";
import { ago } from "../lib/ago";

export default function MemberPage() {
  const { slug = "" } = useParams();
  const { ready, members, items, videos, done, vp, git, GT, user, authChecked, bumpGit, gitSrc } = useHub();
  if (!ready) return <section data-view="member" className="band on"><div className="wrap" id="member"></div></section>;
  const m = members.find(x => x.slug === slug);
  if (!m) return <Navigate to="/team" replace />;

  const mine = items.filter(i => i.m.slug === m.slug);
  const vids = videos[m.slug] ?? [];
  const st = studyTotals(vids, vp);
  const studyPct = st.watched + st.left ? Math.round((100 * st.watched) / (st.watched + st.left)) : 0;
  const p = pctOf(mine, done);
  const g = G(git, m.slug), tot = g.fe + g.be, ok = gitOk(git, m.slug, GT), gp = gitPct(g, GT);
  const fromGh = gitSrc[m.slug]?.source === "github", syncedAt = gitSrc[m.slug]?.syncedAt;
  const canGit = user?.member === m.slug && !fromGh;
  const isMe = canGit;
  const whose = isMe ? "Your" : `${first(m)}'s`;
  const GROWS: [GitKey, string, number][] = [["fe","Frontend commits",GT.fe],["be","Backend commits",GT.be],["pro","Pull requests opened",GT.pro],["prr","PRs reviewed & merged",GT.prr]];

  return (
    <section data-view="member" className="band on"><div className="wrap" id="member">
      <Link className="back" to="/team">← All members</Link>
      <div className="mhead"><Avatar m={m} /><div><h1>{m.name}{m.lead ? " 👑" : ""}</h1>{isMe ? <PhotoControls member={m} /> : null}<p className="lede" style={{ marginTop: 6 }}><span className="tag">{m.role}</span> · Student ID {m.sid}</p></div></div>
      {authChecked && !isMe ? (
        <p className="viewonly" role="note">👀 You're viewing <b>{first(m)}'s</b> dashboard. Everyone can see it, but only {first(m)} can tick tasks, record videos or change the Git record.{user ? null : <> <Link to="/login">Log in</Link> to open your own.</>}</p>
      ) : null}
      <div className="trio">
        <div><Meter pct={p} /><p className="note"><b>{p}%</b> of {isMe ? "your" : "the"} checklist done</p></div>
        <div><Meter pct={studyPct} /><p className="note"><b>{st.done} of {st.total}</b> videos watched · <b>{fmtDur(st.watched)}</b> watched, <b>{fmtDur(st.left)}</b> left{st.unknown ? ` (+ ${st.unknown} not picked yet)` : ""}</p></div>
        <div><Meter pct={gp} /><p className="note"><b>{ok ? "All Git targets met ✓" : gp + "% of Git targets met"}</b></p></div>
      </div>
      <section className="myroad" aria-label={`${whose} roadmap`}>
        <h2>{isMe ? "Your road" : `${first(m)}'s road`}</h2>
        <p className="lede">{isMe ? "Your" : `${first(m)}'s`} tasks, milestone by milestone. The coloured road shows how far {isMe ? "you've" : `${first(m)} has`} got. Click a milestone to see what's done and what's still to do, with <b>Steps</b> for every task.</p>
        <LoginNote style={{ margin: "6px 0 0" }} />
        <GithubLine />
        <MilestoneBoard member={m} />
      </section>

      <div className="cols">
        <div style={{ display: "grid", gap: 20, alignContent: "start" }}>
          <div className="box"><h3>{whose} feature</h3><p style={{ margin: "0 0 8px" }}><b>{m.feature}</b></p>
            <p className="note" style={{ margin: "0 0 6px" }}><b>Full stack:</b> {isMe ? "you build" : `${first(m)} builds`} this feature in both repos, the backend (models and endpoints) and the frontend (pages).</p>
            <StackSplit slug={m.slug} />
            {m.models.length ? <p className="note" style={{ margin: "0 0 10px" }}>Model{m.models.length > 1 ? "s" : ""} {isMe ? "you own" : "owned"}: {m.models.map((x, i) => <span key={x}>{i ? " " : ""}<span className="tag">{x}</span></span>)}</p> : null}
            <ul className="plain">{m.tasks.map(t => <li key={t}>{t}</li>)}</ul>
            <p className="note">Suggested branches: {m.branches.map((b, i) => <span key={b}>{i ? ", " : ""}<code>{b}</code></span>)}</p></div>

          <div className="box"><h3>{whose} Git record</h3>{fromGh
              ? <p className="note" style={{ margin: "0 0 10px" }}>Counted automatically from the Choply repos{m.github ? <> for <b>@{m.github}</b></> : null}: commits on main (not merges), PRs opened, and teammates' PRs merged.{syncedAt ? ` Updated ${ago(syncedAt)}.` : ""}</p>
              : <p className="note" style={{ margin: "0 0 10px" }}>Update this as you go: real commits only, and PRs a teammate merged.</p>}
            <div className="gitgrid">
              {GROWS.map(([k, label, t]) => (
                <div className="grow" key={k}>
                  <span>{label}<small>target {t}+</small></span>
                  <span className="ctr">
                    {fromGh ? null : <button type="button" disabled={!canGit} onClick={() => bumpGit(m.slug, k, -1)} aria-label={`Decrease ${label}`}>−</button>}
                    <b>{g[k]}</b>
                    {fromGh ? null : <button type="button" disabled={!canGit} onClick={() => bumpGit(m.slug, k, 1)} aria-label={`Increase ${label}`}>+</button>}
                  </span>
                  <em className={g[k] >= t ? "ok" : ""}>{g[k] >= t ? "✓" : (t - g[k]) + " to go"}</em>
                </div>
              ))}
              <div className="grow"><span>Total commits<small>target {GT.total}+</small></span><span className="ctr"><b>{tot}</b></span><em className={tot >= GT.total ? "ok" : ""}>{tot >= GT.total ? "✓" : (GT.total - tot) + " to go"}</em></div>
            </div>
            {fromGh ? <GithubLine compact /> : <>
              <LoginNote />
              {user && !canGit && authChecked ? <p className="note lock">Only {first(m)} can change these counters.</p> : null}
            </>}
          </div>
        </div>

        <div style={{ display: "grid", gap: 20, alignContent: "start" }}>
          <div className="box"><h3>{whose} study plan</h3>
            <p className="note" style={{ margin: "0 0 10px" }}>
              Watch here and your time is recorded automatically: only real playback in an open tab counts (no skipping, at most 2× speed). A video counts as <b>watched</b> once 90% of it has really been watched.
            </p>
            <ul className="slist">{vids.map(x => <StudyItem key={x.key} v={x} ownerName={first(m)} ownerSlug={m.slug} />)}</ul>
            <LoginNote style={{ marginTop: 6 }} />
          </div>
        </div>
      </div>
    </div></section>
  );
}
