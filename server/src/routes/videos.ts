import { Router } from "express";
import { z } from "zod";
import { HttpError, validate } from "../lib/http";
import { requireAuth } from "../middleware/auth";
import { Video } from "../models";

const r = Router();
const fields = "-_id key member order title meta url why search status updatedBy updatedAt";

r.get("/", async (req, res) => {
  const q = validate(z.object({ member: z.string().optional() }), req.query);
  res.json(await Video.find(q.member ? { member: q.member } : {}).select(fields).sort({ member: 1, order: 1 }).lean());
});

r.patch("/:key", requireAuth, async (req, res) => {
  const { status } = validate(
    z.object({ status: z.union([z.literal(0), z.literal(1), z.literal(2)], "must be 0, 1 or 2") }).strict(),
    req.body
  );
  const v = await Video.findOneAndUpdate({ key: req.params.key }, { status, updatedBy: req.user!.member }, { new: true })
    .select(fields)
    .lean();
  if (!v) throw new HttpError(404, "No video " + req.params.key);
  res.json(v);
});

export default r;
