import { Router } from "express";
import { z } from "zod";
import { validate } from "../lib/http";
import { requireAuth } from "../middleware/auth";
import { Setting } from "../models";

const r = Router();
const week = (v: unknown) => (typeof v === "number" && v >= 1 && v <= 12 ? Math.floor(v) : 0);

/** All settings as one object: { currentWeek, phases, milestones, modelsTable, gitTargets } */
r.get("/", async (_req, res) => {
  const all = await Setting.find().lean();
  const out: Record<string, unknown> = Object.fromEntries(all.map(s => [s.key, s.value]));
  out.currentWeek = week(out.currentWeek);
  res.json(out);
});

r.get("/currentWeek", async (_req, res) => {
  const s = await Setting.findOne({ key: "currentWeek" }).lean();
  res.json({ key: "currentWeek", value: week(s?.value) });
});

r.put("/currentWeek", requireAuth, async (req, res) => {
  const { value } = validate(
    z.object({ value: z.number().int("must be a whole number").min(0, "must be 0–12").max(12, "must be 0–12") }).strict(),
    req.body
  );
  await Setting.findOneAndUpdate({ key: "currentWeek" }, { value }, { upsert: true });
  res.json({ key: "currentWeek", value });
});

export default r;
