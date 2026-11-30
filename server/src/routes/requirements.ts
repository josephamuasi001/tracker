import { Router } from "express";
import { z } from "zod";
import { HttpError, validate } from "../lib/http";
import { requireAuth } from "../middleware/auth";
import { Requirement } from "../models";

const r = Router();
const fields = "-_id key order text done updatedBy updatedAt";

r.get("/", async (_req, res) => {
  res.json(await Requirement.find().select(fields).sort({ order: 1 }).lean());
});

r.patch("/:key", requireAuth, async (req, res) => {
  const { done } = validate(z.object({ done: z.boolean() }).strict(), req.body);
  const doc = await Requirement.findOneAndUpdate(
    { key: req.params.key },
    { done, updatedBy: req.user!.member },
    { new: true }
  )
    .select(fields)
    .lean();
  if (!doc) throw new HttpError(404, "No requirement " + req.params.key);
  res.json(doc);
});

export default r;
