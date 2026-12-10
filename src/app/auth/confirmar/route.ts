import type { EmailOtpType } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { logAccess, NEXT_PATH_COOKIE } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { safePath } from "@/lib/validation";

const ACCEPTED_TYPES: EmailOtpType[] = ["email", "magiclink", "signup"];

/**
 * Magic link target. Uses token_hash (not the PKCE flow) so the link works
 * even when opened on another device or browser.
 */
export async function GET(request: NextRequest) {
  const url = request.nextUrl;
  const tokenHash = url.searchParams.get("token_hash");
  const type = url.searchParams.get("type") as EmailOtpType | null;
  const redirectTo = (path: string) => NextResponse.redirect(new URL(path, url.origin));

  if (!tokenHash || !type || !ACCEPTED_TYPES.includes(type)) {
    return redirectTo("/entrar?erro=link");
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
  if (error || !data.user) {
    return redirectTo("/entrar?erro=link");
  }

  await logAccess(data.user.id, "login");

  const cookieStore = await cookies();
  const next = safePath(cookieStore.get(NEXT_PATH_COOKIE)?.value);
  cookieStore.delete(NEXT_PATH_COOKIE);

  // Uses the same client that just created the session.
  const { data: profile } = await supabase
    .from("profiles")
    .select("terms_accepted_at, adult_declared_at")
    .eq("id", data.user.id)
    .maybeSingle();

  if (!profile?.terms_accepted_at || !profile.adult_declared_at) {
    return redirectTo(`/boas-vindas?proximo=${encodeURIComponent(next)}`);
  }
  return redirectTo(next);
}
