import CONFIG from "../config.js";
import crypto from "node:crypto";

export function isAuthorized(req) {
  const token = req.headers["x-auth-token"];
  if (!token) return false;
  const a = Buffer.from(token);
  const b = Buffer.from(CONFIG.AUTH_TOKEN);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
