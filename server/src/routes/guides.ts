import { Router } from "express";
import { Task } from "../models";

const r = Router();

/** GET /api/guides — the step-by-step guide for every task, keyed by task key. Loaded once by the hub. */
r.get("/", async (_req, res) => {
  const tasks = await Task.find().select("key guide -_id").lean();
  res.set("Cache-Control", "public, max-age=300");
  res.json(Object.fromEntries(tasks.filter(t => t.guide).map(t => [t.key, t.guide])));
});

export default r;
