import type { Request, Response, NextFunction } from "express";
import mongoose from "mongoose";
import { HttpError } from "../lib/http";

export function notFound(req: Request, _res: Response, next: NextFunction) {
  next(new HttpError(404, `No API route for ${req.method} ${req.originalUrl}`));
}

/** The single error handler: every error becomes { error, details? } with a proper status. */
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  let status = 500;
  let message = "Something went wrong on the server.";
  let details: unknown;

  const e = err as { type?: string; code?: number; keyValue?: Record<string, unknown> } | undefined;
  if (err instanceof HttpError) {
    status = err.status; message = err.message; details = err.details;
  } else if (e?.type === "entity.parse.failed") {
    status = 400; message = "Request body is not valid JSON.";
  } else if (e?.type === "entity.too.large") {
    status = 413; message = "Request body is too large.";
  } else if (e?.code === 11000) {
    status = 409; message = "That already exists: " + Object.keys(e.keyValue || {}).join(", ");
  } else if (err instanceof mongoose.Error.ValidationError || err instanceof mongoose.Error.CastError) {
    status = 400; message = err.message;
  }

  if (status >= 500) console.error(err);
  res.status(status).json(details === undefined ? { error: message } : { error: message, details });
}
