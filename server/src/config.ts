import path from "node:path";
import dotenv from "dotenv";

// server/.env sits one level above both src/ and dist/
dotenv.config({ path: path.resolve(__dirname, "../.env"), quiet: true });

function required(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`Missing environment variable ${name}. Copy server/.env.example to server/.env and fill it in.`);
  return v;
}

export const config = {
  get mongoUri() { return required("MONGODB_URI"); },
  get jwtSecret() { return required("JWT_SECRET"); },
  port: Number(process.env.PORT) || 4000,
  isProd: process.env.NODE_ENV === "production",
};
