"use server";

import { redirect } from "next/navigation";
import { logAccess, requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { fieldErrors, readForm, safePath, welcomeSchema } from "@/lib/validation";

export type WelcomeState = { errors: Record<string, string> };

export async function completeWelcome(_previous: WelcomeState, formData: FormData): Promise<WelcomeState> {
  // Every Server Action checks the session again: never trust the client.
  const user = await requireUser("/boas-vindas");
  const values = readForm(formData);
  const result = welcomeSchema.safeParse(values);

  if (!result.success) {
    return { errors: fieldErrors(result.error) };
  }

  const { city, consented, bloodType, sex } = result.data;
  const now = new Date().toISOString();

  const supabase = await createClient();
  const { error } = await supabase
    .from("profiles")
    .update({
      terms_accepted_at: now,
      adult_declared_at: now,
      city,
      health_consent_at: consented ? now : null,
      blood_type: bloodType,
      sex,
    })
    .eq("id", user.id);

  if (error) {
    console.error("Welcome:", error.message);
    return { errors: { form: "Não foi possível salvar agora. Tente de novo." } };
  }

  await logAccess(user.id, "accept_terms");
  redirect(safePath(values.next));
}
