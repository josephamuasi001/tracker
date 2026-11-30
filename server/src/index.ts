import { config } from "./config";
import { connectDb } from "./db";
import { createApp } from "./app";

async function main() {
  // Read secrets first so a missing env var fails fast with a clear message.
  void config.jwtSecret;
  await connectDb();
  console.log("Connected to MongoDB");
  createApp().listen(config.port, () => console.log(`Choply Team Hub listening on http://localhost:${config.port}`));
}

main().catch(err => {
  console.error("Failed to start:", err instanceof Error ? err.message : err);
  process.exit(1);
});
