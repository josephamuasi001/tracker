import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, useState, type ReactNode } from "react";
import { api, ApiError, getToken, setToken } from "./api";
import { celebrate } from "./motion";
import type {
  GitCounts, GitDoc, GitKey, GitTargets, GithubStatus, Guide, TaskMeta, Item, Member, Message, MilestoneGuide, NewEvent, ReqItem, RequirementDoc, Settings, TaskDoc, TeamEvent, User, VideoDoc, VideoProgress,
} from "./types";

const POLL_MS = 10_000;
const LIVE = "Live: everyone in the group sees the same progress.";

interface Data {
  done: Record<string, boolean>; // task and requirement ticks, keyed by the reference ids
  vs: Record<string, number>; // video status, keyed by video id
  vp: Record<string, VideoProgress>; // real watch progress, keyed by video id
  git: Record<string, GitCounts>; // keyed by member slug
  cw: number; // current course week, 0 = not set
  tmeta: Record<string, TaskMeta>; // GitHub code, kind, who ticked it and the PR that did, keyed by task id
  gitSrc: Record<string, { source?: "github" | "manual"; syncedAt?: string }>; // keyed by member slug
}

export interface Hub extends Data {
  ready: boolean;
  members: Member[];
  items: Item[];
  videos: Record<string, VideoDoc[]>;
  reqItems: ReqItem[];
  phases: string[];
  miles: [string, string][];
  modelsTable: [string, string, string][];
  GT: GitTargets;
  sync: { live: boolean; text: string };
  user: User | null;
  authChecked: boolean;
  setDone: (id: string, value: boolean) => void;
  /** Send real playback from the in-hub player (owner only); returns the saved progress. */
  saveVideoProgress: (id: string, body: { segments: [number, number][]; position: number; duration: number }, keepalive?: boolean) => Promise<VideoProgress>;
  /** Pick the YouTube video to watch for a topic search (owner only). */
  pickVideo: (id: string, url: string) => Promise<void>;
  bumpGit: (slug: string, k: GitKey, d: number) => void;
  setWeek: (n: number) => void;
  login: (email: string, password: string) => Promise<void>;
  register: (body: { name: string; email: string; password: string; member: string; studentId: string }) => Promise<void>;
  logout: () => void;
  reloadMembers: () => Promise<void>;
  /** Upload your own profile picture (already resized) / go back to initials. */
  uploadAvatar: (img: Blob) => Promise<void>;
  removeAvatar: () => Promise<void>;
  /** Upcoming events (not finished yet), soonest first. */
  events: TeamEvent[];
  createEvent: (e: NewEvent) => Promise<void>;
  deleteEvent: (id: string) => Promise<void>;
  /** Step-by-step guide for each task (by task id) and each milestone (by index). */
  guides: Record<string, Guide>;
  milestoneGuides: MilestoneGuide[];
  /** Latest announcements (oldest first) — public. */
  announcements: Message[];
  /** Latest team chat messages (oldest first) — logged-in members only. */
  chat: Message[];
  postMessage: (kind: Message["kind"], text: string) => Promise<void>;
  deleteMessage: (id: string) => Promise<void>;
  refreshMessages: () => Promise<void>;
  /** Is the hub connected to the Choply repos on GitHub? */
  github: GithubStatus | null;
  /** Ask the server to check GitHub now; resolves with how many tasks it ticked. */
  checkGithub: () => Promise<number>;
}

const Ctx = createContext<Hub | null>(null);
export const useHub = () => {
  const h = useContext(Ctx);
  if (!h) throw new Error("useHub must be used inside <HubProvider>");
  return h;
};

interface Structure {
  members: Member[];
  items: Item[];
  videos: Record<string, VideoDoc[]>;
  reqItems: ReqItem[];
  reqKeys: Set<string>;
  settings: Settings;
}

type Sender = () => Promise<unknown>;

export function HubProvider({ children }: { children: ReactNode }) {
  const [, rerender] = useReducer((x: number) => x + 1, 0);
  const [structure, setStructure] = useState<Structure | null>(null);
  const [sync, setSyncState] = useState({ live: false, text: "Connecting to team progress…" });
  const [user, setUser] = useState<User | null>(null);
  const [authChecked, setAuthChecked] = useState(false);

  // Mutable source of truth (like the reference's globals); rerender() after changing it.
  const data = useRef<Data>({ done: {}, vs: {}, vp: {}, git: {}, cw: 0, tmeta: {}, gitSrc: {} });
  const structRef = useRef<Structure | null>(null);
  const errorUntil = useRef(0);

  const setSync = useCallback((live: boolean, text: string, sticky = false) => {
    if (!sticky && Date.now() < errorUntil.current) return; // let an error message stay readable
    if (sticky) errorUntil.current = Date.now() + 8000;
    setSyncState(s => (s.live === live && s.text === text ? s : { live, text }));
  }, []);

  /* ---------- writes: optimistic, coalesced per key (as in the reference) ---------- */
  const want = useRef(new Map<string, Sender>());
  const inflight = useRef(new Set<string>());
  const settledAt = useRef(new Map<string, number>());

  const logoutLocal = useCallback(() => { setToken(null); setUser(null); setChat([]); }, []);

  const write = useCallback(async (key: string) => {
    if (inflight.current.has(key)) return;
    inflight.current.add(key);
    try {
      while (want.current.has(key)) {
        const send = want.current.get(key)!;
        want.current.delete(key);
        await send();
      }
    } catch (e) {
      want.current.delete(key);
      if (e instanceof ApiError && e.status === 401) {
        logoutLocal();
        setSync(false, "Your session has expired. Log in again to update.", true);
      } else if (e instanceof ApiError && e.status === 403) {
        setSync(false, e.message, true);
      } else {
        setSync(false, "Couldn't save that change. Check your connection and try again.", true);
      }
      settledAt.current.set(key, 0); // let the next poll restore the server value
      inflight.current.delete(key);
      return;
    }
    settledAt.current.set(key, Date.now());
    inflight.current.delete(key);
  }, [logoutLocal, setSync]);

  const push = useCallback((key: string, send: Sender) => {
    want.current.set(key, send);
    void write(key);
  }, [write]);

  /** True if our local value for `key` is newer than what a poll started at `start` can know about. */
  const isLocal = (key: string, start: number) =>
    want.current.has(key) || inflight.current.has(key) || (settledAt.current.get(key) ?? 0) > start;

  /* ---------- reads ---------- */
  const applyValues = useCallback((tasks: TaskDoc[], vids: VideoDoc[], git: GitDoc[], reqs: RequirementDoc[], cw: number, start: number) => {
    const d = data.current;
    const done: Record<string, boolean> = {};
    for (const t of [...tasks, ...reqs]) {
      const k = (structRef.current?.reqKeys.has(t.key) ? "req:" : "task:") + t.key;
      done[t.key] = isLocal(k, start) ? !!d.done[t.key] : t.done;
    }
    const vs: Record<string, number> = {};
    const vp: Record<string, VideoProgress> = {};
    for (const v of vids) {
      const local = isLocal("video:" + v.key, start) && d.vp[v.key];
      vp[v.key] = local ? d.vp[v.key] : { status: v.status, youtubeId: v.youtubeId, pickedTitle: v.pickedTitle, durationSec: v.durationSec, watchedSec: v.watchedSec, lastPosition: v.lastPosition, completedAt: v.completedAt };
      vs[v.key] = vp[v.key].status;
    }
    const g: Record<string, GitCounts> = {};
    for (const r of git) g[r.member] = isLocal("git:" + r.member, start) && d.git[r.member] ? d.git[r.member] : { fe: r.fe, be: r.be, pro: r.pro, prr: r.prr };
    const tmeta: Record<string, TaskMeta> = {};
    for (const t of tasks) tmeta[t.key] = { code: t.code, kind: t.kind, source: t.source, evidence: t.evidence, side: t.side };
    const gitSrc: Data["gitSrc"] = {};
    for (const r of git) gitSrc[r.member] = { source: r.source, syncedAt: r.syncedAt };
    data.current = { done, vs, vp, git: g, cw: isLocal("week", start) ? d.cw : cw, tmeta, gitSrc };
    rerender();
  }, []);

  const [events, setEvents] = useState<TeamEvent[]>([]);
  const [guides, setGuides] = useState<Record<string, Guide>>({});
  const [announcements, setAnnouncements] = useState<Message[]>([]);
  const [chat, setChat] = useState<Message[]>([]);
  const [github, setGithub] = useState<GithubStatus | null>(null);
  const loadGithub = useCallback(async () => {
    try { const s = await api<GithubStatus>("/github/status"); setGithub(prev => (JSON.stringify(prev) === JSON.stringify(s) ? prev : s)); } catch { /* optional */ }
  }, []);
  const same = <T,>(a: T, b: T) => JSON.stringify(a) === JSON.stringify(b);
  const refreshMessages = useCallback(async () => {
    try {
      const a = await api<Message[]>("/messages?kind=announcement&limit=30");
      setAnnouncements(prev => (same(prev, a) ? prev : a));
      if (getToken()) {
        const c = await api<Message[]>("/messages?kind=chat&limit=100");
        setChat(prev => (same(prev, c) ? prev : c));
      } else setChat(prev => (prev.length ? [] : prev));
    } catch { /* the status line already reports connection problems */ }
  }, []);
  const postMessage = useCallback(async (kind: Message["kind"], text: string) => {
    await api("/messages", { method: "POST", body: { kind, text } });
    await refreshMessages();
  }, [refreshMessages]);
  const deleteMessage = useCallback(async (id: string) => {
    await api(`/messages/${encodeURIComponent(id)}`, { method: "DELETE" });
    await refreshMessages();
  }, [refreshMessages]);
  const loadEvents = useCallback(async () => {
    try {
      const list = await api<TeamEvent[]>("/events?upcoming=true");
      setEvents(prev => (JSON.stringify(prev) === JSON.stringify(list) ? prev : list));
    } catch { /* the status line already reports connection problems */ }
  }, []);
  const createEvent = useCallback(async (e: NewEvent) => {
    await api("/events", { method: "POST", body: e });
    await loadEvents();
  }, [loadEvents]);
  const deleteEvent = useCallback(async (id: string) => {
    await api(`/events/${encodeURIComponent(id)}`, { method: "DELETE" });
    await loadEvents();
  }, [loadEvents]);

  const loadAll = useCallback(async () => {
    const start = Date.now();
    const [members, tasks, vids, git, reqs, settings] = await Promise.all([
      api<Member[]>("/members"), api<TaskDoc[]>("/tasks"), api<VideoDoc[]>("/videos"),
      api<GitDoc[]>("/git"), api<RequirementDoc[]>("/requirements"), api<Settings>("/settings"),
    ]);
    const bySlug = new Map(members.map(m => [m.slug, m]));
    const items: Item[] = [];
    for (const m of members) {
      tasks.filter(t => t.member === m.slug).sort((a, b) => a.order - b.order)
        .forEach(t => items.push({ id: t.key, w: t.week, t: t.text, m: bySlug.get(t.member)! }));
    }
    const videos: Record<string, VideoDoc[]> = {};
    for (const m of members) videos[m.slug] = vids.filter(v => v.member === m.slug).sort((a, b) => a.order - b.order);
    const s: Structure = {
      members, items, videos, settings,
      reqItems: reqs.map(r => ({ id: r.key, t: r.text })),
      reqKeys: new Set(reqs.map(r => r.key)),
    };
    structRef.current = s;
    setStructure(s);
    applyValues(tasks, vids, git, reqs, settings.currentWeek, start);
    void loadEvents();
    void refreshMessages();
    void loadGithub();
    api<Record<string, Guide>>("/guides").then(setGuides).catch(() => {});
  }, [applyValues]);

  const poll = useCallback(async () => {
    const start = Date.now();
    const [tasks, vids, git, reqs, week] = await Promise.all([
      api<TaskDoc[]>("/tasks"), api<VideoDoc[]>("/videos"), api<GitDoc[]>("/git"),
      api<RequirementDoc[]>("/requirements"), api<{ value: number }>("/settings/currentWeek"),
    ]);
    applyValues(tasks, vids, git, reqs, week.value, start);
    void loadEvents();
    void reloadMembers().catch(() => {}); // new photos and registrations
    void loadGithub();
    void refreshMessages();
  }, [applyValues]);

  useEffect(() => {
    let stopped = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const slow = setTimeout(() => {
      if (!structRef.current) setSync(false, "Can't reach team progress yet. What you see may be out of date.");
    }, 10_000);
    const tick = async () => {
      if (stopped) return;
      clearTimeout(timer);
      if (!document.hidden || !structRef.current) {
        try {
          if (structRef.current) await poll(); else await loadAll();
          setSync(true, LIVE);
        } catch {
          setSync(false, structRef.current
            ? "Can't reach team progress right now. What you see may be out of date."
            : "Can't reach team progress yet. Trying again…");
        }
      }
      if (!stopped) timer = setTimeout(tick, POLL_MS);
    };
    const onVisible = () => { if (!document.hidden) void tick(); };
    document.addEventListener("visibilitychange", onVisible);
    void tick();
    return () => { stopped = true; clearTimeout(timer); clearTimeout(slow); document.removeEventListener("visibilitychange", onVisible); };
  }, [loadAll, poll, setSync]);

  /* ---------- auth ---------- */
  useEffect(() => {
    if (!getToken()) { setAuthChecked(true); return; }
    api<{ user: User }>("/auth/me")
      .then(r => setUser(r.user))
      .catch(e => { if (e instanceof ApiError && e.status === 401) setToken(null); })
      .finally(() => setAuthChecked(true));
  }, []);

  const reloadMembers = useCallback(async () => {
    const members = await api<Member[]>("/members");
    const s = structRef.current;
    if (!s) return;
    // Keep the Member objects (tasks point at them); just refresh "claimed" and the photo version.
    let changed = false;
    for (const m of s.members) {
      const fresh = members.find(x => x.slug === m.slug);
      const claimed = !!fresh?.claimed, avatarVersion = fresh?.avatarVersion ?? null;
      if (m.claimed !== claimed || (m.avatarVersion ?? null) !== avatarVersion) { m.claimed = claimed; m.avatarVersion = avatarVersion; changed = true; }
    }
    if (changed) setStructure({ ...s, members: [...s.members] });
  }, []);

  const uploadAvatar = useCallback(async (img: Blob) => {
    const me = userRef.current?.member;
    if (!me) throw new Error("Log in to change your photo.");
    let res: Response;
    try {
      res = await fetch(`/api/members/${encodeURIComponent(me)}/avatar`, { method: "PUT", headers: { "Content-Type": img.type, Authorization: "Bearer " + (getToken() ?? "") }, body: img });
    } catch { throw new Error("Can't reach the server. Check your connection."); }
    if (!res.ok) throw new Error((await res.json().catch(() => null))?.error ?? `Upload failed (${res.status})`);
    await reloadMembers();
  }, [reloadMembers]);
  const removeAvatar = useCallback(async () => {
    const me = userRef.current?.member;
    if (!me) return;
    await api(`/members/${encodeURIComponent(me)}/avatar`, { method: "DELETE" });
    await reloadMembers();
  }, [reloadMembers]);

  const login = useCallback(async (email: string, password: string) => {
    const r = await api<{ token: string; user: User }>("/auth/login", { method: "POST", body: { email, password } });
    setToken(r.token); setUser(r.user); errorUntil.current = 0; void refreshMessages();
  }, [refreshMessages]);
  const register = useCallback(async (body: { name: string; email: string; password: string; member: string; studentId: string }) => {
    const r = await api<{ token: string; user: User }>("/auth/register", { method: "POST", body });
    setToken(r.token); setUser(r.user); errorUntil.current = 0; void refreshMessages();
    void reloadMembers().catch(() => {});
  }, [reloadMembers, refreshMessages]);

  /* ---------- actions (update the UI immediately, then save) ---------- */
  const userRef = useRef(user);
  userRef.current = user;

  const setDone = useCallback((id: string, value: boolean) => {
    if (!userRef.current) return;
    const isReq = !!structRef.current?.reqKeys.has(id);
    // Checklists are personal: only the owner can tick their own tasks (the server checks this too).
    if (!isReq && structRef.current?.items.find(i => i.id === id)?.m.slug !== userRef.current.member) return;
    data.current = { ...data.current, done: { ...data.current.done, [id]: value } };
    rerender();
    // Finishing all your tasks in a phase (or the whole checklist) gets a little celebration.
    if (value && !isReq && structRef.current) {
      const items = structRef.current.items, me = userRef.current.member, d = data.current.done;
      const item = items.find(i => i.id === id)!;
      const mine = items.filter(i => i.m.slug === me);
      const phase = mine.filter(i => i.w === item.w);
      const phases = structRef.current.settings.phases;
      if (mine.every(i => d[i.id])) celebrate("🎉 Your whole checklist is done!");
      else if (phase.every(i => d[i.id])) celebrate(`🎉 All your M${item.w}${phases[item.w - 1] ? " · " + phases[item.w - 1] : ""} tasks are done!`);
    }
    push((isReq ? "req:" : "task:") + id, () =>
      api(`/${isReq ? "requirements" : "tasks"}/${encodeURIComponent(id)}`, { method: "PATCH", body: { done: value } }));
  }, [push]);

  const storeVideo = useCallback((id: string, doc: VideoDoc) => {
    if (doc.status === 2 && data.current.vp[id]?.status !== 2) celebrate("🎓 Video watched! Nice work.");
    const p: VideoProgress = { status: doc.status, youtubeId: doc.youtubeId, pickedTitle: doc.pickedTitle, durationSec: doc.durationSec, watchedSec: doc.watchedSec, lastPosition: doc.lastPosition, completedAt: doc.completedAt };
    data.current = { ...data.current, vp: { ...data.current.vp, [id]: p }, vs: { ...data.current.vs, [id]: p.status } };
    settledAt.current.set("video:" + id, Date.now()); // a poll that started earlier mustn't undo this
    rerender();
    return p;
  }, []);
  const saveVideoProgress = useCallback(async (id: string, body: { segments: [number, number][]; position: number; duration: number }, keepalive = false) => {
    const doc = await api<VideoDoc>(`/videos/${encodeURIComponent(id)}/progress`, { method: "POST", body, keepalive });
    return storeVideo(id, doc);
  }, [storeVideo]);
  const pickVideo = useCallback(async (id: string, url: string) => {
    const doc = await api<VideoDoc>(`/videos/${encodeURIComponent(id)}/source`, { method: "PUT", body: { url } });
    storeVideo(id, doc);
  }, [storeVideo]);

  const bumpGit = useCallback((slug: string, k: GitKey, d: number) => {
    if (userRef.current?.member !== slug) return;
    const cur = Object.assign({ fe: 0, be: 0, pro: 0, prr: 0 }, data.current.git[slug] || {});
    cur[k] = Math.max(0, Math.min(99, cur[k] + d));
    data.current = { ...data.current, git: { ...data.current.git, [slug]: cur } };
    rerender();
    const body = { fe: cur.fe, be: cur.be, pro: cur.pro, prr: cur.prr };
    push("git:" + slug, () => api(`/git/${encodeURIComponent(slug)}`, { method: "PATCH", body }));
  }, [push]);

  const setWeek = useCallback((n: number) => {
    if (!userRef.current) return;
    data.current = { ...data.current, cw: n };
    rerender();
    push("week", () => api("/settings/currentWeek", { method: "PUT", body: { value: n } }));
  }, [push]);

  const checkGithub = useCallback(async () => {
    const r = await api<{ status: GithubStatus; ticked: unknown[] }>("/github/sync", { method: "POST" });
    setGithub(r.status);
    await poll();
    return r.ticked.length;
  }, [poll]);

  const d = data.current;
  const value = useMemo<Hub>(() => ({
    ready: !!structure,
    members: structure?.members ?? [],
    items: structure?.items ?? [],
    videos: structure?.videos ?? {},
    reqItems: structure?.reqItems ?? [],
    phases: structure?.settings.phases ?? [],
    miles: structure?.settings.milestones ?? [],
    modelsTable: structure?.settings.modelsTable ?? [],
    GT: structure?.settings.gitTargets ?? { fe: 3, be: 3, total: 8, pro: 2, prr: 1 },
    done: d.done, vs: d.vs, vp: d.vp, git: d.git, cw: d.cw,
    sync, user, authChecked,
    setDone, saveVideoProgress, pickVideo, bumpGit, setWeek, login, register, logout: logoutLocal, reloadMembers,
    events, createEvent, deleteEvent, uploadAvatar, removeAvatar,
    guides, milestoneGuides: structure?.settings.milestoneGuides ?? [],
    announcements, chat, postMessage, deleteMessage, refreshMessages,
    tmeta: d.tmeta, gitSrc: d.gitSrc, github, checkGithub,
  }), [github, checkGithub, uploadAvatar, removeAvatar, guides, announcements, chat, postMessage, deleteMessage, refreshMessages, structure, d, sync, user, authChecked, setDone, saveVideoProgress, pickVideo, bumpGit, setWeek, login, register, logoutLocal, reloadMembers, events, createEvent, deleteEvent]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
