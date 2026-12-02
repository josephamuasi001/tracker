/**
 * npm run seed — safe to rerun.
 * Clears Members, Tasks, Videos, GitRecords, Requirements and Settings, then loads the
 * reference data with currentWeek = 6. User accounts are kept so teammates don't have to
 * register again; pass --reset-users (npm run seed -- --reset-users) to clear them too.
 */
import mongoose from "mongoose";
import { connectDb } from "../db";
import { GitRecord, Member, Requirement, Setting, Task, TeamEvent, User, Video } from "../models";
import { CURRENT_WEEK, EVENTS, GT, M, MILES, MODELS, PH, REQS } from "./data";

async function seed() {
  const resetUsers = process.argv.includes("--reset-users");
  await connectDb();
  console.log("Connected. Clearing collections...");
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
      feature: m.feature, models: m.models, branches: m.branches, tasks: m.tasks,
    }))
  );
  // Same ids as the reference: <member>-p<i> for checklist items, <member>-w<i> for videos.
  await Task.insertMany(
    M.flatMap(m => m.checks.map((c, i) => ({ key: `${m.id}-p${i}`, member: m.id, order: i, week: c[0], text: c[1], done: false })))
  );
  await Video.insertMany(
    M.flatMap(m =>
      m.study.map((x, i) => ({
        key: `${m.id}-w${i}`, member: m.id, order: i, title: x.t, meta: x.m, url: x.u,
        why: x.why ?? "", search: !!x.search, status: 0,
      }))
    )
  );
  await GitRecord.insertMany(M.map(m => ({ member: m.id, fe: 0, be: 0, pro: 0, prr: 0 })));
  await Requirement.insertMany(REQS.map((r, order) => ({ key: "req-" + r[0], order, text: r[1], done: false })));
  await Setting.insertMany([
    { key: "currentWeek", value: CURRENT_WEEK },
    { key: "phases", value: PH },
    { key: "milestones", value: MILES },
    { key: "modelsTable", value: MODELS },
    { key: "gitTargets", value: GT },
  ]);

  // Events members add are kept; only the seeded ones are replaced.
  await TeamEvent.deleteMany({ createdBy: "seed" });
  await TeamEvent.insertMany(EVENTS.map(e => ({ ...e, startsAt: new Date(e.startsAt), createdBy: "seed" })));

  const [members, tasks, videos, git, reqs, settings, users] = await Promise.all([
    Member.countDocuments(), Task.countDocuments(), Video.countDocuments(), GitRecord.countDocuments(),
    Requirement.countDocuments(), Setting.countDocuments(), User.countDocuments(),
  ]);
  console.log(
    `Seeded: ${members} members, ${tasks} tasks, ${videos} videos, ${git} git records, ${reqs} requirements, ` +
      `${settings} settings (currentWeek = ${CURRENT_WEEK}). User accounts: ${users}${resetUsers ? " (reset)" : " (kept)"}.`
  );
}

seed()
  .catch(err => {
    console.error("Seed failed:", err instanceof Error ? err.message : err);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
