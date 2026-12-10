/**
 * Session cookie lifetime: users are signed out after 30 days without using the site.
 *
 * Active users refresh the session every hour (the access token lasts 1h and
 * the proxy refreshes it), and each refresh rewrites the cookies with another
 * 30 days. Users who stay away for 30 days lose the cookies and need a new link.
 *
 * The Supabase library always writes 400 days and ignores `cookieOptions.maxAge`,
 * so the limit is applied here, when the cookies are written.
 */
export const INACTIVITY_DAYS = 30;
const MAX_AGE_SECONDS = INACTIVITY_DAYS * 24 * 60 * 60;

type CookieOptions = { maxAge?: number; expires?: Date } & Record<string, unknown>;

/** Caps a session cookie at 30 days (cookies being deleted are left untouched). */
export function capMaxAge<T extends CookieOptions>(options: T): T {
  if (options.maxAge === undefined || options.maxAge <= 0) return options;
  const capped: CookieOptions = { ...options, maxAge: Math.min(options.maxAge, MAX_AGE_SECONDS) };
  delete capped.expires;
  return capped as T;
}
