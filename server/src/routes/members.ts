import { Router } from "express";
import { HttpError } from "../lib/http";
import { Member, User } from "../models";

const r = Router();
const fields = "-_id slug order name initials sid role lead feature models branches tasks";

r.get("/", async (_req, res) => {
  const [members, users] = await Promise.all([
    Member.find().select(fields).sort({ order: 1 }).lean(),
    User.find().select("member").lean(),
  ]);
  const claimed = new Set(users.map(u => u.member));
  res.json(members.map(m => ({ ...m, claimed: claimed.has(m.slug) })));
});

r.get("/:slug", async (req, res) => {
  const m = await Member.findOne({ slug: req.params.slug }).select(fields).lean();
  if (!m) throw new HttpError(404, "No member called " + req.params.slug);
  res.json({ ...m, claimed: !!(await User.exists({ member: m.slug })) });
});

export default r;
