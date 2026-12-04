import { Router } from "express";
import { HttpError } from "../lib/http";
import { requireAuth } from "../middleware/auth";
import { runSync, status, syncIfStale } from "../github/sync";

const r = Router();

/** Is GitHub connected, when did it last check, and did that work? */
r.get("/status", (_req, res) => {
  syncIfStale();
  res.json(status);
});

/** "Check GitHub now" (any logged-in member, at most once a minute). */
let lastManual = 0;
r.post("/sync", requireAuth, async (_req, res) => {
  if (!status.enabled) throw new HttpError(409, "GitHub isn't connected yet: GITHUB_TOKEN isn't set on the server.");
  if (Date.now() - lastManual < 60_000 || status.running) throw new HttpError(429, "GitHub was checked less than a minute ago. Try again shortly.");
  lastManual = Date.now();
  const report = await runSync();
  if (!report) throw new HttpError(502, "Couldn't read GitHub: " + (status.lastError ?? "unknown error"));
  res.json({ status, ticked: report.ticked, unmatched: report.unmatched });
});

export default r;
