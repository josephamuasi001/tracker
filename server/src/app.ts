import fs from "node:fs";
import path from "node:path";
import express from "express";
import mongoose from "mongoose";
import auth from "./routes/auth";
import members from "./routes/members";
import tasks from "./routes/tasks";
import videos from "./routes/videos";
import git from "./routes/git";
import requirements from "./routes/requirements";
import settings from "./routes/settings";
import events from "./routes/events";
import messages from "./routes/messages";
import guides from "./routes/guides";
import github from "./routes/github";
import { roomsSummary } from "./meet/socket";
import { relayStatus } from "./meet/ice";
import { errorHandler, notFound } from "./middleware/error";

export function createApp() {
  const app = express();
  app.disable("x-powered-by");
  app.use(express.json({ limit: "20kb" }));

  const api = express.Router();
  api.use((_req, res, next) => {
    res.set("Cache-Control", "no-store");
    next();
  });
  api.get("/health", (_req, res) => {
    const states = ["disconnected", "connected", "connecting", "disconnecting"];
    res.json({ status: "ok", db: states[mongoose.connection.readyState] ?? "unknown", time: new Date().toISOString() });
  });
  api.use("/auth", auth);
  api.use("/members", members);
  api.use("/tasks", tasks);
  api.use("/videos", videos);
  api.use("/git", git);
  api.use("/requirements", requirements);
  api.use("/settings", settings);
  api.use("/events", events);
  api.use("/messages", messages);
  api.use("/guides", guides);
  api.use("/github", github);
  api.get("/meet/rooms", (_req, res) => { res.json(roomsSummary()); });
  api.get("/meet/ice-status", async (_req, res) => { res.json(await relayStatus()); });
  api.use(notFound);
  app.use("/api", api);

  // Production: serve the built React app, and index.html for every non-/api route.
  const dist = path.resolve(__dirname, "../../client/dist");
  if (fs.existsSync(path.join(dist, "index.html"))) {
    app.use(express.static(dist, { index: false, maxAge: "1h" }));
    app.use((req, res, next) => {
      if (req.method !== "GET" && req.method !== "HEAD") return next();
      res.set("Cache-Control", "no-cache");
      res.sendFile(path.join(dist, "index.html"));
    });
  }

  app.use(errorHandler);
  return app;
}
