import { Router } from "express";
import { z } from "zod";
import { HttpError, validate } from "../lib/http";
import { allowedSeconds, COMPLETE_SHARE, covered, lengthMatches, merge, youtubeIdFrom, type Seg } from "../lib/watch";
import { requireAuth } from "../middleware/auth";
import { Member, Video } from "../models";

const r = Router();
const fields = "-_id key member order title meta url why search status updatedBy updatedAt youtubeId pickedTitle expectedSec durationSec watchedSec lastPosition completedAt";
const pick = (v: Record<string, unknown>) => Object.fromEntries(fields.split(" ").filter(f => !f.startsWith("-")).map(f => [f, v[f]]));

r.get("/", async (req, res) => {
  const q = validate(z.object({ member: z.string().optional() }), req.query);
  res.json(await Video.find(q.member ? { member: q.member } : {}).select(fields).sort({ member: 1, order: 1 }).lean());
});

/** Load a video and make sure it's on the logged-in member's own study plan. */
async function ownVideo(key: string, member: string) {
  const v = await Video.findOne({ key });
  if (!v) throw new HttpError(404, "No video " + key);
  if (v.member !== member) {
    const owner = await Member.findOne({ slug: v.member }).lean();
    { const who = owner?.name.split(" ")[0]; throw new HttpError(403, who ? `This is ${who}'s study plan. Only ${who} can change it or record progress on it.` : "Only the owner can change this study plan."); }
  }
  return v;
}

/** Ask YouTube whether the video exists and may be embedded; returns its title. */
async function checkOnYouTube(id: string): Promise<string> {
  let res: Response;
  try {
    res = await fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent("https://www.youtube.com/watch?v=" + id)}`, { signal: AbortSignal.timeout(8000) });
  } catch {
    throw new HttpError(502, "Couldn't reach YouTube to check that video. Try again in a moment.");
  }
  if (res.status === 401 || res.status === 403) throw new HttpError(400, "That video's owner doesn't allow it to play on other sites. Pick another video.");
  if (!res.ok) throw new HttpError(400, "YouTube says that video doesn't exist or is private. Check the link.");
  const data = (await res.json().catch(() => ({}))) as { title?: string };
  return String(data.title || "YouTube video").slice(0, 200);
}

/** PUT /api/videos/:key/source { url } — pick the YouTube video to watch for a topic (owner only). */
r.put("/:key/source", requireAuth, async (req, res) => {
  const { url } = validate(z.object({ url: z.string().trim().min(5, "paste a YouTube link").max(500) }).strict(), req.body);
  const v = await ownVideo(String(req.params.key), req.user!.member);
  if (!v.search) throw new HttpError(400, "This course video is fixed. Only topic searches let you pick a video.");
  const id = youtubeIdFrom(url);
  if (!id) throw new HttpError(400, "That doesn't look like a YouTube video link. Open a video and copy the link from the address bar or Share.");
  const title = await checkOnYouTube(id);
  if (v.youtubeId !== id) {
    // A different video: progress starts again for it.
    v.set({ youtubeId: id, pickedTitle: title, durationSec: 0, segments: [], watchedSec: 0, lastPosition: 0, status: 0, completedAt: undefined, lastBeatAt: undefined });
  }
  v.updatedBy = req.user!.member;
  await v.save();
  res.json(pick(v.toObject() as unknown as Record<string, unknown>));
});

const seg = z.tuple([z.number().min(0).max(86_400), z.number().min(0).max(86_400)]);
const progressBody = z.object({
  segments: z.array(seg).max(300),
  position: z.number().min(0).max(86_400),
  duration: z.number().positive().max(86_400),
}).strict();

/**
 * POST /api/videos/:key/progress { segments, position, duration } — owner only.
 * Called by the in-hub player about every 10 seconds while the video plays in a visible tab.
 */
r.post("/:key/progress", requireAuth, async (req, res) => {
  const b = validate(progressBody, req.body);
  const v = await ownVideo(String(req.params.key), req.user!.member);
  if (!v.youtubeId) throw new HttpError(400, "Pick a video for this topic first.");

  // The length must match what we know about this video.
  if (v.expectedSec && !lengthMatches(b.duration, v.expectedSec)) {
    throw new HttpError(400, "That video's length doesn't match the course video, so this time wasn't counted.");
  }
  if (v.durationSec && Math.abs(b.duration - v.durationSec) > 5) {
    throw new HttpError(400, "The video length changed between reports, so this time wasn't counted.");
  }
  const duration = v.durationSec || b.duration;

  // Only real playback: no more than 2× the time that really passed since the last report.
  const fresh = merge(b.segments.map(([a, z2]) => [Math.min(a, duration), Math.min(z2, duration)] as Seg));
  const claimed = covered(fresh);
  const now = new Date();
  if (claimed > allowedSeconds(v.lastBeatAt, now.getTime())) {
    v.lastBeatAt = now;
    await v.save();
    throw new HttpError(429, "Progress arrived faster than real time (skipping or more than 2× speed), so it wasn't counted.");
  }

  const all = merge([...(v.segments as Seg[]), ...fresh]);
  const watched = Math.min(covered(all), duration);
  const status = watched >= duration * COMPLETE_SHARE ? 2 : watched > 0 ? 1 : 0;
  v.set({
    durationSec: Math.round(duration),
    segments: all,
    watchedSec: Math.round(watched),
    lastPosition: Math.round(Math.min(b.position, duration)),
    lastBeatAt: now,
    status,
    updatedBy: req.user!.member,
    ...(status === 2 && !v.completedAt ? { completedAt: now } : {}),
  });
  await v.save();
  res.json(pick(v.toObject() as unknown as Record<string, unknown>));
});

export default r;
