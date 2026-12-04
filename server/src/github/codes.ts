import { createHash } from "node:crypto";

/** Letters and digits that can't be confused with each other (no 0/O, 1/I). */
const ALPH = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

/**
 * A short code for a task, e.g. "JA-7KQ": the member's initials plus 3 characters worked out from
 * the task's text. It stays the same when tasks are reordered or added, and only changes if the
 * task's text changes. `salt` is bumped only to avoid a clash within one member's checklist.
 */
export function taskCode(initials: string, text: string, salt = 0): string {
  const h = createHash("sha1").update(text + (salt ? "#" + salt : "")).digest();
  let s = "";
  for (let i = 0; i < 3; i++) s += ALPH[h[i] % ALPH.length];
  return `${initials.toUpperCase()}-${s}`;
}

/** Codes written in a PR, e.g. "Done: JA-7KQ, JA-M2P" or just "JA-7KQ". */
export const findCodes = (text: string) => [...new Set((text.match(/\b[A-Z]{2}-[A-Z2-9]{3}\b/gi) ?? []).map(c => c.toUpperCase()))];
