import { Router } from "express";
import { z } from "zod";
import { HttpError, validate } from "../lib/http";
import { requireAuth } from "../middleware/auth";
import { GitRecord, Member } from "../models";

const r = Router();
const fields = "-_id member fe be pro prr source syncedAt updatedAt";
const n = z.number().int("must be a whole number").min(0, "must be 0–99").max(99, "must be 0–99");
const body = z
  .object({ fe: n.optional(), be: n.optional(), pro: n.optional(), prr: n.optional() })
  .strict()
  .refine(b => Object.keys(b).length > 0, "send at least one of fe, be, pro, prr");

r.get("/", async (_req, res) => {
  res.json(await GitRecord.find().select(fields).sort({ member: 1 }).lean());
});

r.patch("/:slug", requireAuth, async (req, res) => {
  const slug = String(req.params.slug);
  const update = validate(body, req.body);
  if (!(await Member.exists({ slug }))) throw new HttpError(404, "No member called " + slug);
  if (req.user!.member !== slug) throw new HttpError(403, "You can only change your own Git record.");
  if ((await GitRecord.findOne({ member: slug }).select("source").lean())?.source === "github")
    throw new HttpError(409, "These counters now come from GitHub automatically, so they can't be changed by hand.");
  const g = await GitRecord.findOneAndUpdate(
    { member: slug },
    { $set: update },
    { new: true, upsert: true, setDefaultsOnInsert: true }
  )
    .select(fields)
    .lean();
  res.json(g);
});

export default r;
