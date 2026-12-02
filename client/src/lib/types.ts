export interface Member {
  slug: string;
  order: number;
  name: string;
  initials: string;
  sid: string;
  role: string;
  lead: boolean;
  feature: string;
  models: string[];
  branches: string[];
  tasks: string[];
  claimed: boolean;
}

export interface TaskDoc { key: string; member: string; order: number; week: number; text: string; done: boolean }
export interface VideoDoc {
  key: string; member: string; order: number; title: string; meta: string; url: string;
  why: string; search: boolean; status: 0 | 1 | 2;
}
export interface GitDoc { member: string; fe: number; be: number; pro: number; prr: number }
export interface RequirementDoc { key: string; order: number; text: string; done: boolean }
export interface Settings {
  currentWeek: number;
  phases: string[];
  milestones: [string, string][];
  modelsTable: [string, string, string][];
  gitTargets: GitTargets;
}
export interface GitTargets { fe: number; be: number; total: number; pro: number; prr: number }
export type GitCounts = { fe: number; be: number; pro: number; prr: number };
export type GitKey = keyof GitCounts;

export interface User { id: string; name: string; email: string; member: string }

/** A checklist item, shaped like the reference's `items` entries. */
export interface Item { id: string; w: number; t: string; m: Member }
export interface ReqItem { id: string; t: string }

export interface TeamEvent {
  id: string;
  title: string;
  details: string;
  startsAt: string; // ISO date-time
  durationMinutes: number;
  kind: "meeting" | "deadline" | "other";
  online: boolean;
  room: string;
  createdBy: string;
}
export type NewEvent = Pick<TeamEvent, "title" | "details" | "startsAt" | "durationMinutes" | "kind" | "online" | "room">;
