import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import type { Database } from "./database.types";
import { capMaxAge } from "./session";

/**
 * Supabase client for Server Components, Server Actions and Route Handlers.
 * Create a new client per request — never reuse it across requests.
 */
export async function createClient() {
  const cookieStore = await cookies();

  return createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, capMaxAge(options)),
            );
          } catch {
            // Server Components cannot write cookies; proxy.ts takes care of
            // refreshing the session in that case.
          }
        },
      },
    },
  );
}
