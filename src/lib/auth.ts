import "server-only";
import { cache } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { z } from "zod";
import { createAdminClient } from "./supabase/admin";
import { createClient } from "./supabase/server";

export type User = { id: string; email: string | null };

/** Cookie that stores where to go back to after clicking the email link. */
export const NEXT_PATH_COOKIE = "gotaju_next";

/**
 * The signed-in user (or null). Validates the token with Supabase — never
 * trust the cookie alone. Memoized per request with React.cache.
 */
export const getUser = cache(async (): Promise<User | null> => {
  // The session is per request: never prerender it (token checks read the clock).
  await connection();
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims?.sub) return null;
  return { id: claims.sub, email: typeof claims.email === "string" ? claims.email : null };
});

/** The signed-in user, or redirects to /entrar (coming back to `returnTo` afterwards). */
export async function requireUser(returnTo = "/"): Promise<User> {
  const user = await getUser();
  if (!user) redirect(`/entrar?proximo=${encodeURIComponent(returnTo)}`);
  return user;
}

/** True if the user accepted the terms and declared being 18+. */
export const isRegistrationComplete = cache(async (userId: string): Promise<boolean> => {
  const supabase = await createClient();
  const { data } = await supabase
    .from("profiles")
    .select("terms_accepted_at, adult_declared_at")
    .eq("id", userId)
    .maybeSingle();
  return Boolean(data?.terms_accepted_at && data?.adult_declared_at);
});

/** Signed-in user with a complete registration; otherwise redirects to the missing step. */
export async function requireRegistration(returnTo = "/"): Promise<User> {
  const user = await requireUser(returnTo);
  if (!(await isRegistrationComplete(user.id))) {
    redirect(`/boas-vindas?proximo=${encodeURIComponent(returnTo)}`);
  }
  return user;
}

const ipSchema = z.union([z.ipv4(), z.ipv6()]);

/** Client IP (from the Vercel proxy header), if valid. */
async function requestIp(): Promise<string | null> {
  const h = await headers();
  const raw = h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? h.get("x-real-ip");
  const result = ipSchema.safeParse(raw);
  return result.success ? result.data : null;
}

/**
 * Writes an access log entry (Marco Civil, art. 15). Failures here must not
 * block the user, so they are only logged.
 */
export async function logAccess(userId: string, action: string): Promise<void> {
  try {
    const { error } = await createAdminClient()
      .from("access_logs")
      .insert({ user_id: userId, action, ip: await requestIp() });
    if (error) console.error("Failed to write access log:", error.message);
  } catch (err) {
    console.error("Failed to write access log:", err);
  }
}
