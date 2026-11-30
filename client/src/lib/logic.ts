/*
 * Display logic ported from choply-hub-reference.html.
 * Function bodies are kept as in the reference; shared state is passed in as arguments
 * instead of being read from globals.
 */
import type { GitCounts, GitTargets, Item, Member } from "./types";

/* plan weeks: phases 1–5 spread from the current week to Week 10, phase 6 = Weeks 11–12 */
export function targets(cw: number): string[] {
  const c = cw || 5, end = 10;
  if (c >= 11) return ["—","—","—","—","—","Weeks 11–12"];
  const span = Math.max(0, end - c);
  return [1,2,3,4,5].map(k => "Week " + Math.min(end, c + Math.round((k - 1) * span / 4))).concat(["Weeks 11–12"]);
}

export const VLAB = ["Not started","Watching","Watched ✓"];

export const pctOf = (list: { id: string }[], done: Record<string, boolean>) =>
  list.length ? Math.round(100 * list.filter(i => done[i.id]).length / list.length) : 0;

export const G = (git: Record<string, GitCounts>, id: string): GitCounts =>
  Object.assign({fe:0,be:0,pro:0,prr:0}, git[id] || {});

export const gitOk = (git: Record<string, GitCounts>, id: string, GT: GitTargets) => {
  const g = G(git, id);
  return g.fe >= GT.fe && g.be >= GT.be && g.fe + g.be >= GT.total && g.pro >= GT.pro && g.prr >= GT.prr;
};

/** Share of Git targets met (0–100), as on the member page's third meter. */
export function gitPct(g: GitCounts, GT: GitTargets) {
  const tot = g.fe + g.be;
  const parts = [Math.min(g.fe,GT.fe)/GT.fe, Math.min(g.be,GT.be)/GT.be, Math.min(tot,GT.total)/GT.total, Math.min(g.pro,GT.pro)/GT.pro, Math.min(g.prr,GT.prr)/GT.prr];
  return Math.round(100 * parts.reduce((a,b) => a + b, 0) / parts.length);
}

export const first = (m: Pick<Member, "name">) => m.name.split(" ")[0];

/** Roadmap rows that are grouped into one line with a circle per member. */
export const GROUPED = /reflection|Prepare your part|Present your contribution|Link your Git email|Review and merge a teammate|Open PR #/;

export type RoadRow = { group: string; items: Item[] } | { item: Item };
export function groupWeek(list: Item[]): RoadRow[] {
  const uniq: RoadRow[] = []; const seen: Record<string, Item[]> = {};
  list.forEach(i => {
    const k = i.t;
    if (GROUPED.test(k)) { if (!seen[k]) { seen[k] = []; uniq.push({ group: k, items: seen[k] }); } seen[k].push(i); }
    else uniq.push({ item: i });
  });
  return uniq;
}
