/** npm run github:check — show what the GitHub sync would tick and count, without changing anything. */
import mongoose from "mongoose";
import { connectDb } from "../db";
import { syncGithub } from "./sync";

connectDb()
  .then(() => syncGithub({ dryRun: true }))
  .then(r => console.log(JSON.stringify(r, null, 2)))
  .catch(e => { console.error("Check failed:", e instanceof Error ? e.message : e); process.exitCode = 1; })
  .finally(() => mongoose.disconnect());
