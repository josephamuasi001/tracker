/**
 * Reads the Choply repos on GitHub and ticks tasks from real work, every few minutes:
 *  - a merged PR whose title or description has a task code ("Done: JA-7KQ") ticks that task,
 *    but only if the task belongs to the PR's author;
 *  - "Open PR #1/#2", "Review and merge a teammate's PR" and "Link your Git email" tick themselves;
 *  - each member's Git record (commits on main, PRs opened, teammates' PRs merged) is counted.
 * GitHub only ever ticks a task once (the PR is saved as evidence), so a member can still untick it.
 * Needs GITHUB_TOKEN (read access to the private repos). Without it, everything stays manual.
 */
import { GitRecord, Member, Task } from "../models";
import { AUTO_TASKS, GITHUB_REPOS, M } from "../seed/data";
import { findCodes } from "./codes";

const API = "https://api.github.com";
const EVERY_MS = 5 * 60_000;

interface Evidence { repo: string; number?: number; url: string; title: string; at?: Date }
interface Pull { number: number; title: string; body: string | null; html_url: string; user: { login: string } | null; created_at: string; merged_at: string | null }
interface Commit { sha: string; html_url: string; author: { login: string } | null; parents: unknown[]; commit: { message: string; author: { date: string } } }

export interface SyncReport {
  at: string;
  dryRun: boolean;
  repos: { repo: string; side: "fe" | "be"; commits: number; pulls: number }[];
  ticked: { key: string; code?: string; member: string; text: string; by: string; url: string }[];
  git: Record<string, { fe: number; be: number; pro: number; prr: number }>;
  unmatched: { code: string; pr: string; why: string }[];
}

export const status = {
  enabled: false,
  running: false,
  lastSync: null as string | null,
  lastError: null as string | null,
  lastTicked: 0,
  repos: GITHUB_REPOS,
};

const repos = () => (process.env.GITHUB_REPOS ? process.env.GITHUB_REPOS.split(",").map(s => s.trim()).filter(Boolean) : GITHUB_REPOS);
const sideOf = (repo: string): "fe" | "be" => (/front/i.test(repo) ? "fe" : "be");

async function gh<T>(path: string): Promise<{ data: T; next: string | null }> {
  const res = await fetch(path.startsWith("http") ? path : API + path, {
    headers: { Authorization: `Bearer ${process.env.GITHUB_TOKEN}`, Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28", "User-Agent": "choply-team-hub" },
  });
  if (!res.ok) {
    const msg = res.status === 401 ? "the GitHub token is wrong or expired"
      : res.status === 404 ? "a repo wasn't found, or the token can't read it"
      : res.status === 403 ? "GitHub refused (rate limit or the token lacks access)" : `GitHub answered ${res.status}`;
    throw new Error(`${msg} (${path.replace(API, "")})`);
  }
  const next = /<([^>]+)>;\s*rel="next"/.exec(res.headers.get("link") ?? "")?.[1] ?? null;
  return { data: (await res.json()) as T, next };
}
async function all<T>(path: string, max = 10): Promise<T[]> {
  const out: T[] = [];
  let url: string | null = path;
  for (let i = 0; url && i < max; i++) { const r: { data: T[]; next: string | null } = await gh<T[]>(url); out.push(...r.data); url = r.next; }
  return out;
}

/** Who merged each PR (only on the single-PR endpoint). Merged PRs never change, so this is kept. */
const mergedBy = new Map<string, string | null>();

export async function syncGithub({ dryRun = false } = {}): Promise<SyncReport> {
  if (!process.env.GITHUB_TOKEN) throw new Error("GITHUB_TOKEN is not set");
  const members = await Member.find().select("slug github").lean();
  // Usernames from the database, falling back to the seed data (so it works before a reseed).
  const known = new Map(M.map(m => [m.id, m.github]));
  const slugOf = new Map(members.map(m => [m.github ?? known.get(m.slug), m.slug] as const).filter(([g]) => g).map(([g, s]) => [g!.toLowerCase(), s]));
  const who = (login?: string | null) => (login ? slugOf.get(login.toLowerCase()) : undefined);

  const report: SyncReport = { at: new Date().toISOString(), dryRun, repos: [], ticked: [], git: {}, unmatched: [] };
  const counts: SyncReport["git"] = Object.fromEntries(members.map(m => [m.slug, { fe: 0, be: 0, pro: 0, prr: 0 }]));
  const firstCommit = new Map<string, Evidence>();
  const firstPr = new Map<string, Evidence>(); // `${slug}:${side}`
  const reviews = new Map<string, Evidence[]>(); // teammates' PRs this member merged
  const codeTicks: { code: string; slug: string; ev: Evidence }[] = [];

  for (const repo of repos()) {
    const side = sideOf(repo);
    const short = repo.split("/").pop()!;
    // Commits on the default branch (main). Merge commits aren't real work, so they don't count.
    const commits = await all<Commit>(`/repos/${repo}/commits?per_page=100`);
    for (const c of commits) {
      const s = who(c.author?.login);
      if (!s || c.parents.length > 1) continue;
      counts[s][side]++;
      const ev = { repo: short, url: c.html_url, title: c.commit.message.split("\n")[0], at: new Date(c.commit.author.date) };
      const prev = firstCommit.get(s);
      if (!prev || (prev.at && ev.at < prev.at)) firstCommit.set(s, ev);
    }
    const pulls = await all<Pull>(`/repos/${repo}/pulls?state=all&per_page=100`);
    for (const p of pulls.sort((a, b) => a.number - b.number)) {
      const author = who(p.user?.login);
      const ev: Evidence = { repo: short, number: p.number, url: p.html_url, title: p.title, at: new Date(p.merged_at ?? p.created_at) };
      if (author) {
        counts[author].pro++;
        if (!firstPr.has(`${author}:${side}`)) firstPr.set(`${author}:${side}`, ev);
      }
      if (!p.merged_at) continue;
      const k = `${repo}#${p.number}`;
      if (!mergedBy.has(k)) mergedBy.set(k, (await gh<{ merged_by: { login: string } | null }>(`/repos/${repo}/pulls/${p.number}`)).data.merged_by?.login ?? null);
      const merger = who(mergedBy.get(k));
      if (merger && merger !== author) { counts[merger].prr++; reviews.set(merger, [...(reviews.get(merger) ?? []), ev]); }
      for (const code of findCodes(`${p.title}\n${p.body ?? ""}`)) {
        if (!author) report.unmatched.push({ code, pr: p.html_url, why: `PR author ${p.user?.login} isn't linked to a member` });
        else codeTicks.push({ code, slug: author, ev });
      }
    }
    report.repos.push({ repo, side, commits: commits.length, pulls: pulls.length });
  }

  // Work out what to tick. GitHub ticks each task once: tasks that already have evidence are left alone.
  const open = await Task.find({ evidence: { $exists: false } }).select("key member text code done").lean();
  const plan: { key: string; slug: string; ev: Evidence }[] = [];
  const add = (t: (typeof open)[number] | undefined, slug: string, ev?: Evidence) => {
    if (t && ev && !plan.some(p => p.key === t.key)) plan.push({ key: t.key, slug, ev });
  };
  const byText = (slug: string, text: string) => open.find(t => t.member === slug && t.text === text);
  for (const { code, slug, ev } of codeTicks) {
    const t = open.find(x => x.code === code);
    if (t && t.member !== slug) { report.unmatched.push({ code, pr: ev.url, why: `${code} is ${t.member}'s task, not the PR author's` }); continue; }
    if (!t) { const any = await Task.exists({ code }); if (!any) report.unmatched.push({ code, pr: ev.url, why: "no task has this code" }); continue; }
    add(t, slug, ev);
  }
  for (const m of members) {
    add(byText(m.slug, AUTO_TASKS.link), m.slug, firstCommit.get(m.slug));
    add(byText(m.slug, AUTO_TASKS.prBackend), m.slug, firstPr.get(`${m.slug}:be`));
    add(byText(m.slug, AUTO_TASKS.prFrontend), m.slug, firstPr.get(`${m.slug}:fe`));
    add(byText(m.slug, AUTO_TASKS.review1), m.slug, reviews.get(m.slug)?.[0]);
    add(byText(m.slug, AUTO_TASKS.review2), m.slug, reviews.get(m.slug)?.[1]);
  }

  for (const p of plan) {
    const t = open.find(x => x.key === p.key)!;
    report.ticked.push({ key: p.key, code: t.code, member: p.slug, text: t.text, by: p.ev.title, url: p.ev.url });
    if (!dryRun) await Task.updateOne({ key: p.key, evidence: { $exists: false } }, { done: true, source: "github", updatedBy: p.slug, evidence: p.ev });
  }
  const cap = (n: number) => Math.min(99, n);
  for (const [slug, c] of Object.entries(counts)) {
    report.git[slug] = c;
    if (!dryRun) await GitRecord.updateOne({ member: slug }, { fe: cap(c.fe), be: cap(c.be), pro: cap(c.pro), prr: cap(c.prr), source: "github", syncedAt: new Date() }, { upsert: true });
  }
  return report;
}

/** Runs one sync unless one is running; records the outcome for /api/github/status. */
export async function runSync(): Promise<SyncReport | null> {
  if (!status.enabled || status.running) return null;
  status.running = true;
  try {
    const r = await syncGithub();
    status.lastSync = r.at; status.lastError = null; status.lastTicked = r.ticked.length;
    if (r.ticked.length) console.log(`GitHub sync ticked ${r.ticked.length} task(s): ${r.ticked.map(t => t.key).join(", ")}`);
    return r;
  } catch (e) {
    status.lastError = e instanceof Error ? e.message : String(e);
    console.error("GitHub sync failed:", status.lastError);
    return null;
  } finally {
    status.running = false;
  }
}

/** Start checking GitHub every 5 minutes (only when GITHUB_TOKEN is set). */
export function startGithubSync() {
  status.enabled = !!process.env.GITHUB_TOKEN;
  if (!status.enabled) { console.log("GitHub sync off: set GITHUB_TOKEN to tick tasks from GitHub."); return; }
  void runSync();
  setInterval(() => void runSync(), EVERY_MS).unref();
}

/** The free server sleeps; when someone opens the hub after a while, check GitHub straight away. */
export function syncIfStale() {
  if (status.enabled && !status.running && (!status.lastSync || Date.now() - Date.parse(status.lastSync) > EVERY_MS)) void runSync();
}
