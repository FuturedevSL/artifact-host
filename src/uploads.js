// Signed links: whoever has one can PUT that file, and only that file, for 15 minutes.
import crypto from "node:crypto";
import { checkPath } from "./store.js";

const TTL_SECONDS = 15 * 60;
const sign = (secret, id, name, expires) => crypto.createHmac("sha256", secret).update(`upload\n${id}\n${name}\n${expires}`).digest("base64url");

export function uploadLink(secret, base, id, name) {
  checkPath(name);
  const expires = Math.floor(Date.now() / 1000) + TTL_SECONDS;
  return { url: `${base}/upload/${id}/${name}?${new URLSearchParams({ expires, sig: sign(secret, id, name, expires) })}`, expires_at: new Date(expires * 1000).toISOString() };
}

export function verifyUpload(secret, id, name, query) {
  if (!id || !name) return false;
  const expected = Buffer.from(sign(secret, id, name, query.get("expires")));
  const given = Buffer.from(query.get("sig") || "");
  return expected.length === given.length && crypto.timingSafeEqual(expected, given) && Number(query.get("expires")) > Date.now() / 1000;
}
