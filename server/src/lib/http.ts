import { z } from "zod";

/** An error with an HTTP status code, turned into a JSON response by the error handler. */
export class HttpError extends Error {
  constructor(public status: number, message: string, public details?: unknown) {
    super(message);
  }
}

/** Parse `data` with a zod schema, or throw a 400 listing what is wrong. */
export function validate<T extends z.ZodType>(schema: T, data: unknown): z.infer<T> {
  const r = schema.safeParse(data ?? {});
  if (!r.success) {
    const details = r.error.issues.map(i => ({ field: i.path.join(".") || "(body)", message: i.message }));
    throw new HttpError(400, "Invalid request: " + details.map(d => `${d.field} ${d.message}`).join("; "), details);
  }
  return r.data;
}
