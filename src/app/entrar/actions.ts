"use server";

import { cookies } from "next/headers";
import { NEXT_PATH_COOKIE } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { fieldErrors, loginSchema, readForm, safePath } from "@/lib/validation";

export type LoginState =
  | { status: "idle" }
  | { status: "error"; errors: Record<string, string>; email: string; attempt: number }
  | { status: "sent"; email: string };

export async function sendLoginLink(previous: LoginState, formData: FormData): Promise<LoginState> {
  const values = readForm(formData);
  const attempt = (previous.status === "error" ? previous.attempt : 0) + 1;
  const result = loginSchema.safeParse(values);

  if (!result.success) {
    return {
      status: "error",
      errors: fieldErrors(result.error),
      email: values.email ?? "",
      attempt,
    };
  }

  const { email, captchaToken } = result.data;
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: {
      captchaToken,
      shouldCreateUser: true,
      emailRedirectTo: `${process.env.NEXT_PUBLIC_SITE_URL}/auth/confirmar`,
    },
  });

  if (error) {
    const message =
      error.status === 429
        ? "Muitas tentativas. Aguarde alguns minutos e tente de novo."
        : error.message.toLowerCase().includes("captcha")
          ? "Não foi possível confirmar que você não é um robô. Tente de novo."
          : "Não foi possível enviar o link agora. Tente de novo em instantes.";
    if (error.status !== 429) console.error("signInWithOtp:", error.message);
    return { status: "error", errors: { form: message }, email, attempt };
  }

  // Works when the link is opened in the same browser; on another device,
  // the user simply lands on the home page.
  (await cookies()).set(NEXT_PATH_COOKIE, safePath(values.next), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 60,
    path: "/",
  });

  return { status: "sent", email };
}
