import { useState } from "react";
import { useHub } from "../lib/hub";
import { toast } from "../lib/motion";
import { ago } from "../lib/ago";

/** After a task's text: its code to put in a PR, and who ticked it (GitHub, with a link to the PR, or by hand). */
export function TaskBadges({ id }: { id: string }) {
  const { tmeta, done, github } = useHub();
  const m = tmeta[id];
  if (!m) return null;
  const isDone = !!done[id];
  const copy = async (e: React.MouseEvent) => {
    e.preventDefault(); e.stopPropagation(); // don't tick the box
    const text = `Done: ${m.code}`;
    try { await navigator.clipboard.writeText(text); toast(`Copied “${text}”. Paste it in your PR description.`); }
    catch { toast(`Put “${text}” in your PR description.`); }
  };
  return (
    <span className="tbadges">
      {m.side ? <span className={"tb side " + m.side} title={SIDE_TITLE[m.side]}>{SIDE_LABEL[m.side]}</span> : null}
      {isDone && m.source === "github" && m.evidence ? (
        <a className="tb gh" href={m.evidence.url} target="_blank" rel="noreferrer" onClick={e => e.stopPropagation()}
          title={`Ticked by GitHub: ${m.evidence.repo}${m.evidence.number ? " #" + m.evidence.number : ""} “${m.evidence.title}”`}>
          <GhIcon /> {m.evidence.number ? `PR #${m.evidence.number}` : "commit"}
        </a>
      ) : null}
      {isDone && m.source !== "github" && m.kind === "code" && github?.enabled ? <span className="tb self" title="Ticked by hand: no merged PR has this task's code yet">self-reported</span> : null}
      {!isDone && m.kind === "code" && m.code ? (
        <button type="button" className="tb code" onClick={copy} title={`Put “Done: ${m.code}” in the PR that finishes this task. When it's merged, GitHub ticks it. Click to copy.`}>{m.code}</button>
      ) : null}
      {!isDone && m.kind === "auto" ? <span className="tb auto" title="Ticks itself from GitHub: no code needed"><GhIcon /> auto</span> : null}
    </span>
  );
}

const SIDE_LABEL = { be: "Backend", fe: "Frontend", both: "Both repos" } as const;
const SIDE_TITLE = { be: "Done in the backend repo (Express, models, endpoints)", fe: "Done in the frontend repo (React pages and components)", both: "Done in both the backend and frontend repos" } as const;

/** A member's full-stack split: backend and frontend tasks, each with how many are done. */
export function StackSplit({ slug, compact }: { slug: string; compact?: boolean }) {
  const { items, tmeta, done } = useHub();
  const mine = items.filter(i => i.m.slug === slug);
  const part = (side: "be" | "fe") => {
    const list = mine.filter(i => tmeta[i.id]?.side === side);
    return { total: list.length, done: list.filter(i => done[i.id]).length };
  };
  const be = part("be"), fe = part("fe");
  if (!be.total && !fe.total) return null;
  const bar = (label: string, cls: string, p: { total: number; done: number }) => (
    <span className={"ss-row " + cls}>
      <span className="ss-label">{label}</span>
      <span className="ss-bar" aria-hidden="true"><span style={{ width: (p.total ? (100 * p.done) / p.total : 0) + "%" }} /></span>
      <span className="ss-num">{p.done}/{p.total}</span>
    </span>
  );
  return (
    <span className={"stacksplit" + (compact ? " compact" : "")} aria-label={`Backend ${be.done} of ${be.total} tasks done, frontend ${fe.done} of ${fe.total} done`}>
      {bar("Backend", "be", be)}{bar("Frontend", "fe", fe)}
    </span>
  );
}

/** "Connected to GitHub · checked 2 min ago · Check now", or how to connect it. */
export function GithubLine({ compact }: { compact?: boolean }) {
  const { github, user, checkGithub } = useHub();
  const [busy, setBusy] = useState(false);
  if (!github) return null;
  if (!github.enabled) return compact ? null : (
    <p className="ghline off"><GhIcon /> <span><b>GitHub isn't connected yet.</b> Tasks and counters are updated by hand until the server has a <code>GITHUB_TOKEN</code>.</span></p>
  );
  const run = async () => {
    setBusy(true);
    try { const n = await checkGithub(); toast(n ? `GitHub ticked ${n} task${n > 1 ? "s" : ""} 🎉` : "Checked GitHub: nothing new to tick."); }
    catch (e) { toast(e instanceof Error ? e.message : "Couldn't check GitHub."); }
    finally { setBusy(false); }
  };
  return (
    <p className={"ghline" + (github.lastError ? " err" : "")}>
      <GhIcon /> <span><b>Connected to GitHub.</b>{" "}
        {github.running || busy ? "Checking the repos…" : github.lastError ? `Last check failed: ${github.lastError}.` : github.lastSync ? `Checked ${ago(github.lastSync)}.` : "First check starting…"}
        {compact ? null : <> Merged PRs with <code>Done: &lt;task code&gt;</code> tick tasks, and the Git record is counted from the repos.</>}
      </span>
      {user ? <button type="button" className="linkbtn" disabled={busy || github.running} onClick={run}>Check now</button> : null}
    </p>
  );
}

export function GhIcon() {
  return (
    <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" fill="currentColor" style={{ verticalAlign: "-2px" }}>
      <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38v-1.33c-2.23.48-2.7-1.07-2.7-1.07-.36-.92-.89-1.17-.89-1.17-.73-.5.06-.49.06-.49.8.06 1.23.83 1.23.83.72 1.22 1.88.87 2.34.66.07-.52.28-.87.5-1.07-1.78-.2-3.65-.89-3.65-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82a7.6 7.6 0 0 1 4 0c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48v2.2c0 .21.15.46.55.38A8 8 0 0 0 16 8c0-4.42-3.58-8-8-8Z" />
    </svg>
  );
}
