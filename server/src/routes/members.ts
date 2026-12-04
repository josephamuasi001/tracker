import express, { Router } from "express";
import { HttpError } from "../lib/http";
import { requireAuth } from "../middleware/auth";
import { Avatar, Member, User } from "../models";

const r = Router();
const fields = "-_id slug order name initials sid role lead feature models branches tasks github";
const MAX_BYTES = 300 * 1024;

/** Photo versions (for cache-busting URLs): slug → timestamp. */
async function avatarVersions() {
  const list = await Avatar.find().select("member updatedAt -_id").lean();
  return new Map(list.map(a => [a.member, a.updatedAt.getTime()]));
}

r.get("/", async (_req, res) => {
  const [members, users, versions] = await Promise.all([
    Member.find().select(fields).sort({ order: 1 }).lean(),
    User.find().select("member").lean(),
    avatarVersions(),
  ]);
  const claimed = new Set(users.map(u => u.member));
  res.json(members.map(m => ({ ...m, claimed: claimed.has(m.slug), avatarVersion: versions.get(m.slug) ?? null })));
});

r.get("/:slug", async (req, res) => {
  const m = await Member.findOne({ slug: req.params.slug }).select(fields).lean();
  if (!m) throw new HttpError(404, "No member called " + req.params.slug);
  const [claimed, versions] = await Promise.all([User.exists({ member: m.slug }), avatarVersions()]);
  res.json({ ...m, claimed: !!claimed, avatarVersion: versions.get(m.slug) ?? null });
});

/** GET /api/members/:slug/avatar — the profile picture (cache forever; the URL carries ?v=<version>). */
r.get("/:slug/avatar", async (req, res) => {
  const a = await Avatar.findOne({ member: req.params.slug }).lean();
  if (!a) throw new HttpError(404, "No photo for " + req.params.slug);
  res.set("Content-Type", a.type);
  res.set("Cache-Control", "public, max-age=31536000, immutable");
  res.send(Buffer.from(a.data.buffer ?? a.data));
});

/** Is it really a JPEG, PNG or WebP? (checks the file's first bytes, not just its label) */
function imageType(b: Buffer): "image/jpeg" | "image/png" | "image/webp" | null {
  if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b.length > 8 && b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "image/png";
  if (b.length > 12 && b.toString("ascii", 0, 4) === "RIFF" && b.toString("ascii", 8, 12) === "WEBP") return "image/webp";
  return null;
}

async function ownProfile(slug: string, me: string) {
  if (!(await Member.exists({ slug }))) throw new HttpError(404, "No member called " + slug);
  if (slug !== me) throw new HttpError(403, "You can only change your own profile picture.");
}

/** PUT /api/members/:slug/avatar — body is the image itself (image/jpeg, png or webp, up to 300 KB). Owner only. */
r.put("/:slug/avatar", requireAuth, express.raw({ type: ["image/jpeg", "image/png", "image/webp"], limit: MAX_BYTES }), async (req, res) => {
  const slug = String(req.params.slug);
  await ownProfile(slug, req.user!.member);
  const body = req.body;
  if (!Buffer.isBuffer(body) || !body.length) throw new HttpError(400, "Send the photo as a JPEG, PNG or WebP image.");
  const type = imageType(body);
  if (!type) throw new HttpError(400, "That file isn't a JPEG, PNG or WebP image.");
  const a = await Avatar.findOneAndUpdate({ member: slug }, { type, data: body }, { upsert: true, new: true });
  res.json({ avatarVersion: a!.updatedAt.getTime() });
});

/** DELETE /api/members/:slug/avatar — go back to initials. Owner only. */
r.delete("/:slug/avatar", requireAuth, async (req, res) => {
  const slug = String(req.params.slug);
  await ownProfile(slug, req.user!.member);
  await Avatar.deleteOne({ member: slug });
  res.status(204).end();
});

export default r;
