import { Router } from "express";
import { z } from "zod";
import { HttpError, validate } from "../lib/http";
import { requireAuth } from "../middleware/auth";
import { Task } from "../models";

const r = Router();
const fields = "-_id key member order week text done updatedBy updatedAt";

r.get("/", async (req, res) => {
  const q = validate(z.object({ member: z.string().optional() }), req.query);
  res.json(await Task.find(q.member ? { member: q.member } : {}).select(fields).sort({ member: 1, order: 1 }).lean());
});

r.patch("/:key", requireAuth, async (req, res) => {
  const { done } = validate(z.object({ done: z.boolean() }).strict(), req.body);
  const t = await Task.findOneAndUpdate({ key: req.params.key }, { done, updatedBy: req.user!.member }, { new: true })
    .select(fields)
    .lean();
  if (!t) throw new HttpError(404, "No task " + req.params.key);
  res.json(t);
});

export default r;
