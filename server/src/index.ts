import http from "node:http";
import { config } from "./config";
import { connectDb } from "./db";
import { createApp } from "./app";
import { attachMeetings } from "./meet/socket";
import { startGithubSync } from "./github/sync";

async function main() {
  // Read secrets first so a missing env var fails fast with a clear message.
  void config.jwtSecret;
  await connectDb();
  console.log("Connected to MongoDB");
  const server = http.createServer(createApp());
  attachMeetings(server); // WebSocket signalling for the meeting room, at /socket.io
  server.listen(config.port, () => console.log(`Choply Team Hub listening on http://localhost:${config.port}`));
  startGithubSync(); // ticks tasks and counts commits from the Choply repos (needs GITHUB_TOKEN)
}

main().catch(err => {
  console.error("Failed to start:", err instanceof Error ? err.message : err);
  process.exit(1);
});
