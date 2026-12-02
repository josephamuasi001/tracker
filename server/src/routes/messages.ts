import { Router, type Request, type Response, type NextFunction } from "express";
import mongoose from "mongoose";
import { z } from "zod";
import { HttpError, validate } from "../lib/http";
import { requireAuth } from "../middleware/auth";
import { Member, Message } from "../models";

const r = Router();

const shape = (m: { _id: unknown; kind: string; text: string; author: string; authorName: string; createdAt: Date }) => ({
  id: String(m._id), kind: m.kind, text: m.text, author: m.author, authorName: m.authorName, createdAt: m.createdAt,
});

const listQuery = z.object({
  kind: z.enum(["announcement", "chat"]),
  limit: z.coerce.number().int().min(1).max(200).optional(),
  after: z.iso.datetime({ offset: true }).optional(),
});

/** Announcements are public like the rest of the hub; the team chat is for logged-in members only. */
async function chatNeedsLogin(req: Request, res: Response, next: NextFunction) {
  if (req.query.kind === "chat") return requireAuth(req, res, next);
  next();
}

/** GET /api/messages?kind=announcement|chat&limit=50&after=<iso> — oldest first, the newest `limit`. */
r.get("/", chatNeedsLogin, async (req, res) => {
  const q = validate(listQuery, req.query);
  const filter: Record<string, unknown> = { kind: q.kind };
  if (q.after) filter.createdAt = { $gt: new Date(q.after) };
  const list = await Message.find(filter).sort({ createdAt: -1 }).limit(q.limit ?? 50).lean();
  res.json(list.reverse().map(shape));
});

r.post("/", requireAuth, async (req, res) => {
  const b = validate(
    z.object({ kind: z.enum(["announcement", "chat"]), text: z.string().trim().min(1, "can't be empty").max(2000, "must be 2000 characters or fewer") }).strict(),
    req.body
  );
  const u = req.user!;
  const m = await Message.create({ ...b, author: u.member, authorName: u.name });
  res.status(201).json(shape(m));
});

/** Only the author, or the group leader, can delete a message. */
r.delete("/:id", requireAuth, async (req, res) => {
  const id = String(req.params.id);
  if (!mongoose.isValidObjectId(id)) throw new HttpError(404, "No message " + id);
  const m = await Message.findById(id);
  if (!m) throw new HttpError(404, "No message " + id);
  const me = req.user!.member;
  if (m.author !== me && !(await Member.exists({ slug: me, lead: true }))) {
    throw new HttpError(403, "Only the person who posted this, or the group leader, can delete it.");
  }
  await m.deleteOne();
  res.status(204).end();
});

export default r;
