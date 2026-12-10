import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Signed token to turn off the reminder from the email link, without login.
 * Format: "<user id>.<HMAC-SHA256 signature in base64url>".
 * It does not expire: the email link must keep working.
 */

function secret(): string {
  const s = process.env.UNSUBSCRIBE_SECRET;
  if (!s || s.length < 32) throw new Error("UNSUBSCRIBE_SECRET is missing or too short.");
  return s;
}

function sign(userId: string): string {
  return createHmac("sha256", secret()).update(`unsubscribe:${userId}`).digest("base64url");
}

export function createUnsubscribeToken(userId: string): string {
  return `${userId}.${sign(userId)}`;
}

/** Returns the user id if the token is valid; otherwise null. */
export function verifyUnsubscribeToken(token: unknown): string | null {
  if (typeof token !== "string") return null;
  const [userId, signature, ...rest] = token.split(".");
  if (!userId || !signature || rest.length > 0) return null;
  if (!/^[0-9a-f-]{36}$/i.test(userId)) return null;

  const expected = Buffer.from(sign(userId));
  const received = Buffer.from(signature);
  if (expected.length !== received.length || !timingSafeEqual(expected, received)) return null;
  return userId;
}
