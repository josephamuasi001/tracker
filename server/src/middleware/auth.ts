import type { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { config } from "../config";
import { HttpError } from "../lib/http";
import { User, type UserDoc } from "../models";

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: UserDoc;
    }
  }
}

export const signToken = (userId: string) => jwt.sign({ sub: userId }, config.jwtSecret, { expiresIn: "30d" });

/** Requires a valid "Authorization: Bearer <token>" header and loads req.user. */
export async function requireAuth(req: Request, _res: Response, next: NextFunction) {
  const h = req.headers.authorization || "";
  const token = h.startsWith("Bearer ") ? h.slice(7).trim() : "";
  if (!token) throw new HttpError(401, "Log in to update.");
  let sub: unknown;
  try {
    sub = (jwt.verify(token, config.jwtSecret) as jwt.JwtPayload).sub;
  } catch {
    throw new HttpError(401, "Your session has expired. Log in again.");
  }
  const user = typeof sub === "string" && /^[a-f0-9]{24}$/.test(sub) ? await User.findById(sub) : null;
  if (!user) throw new HttpError(401, "Your session has expired. Log in again.");
  req.user = user;
  next();
}
