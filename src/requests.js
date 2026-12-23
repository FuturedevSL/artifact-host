// The questions a page can ask the AI. The page decides them when it is published, and they stay in the server:
// the student's browser only says which one and fills in its gaps, so a link to a page is not a free chat with the AI.
import { UserError } from "./store.js";

const GAP = /\{([a-z_]{1,20})\}/g;
export const gapsOf = (request) => [...new Set([...request.prompt.matchAll(GAP)].map((m) => m[1]))];

export function checkRequests(requests) {
  for (const [name, request] of Object.entries(requests)) {
    if (!/^[a-z0-9_-]{1,30}$/.test(name)) throw new UserError(`Invalid name of AI request "${name.slice(0, 40)}": use lower-case letters, digits, - and _`);
    if (request.options?.some((option) => !/[\p{L}\p{N}]/u.test(option))) throw new UserError(`Every option of "${name}" needs a letter or a digit`);
  }
}

/** The question with its gaps filled in, or null if something is missing, left over or too long. */
export function fillIn(request, values = {}) {
  const gaps = gapsOf(request);
  if (values === null || typeof values !== "object" || Object.keys(values).length !== gaps.length) return null;
  const good = gaps.every((gap) => typeof values[gap] === "string" && values[gap].trim() && values[gap].length <= request.max_chars);
  return good ? request.prompt.replace(GAP, (_all, gap) => values[gap].trim()) : null;
}
