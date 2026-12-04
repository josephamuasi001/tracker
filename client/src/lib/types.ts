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
  github?: string;
  /** Changes whenever the member uploads a new profile picture; null = no photo (show initials). */
  avatarVersion?: number | null;
}

/** be = backend repo, fe = frontend repo, both = both repos, "" = not code. */
export type Side = "be" | "fe" | "both" | "";
export interface TaskDoc { key: string; member: string; order: number; week: number; text: string; done: boolean; side?: Side; code?: string; kind?: TaskKind; source?: "github" | "manual"; evidence?: Evidence }
/** code: ticked by a merged PR with its code · auto: GitHub works it out · other: ticked by hand. */
export type TaskKind = "code" | "auto" | "other";
export interface Evidence { repo: string; number?: number; url: string; title: string; at?: string }
export type TaskMeta = Pick<TaskDoc, "code" | "kind" | "source" | "evidence" | "side">;
export interface GithubStatus { enabled: boolean; running: boolean; lastSync: string | null; lastError: string | null; lastTicked: number; repos: string[] }
export interface VideoDoc {
  key: string; member: string; order: number; title: string; meta: string; url: string;
  why: string; search: boolean; status: 0 | 1 | 2;
  /** In-hub watching: the video that plays, its length and how much has really been watched (seconds). */
  youtubeId: string | null; pickedTitle?: string; expectedSec?: number; durationSec: number; watchedSec: number; lastPosition: number; completedAt?: string;
}
export type VideoProgress = Pick<VideoDoc, "status" | "youtubeId" | "pickedTitle" | "durationSec" | "watchedSec" | "lastPosition" | "completedAt">;
export interface GitDoc { member: string; fe: number; be: number; pro: number; prr: number; source?: "github" | "manual"; syncedAt?: string }
export interface RequirementDoc { key: string; order: number; text: string; done: boolean }
export interface Settings {
  currentWeek: number;
  phases: string[];
  milestones: [string, string][];
  modelsTable: [string, string, string][];
  gitTargets: GitTargets;
  milestoneGuides?: MilestoneGuide[];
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

/** Step-by-step instructions for a task. Text in `backticks` is shown as code. */
export interface Guide { steps: string[]; doneWhen: string; tip?: string }
export interface MilestoneGuide extends Guide { goal: string }

export interface Message {
  id: string;
  kind: "announcement" | "chat";
  text: string;
  author: string; // member slug
  authorName: string;
  createdAt: string;
}
