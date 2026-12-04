import { Router } from "express";
import { z } from "zod";
import { HttpError, validate } from "../lib/http";
import { requireAuth } from "../middleware/auth";
import { Member, Task } from "../models";

const r = Router();
const fields = "-_id key member order week text done updatedBy updatedAt code kind source evidence";

r.get("/", async (req, res) => {
  const q = validate(z.object({ member: z.string().optional() }), req.query);
  res.json(await Task.find(q.member ? { member: q.member } : {}).select(fields).sort({ member: 1, order: 1 }).lean());
});

r.patch("/:key", requireAuth, async (req, res) => {
  const { done } = validate(z.object({ done: z.boolean() }).strict(), req.body);
  const key = String(req.params.key);
  const task = await Task.findOne({ key }).select("member").lean();
  if (!task) throw new HttpError(404, "No task " + key);
  // Everyone can see every checklist, but only its owner can tick it.
  if (task.member !== req.user!.member) {
    const owner = await Member.findOne({ slug: task.member }).select("name").lean();
    { const who = owner?.name.split(" ")[0]; throw new HttpError(403, who ? `This is ${who}'s checklist. Only ${who} can tick it.` : "Only the owner can tick this checklist."); }
  }
  const t = await Task.findOneAndUpdate({ key }, { done, updatedBy: req.user!.member, source: "manual" }, { new: true }).select(fields).lean();
  res.json(t);
});

export default r;
