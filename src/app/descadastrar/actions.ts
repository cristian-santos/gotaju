"use server";

import { redirect } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { verifyUnsubscribeToken } from "@/lib/unsubscribe";

/** Turns the reminder off from the email link (no login needed). */
export async function disableReminder(formData: FormData): Promise<void> {
  const token = formData.get("token");
  const userId = verifyUnsubscribeToken(token);
  if (!userId) redirect("/descadastrar?erro=1");

  const { error } = await createAdminClient()
    .from("profiles")
    .update({ reminder_enabled: false })
    .eq("id", userId);
  if (error) {
    console.error("unsubscribe:", error.message);
    redirect(`/descadastrar?token=${encodeURIComponent(String(token))}&erro=1`);
  }
  redirect("/descadastrar?ok=1");
}
