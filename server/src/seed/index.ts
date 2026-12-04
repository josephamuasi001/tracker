/**
 * npm run seed — safe to rerun.
 * Reloads members, tasks, videos, requirements and settings from data.ts.
 *
 * Progress is KEPT by default: ticks (matched by member + task text), video status (member +
 * title), Git counters, requirement ticks and the current week carry over. User accounts,
 * announcements, chat and member-added events are never touched.
 *
 *   npm run seed -- -- --reset-progress   start everyone's progress from zero (week = 6)
 *   npm run seed -- -- --reset-users      also delete all user accounts
 */
import mongoose from "mongoose";
import { connectDb } from "../db";
import { GitRecord, Member, Requirement, Setting, Task, TeamEvent, User, Video } from "../models";
import { AUTO_TASKS, CURRENT_WEEK, EVENTS, GT, M, MILES, MODELS, NON_CODE, PH, REQS } from "./data";
import { taskCode } from "../github/codes";
import { sideOf } from "./sides";
import { guideFor, MILESTONE_GUIDES } from "./guides";
import { lengthFromMeta, youtubeIdFrom } from "../lib/watch";

async function seed() {
  const resetUsers = process.argv.includes("--reset-users");
  const keep = !process.argv.includes("--reset-progress") && !resetUsers;
  // Team rule: everyone works full stack. Refuse a checklist that has no backend or no frontend tasks.
  for (const m of M) {
    const sides = new Set(m.checks.map(c => sideOf(c[1])));
    if (!sides.has("be") || !sides.has("fe")) throw new Error(`${m.name}'s checklist needs both backend and frontend tasks (every member works full stack).`);
  }
  await connectDb();

  // Snapshot progress before reloading the data.
  const prev = keep
    ? {
        tasks: await Task.find({ $or: [{ done: true }, { evidence: { $exists: true } }] }).select("member text done updatedBy source evidence -_id").lean(),
        // Real watch progress (manual "Watched" clicks from before tracking aren't kept: completion is earned now).
        videos: await Video.find({ $or: [{ watchedSec: { $gt: 0 } }, { search: true, youtubeId: { $ne: null } }] })
          .select("member title youtubeId pickedTitle durationSec segments watchedSec lastPosition status completedAt updatedBy -_id").lean(),
        reqs: await Requirement.find({ done: true }).select("key updatedBy -_id").lean(),
        git: await GitRecord.find().select("member fe be pro prr source syncedAt -_id").lean(),
        week: (await Setting.findOne({ key: "currentWeek" }).lean())?.value as number | undefined,
      }
    : null;
  console.log(keep ? "Connected. Keeping progress; reloading data..." : "Connected. Clearing collections and progress...");
  await Promise.all([
    Member.deleteMany({}),
    Task.deleteMany({}),
    Video.deleteMany({}),
    GitRecord.deleteMany({}),
    Requirement.deleteMany({}),
    Setting.deleteMany({}),
    ...(resetUsers ? [User.deleteMany({})] : []),
  ]);

  await Member.insertMany(
    M.map((m, order) => ({
      slug: m.id, order, name: m.name, initials: m.init, sid: m.sid, role: m.role, lead: !!m.lead,
      feature: m.feature, models: m.models, branches: m.branches, tasks: m.tasks, github: m.github,
    }))
  );
  // Same ids as the reference: <member>-p<i> for checklist items, <member>-w<i> for videos.
  const auto = new Set<string>(Object.values(AUTO_TASKS));
  await Task.insertMany(
    M.flatMap(m => {
      const used = new Set<string>();
      return m.checks.map((c, i) => {
        let salt = 0, code = taskCode(m.init, c[1]);
        while (used.has(code)) code = taskCode(m.init, c[1], ++salt); // never two tasks with one code
        used.add(code);
        const kind = auto.has(c[1]) ? "auto" : NON_CODE.test(c[1]) ? "other" : "code";
        return { key: `${m.id}-p${i}`, member: m.id, order: i, week: c[0], text: c[1], done: false, guide: guideFor(c[1]), code, kind };
      });
    })
  );
  await Video.insertMany(
    M.flatMap(m =>
      m.study.map((x, i) => ({
        key: `${m.id}-w${i}`, member: m.id, order: i, title: x.t, meta: x.m, url: x.u,
        why: x.why ?? "", search: !!x.search, status: 0,
        // Course videos play in the hub straight away; topic searches wait for the owner to pick a video.
        youtubeId: x.search ? null : youtubeIdFrom(x.u), expectedSec: x.search ? undefined : lengthFromMeta(x.m),
      }))
    )
  );
  await GitRecord.insertMany(M.map(m => ({ member: m.id, fe: 0, be: 0, pro: 0, prr: 0 })));
  await Requirement.insertMany(REQS.map((r, order) => ({ key: "req-" + r[0], order, text: r[1], done: false })));
  const week = prev && typeof prev.week === "number" ? prev.week : CURRENT_WEEK;
  await Setting.insertMany([
    { key: "currentWeek", value: week },
    { key: "phases", value: PH },
    { key: "milestones", value: MILES },
    { key: "modelsTable", value: MODELS },
    { key: "gitTargets", value: GT },
    { key: "milestoneGuides", value: MILESTONE_GUIDES },
  ]);

  // Events members add are kept; only the seeded ones are replaced.
  await TeamEvent.deleteMany({ createdBy: "seed" });
  await TeamEvent.insertMany(EVENTS.map(e => ({ ...e, startsAt: new Date(e.startsAt), createdBy: "seed" })));

  // Put progress back.
  let restored = "";
  if (prev) {
    let t = 0, v = 0, r = 0;
    for (const x of prev.tasks) t += (await Task.updateOne({ member: x.member, text: x.text }, { done: x.done, updatedBy: x.updatedBy, source: x.source, evidence: x.evidence })).modifiedCount;
    for (const x of prev.videos) {
      const { member, title, ...progress } = x;
      const target = await Video.findOne({ member, title });
      // Keep a picked video only on topic searches; course videos keep their fixed video.
      if (target && (target.search || !progress.youtubeId || progress.youtubeId === target.youtubeId)) {
        if (!target.search) { delete (progress as Record<string, unknown>).youtubeId; delete (progress as Record<string, unknown>).pickedTitle; }
        v += (await Video.updateOne({ _id: target._id }, progress)).modifiedCount;
      }
    }
    for (const x of prev.reqs) r += (await Requirement.updateOne({ key: x.key }, { done: true, updatedBy: x.updatedBy })).modifiedCount;
    for (const x of prev.git) await GitRecord.updateOne({ member: x.member }, { fe: x.fe, be: x.be, pro: x.pro, prr: x.prr, source: x.source, syncedAt: x.syncedAt });
    const lost = prev.tasks.length - t;
    restored = ` Kept progress: ${t} tasks (ticks and GitHub links), ${v} videos, ${r} requirements, ${prev.git.length} Git records` +
      (lost ? ` (${lost} task(s) no longer exist in the new checklist)` : "") + ".";
  }

  const [members, tasks, videos, git, reqs, settings, users] = await Promise.all([
    Member.countDocuments(), Task.countDocuments(), Video.countDocuments(), GitRecord.countDocuments(),
    Requirement.countDocuments(), Setting.countDocuments(), User.countDocuments(),
  ]);
  console.log(
    `Seeded: ${members} members, ${tasks} tasks, ${videos} videos, ${git} git records, ${reqs} requirements, ` +
      `${settings} settings (currentWeek = ${week}). User accounts: ${users}${resetUsers ? " (reset)" : " (kept)"}.${restored}`
  );
}

seed()
  .catch(err => {
    console.error("Seed failed:", err instanceof Error ? err.message : err);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
