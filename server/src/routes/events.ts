import { Router } from "express";
import mongoose from "mongoose";
import { z } from "zod";
import { HttpError, validate } from "../lib/http";
import { requireAuth } from "../middleware/auth";
import { Member, TeamEvent } from "../models";

const r = Router();

const shape = (e: Record<string, unknown>) => {
  const { _id, __v, ...rest } = e;
  void __v;
  return { id: String(_id), ...rest };
};

const room = z.string().trim().regex(/^[a-z0-9-]{1,40}$/, "use lower-case letters, numbers and dashes");
const fields = {
  title: z.string().trim().min(2, "must be at least 2 characters").max(120),
  details: z.string().trim().max(1000),
  startsAt: z.iso.datetime({ offset: true, message: "must be an ISO date-time, e.g. 2026-12-02T20:00:00Z" }),
  durationMinutes: z.number().int("must be a whole number").min(0).max(1440),
  kind: z.enum(["meeting", "deadline", "other"]),
  online: z.boolean(),
  room,
};
const createBody = z
  .object({ ...fields, details: fields.details.optional(), durationMinutes: fields.durationMinutes.optional(), kind: fields.kind.optional(), online: fields.online.optional(), room: room.optional() })
  .strict();
const updateBody = z.object(fields).partial().strict().refine(b => Object.keys(b).length > 0, "send at least one field to change");

/** GET /api/events?upcoming=true — upcoming = not yet finished. Sorted by start time. */
r.get("/", async (req, res) => {
  const q = validate(z.object({ upcoming: z.enum(["true", "false"]).optional() }), req.query);
  const all = await TeamEvent.find().sort({ startsAt: 1 }).lean();
  const now = Date.now();
  const list = q.upcoming === "true" ? all.filter(e => e.startsAt.getTime() + e.durationMinutes * 60_000 > now) : all;
  res.json(list.map(e => shape(e as unknown as Record<string, unknown>)));
});

r.post("/", requireAuth, async (req, res) => {
  const b = validate(createBody, req.body);
  const e = await TeamEvent.create({ ...b, startsAt: new Date(b.startsAt), createdBy: req.user!.member });
  res.status(201).json(shape(e.toObject() as unknown as Record<string, unknown>));
});

/** Only the member who created an event, or the group leader, can change or delete it. */
async function editable(id: string, member: string) {
  if (!mongoose.isValidObjectId(id)) throw new HttpError(404, "No event " + id);
  const e = await TeamEvent.findById(id);
  if (!e) throw new HttpError(404, "No event " + id);
  if (e.createdBy !== member && !(await Member.exists({ slug: member, lead: true }))) {
    throw new HttpError(403, "Only the person who added this event, or the group leader, can change it.");
  }
  return e;
}

r.patch("/:id", requireAuth, async (req, res) => {
  const b = validate(updateBody, req.body);
  const e = await editable(String(req.params.id), req.user!.member);
  e.set({ ...b, ...(b.startsAt ? { startsAt: new Date(b.startsAt) } : {}) });
  await e.save();
  res.json(shape(e.toObject() as unknown as Record<string, unknown>));
});

r.delete("/:id", requireAuth, async (req, res) => {
  const e = await editable(String(req.params.id), req.user!.member);
  await e.deleteOne();
  res.status(204).end();
});

export default r;
