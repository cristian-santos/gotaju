import "server-only";

/**
 * Verifies a Cloudflare Turnstile token on the server.
 * Used by actions that do not go through Supabase Auth (e.g. creating a request).
 */
export async function isCaptchaValid(token: string): Promise<boolean> {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) {
    console.error("TURNSTILE_SECRET_KEY is not set.");
    return false;
  }
  try {
    const response = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body: new URLSearchParams({ secret, response: token }),
      cache: "no-store",
    });
    const data = (await response.json()) as { success?: boolean };
    return data.success === true;
  } catch (err) {
    console.error("Failed to verify captcha:", err);
    return false;
  }
}
