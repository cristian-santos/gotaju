"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { logAccess, requireRegistration } from "@/lib/auth";
import { REQUESTS_TAG } from "@/lib/requests";
import { createAdminClient } from "@/lib/supabase/admin";
import type { TablesInsert } from "@/lib/supabase/database.types";
import { createClient } from "@/lib/supabase/server";
import { citySchema, donationSchema, healthSchema, readForm } from "@/lib/validation";

/**
 * Goes back to the profile with a notice (ok) or error, at the right section.
 * The codes and section anchors are part of the URL, so they stay in Portuguese.
 */
function backToProfile(kind: "ok" | "erro", code: string, section: string): never {
  redirect(`/perfil?${kind}=${code}#${section}`);
}

export async function saveCity(formData: FormData): Promise<void> {
  const user = await requireRegistration("/perfil");
  const r = citySchema.safeParse(readForm(formData));
  if (!r.success) backToProfile("erro", "municipio", "dados");

  const supabase = await createClient();
  const { error } = await supabase.from("profiles").update({ city: r.data.city }).eq("id", user.id);
  if (error) backToProfile("erro", "salvar", "dados");
  backToProfile("ok", "dados", "dados");
}

export async function saveHealthData(formData: FormData): Promise<void> {
  const user = await requireRegistration("/perfil");
  const r = healthSchema.safeParse(readForm(formData));
  if (!r.success) backToProfile("erro", "consentimento", "saude");

  const supabase = await createClient();
  const { data: current } = await supabase
    .from("profiles")
    .select("health_consent_at, reminder_enabled")
    .eq("id", user.id)
    .single();

  const sex = r.data.sex ?? null;
  const { error } = await supabase
    .from("profiles")
    .update({
      health_consent_at: current?.health_consent_at ?? new Date().toISOString(),
      blood_type: r.data.bloodType ?? null,
      sex,
      // The reminder needs the sex to compute the interval.
      reminder_enabled: sex ? (current?.reminder_enabled ?? false) : false,
    })
    .eq("id", user.id);
  if (error) {
    console.error("save health data:", error.message);
    backToProfile("erro", "salvar", "saude");
  }
  if (!current?.health_consent_at) await logAccess(user.id, "health_consent");
  backToProfile("ok", "saude", "saude");
}

/** Revokes consent: deletes blood type, sex and donation dates (LGPD, art. 8, §5). */
export async function revokeHealthConsent(): Promise<void> {
  const user = await requireRegistration("/perfil");
  const supabase = await createClient();

  const { error: donationsError } = await supabase.from("donations").delete().eq("user_id", user.id);
  const { error } = await supabase
    .from("profiles")
    .update({ health_consent_at: null, blood_type: null, sex: null, reminder_enabled: false })
    .eq("id", user.id);
  if (error || donationsError) {
    console.error("revoke consent:", error?.message ?? donationsError?.message);
    backToProfile("erro", "salvar", "saude");
  }
  await logAccess(user.id, "revoke_health_consent");
  backToProfile("ok", "revogado", "saude");
}

export async function toggleReminder(enable: boolean): Promise<void> {
  const user = await requireRegistration("/perfil");
  const supabase = await createClient();
  const { error } = await supabase.from("profiles").update({ reminder_enabled: enable }).eq("id", user.id);
  // Expected failure: no sex set (constraint profiles_reminder_requires_sex).
  if (error) backToProfile("erro", "lembrete", "lembrete");
  backToProfile("ok", enable ? "lembrete-on" : "lembrete-off", "lembrete");
}

/** Database error code → `erro` code in the URL. */
const DONATION_ERRORS: Record<string, string> = {
  HEALTH_CONSENT_REQUIRED: "sem-consentimento",
  SEX_REQUIRED: "sem-sexo",
  DONATION_DATE_IN_FUTURE: "data-futura",
  DONATION_DATE_TOO_OLD: "data-antiga",
};

export async function addDonation(formData: FormData): Promise<void> {
  await requireRegistration("/perfil");
  const r = donationSchema.safeParse(readForm(formData));
  if (!r.success) backToProfile("erro", "data", "doacoes");

  const supabase = await createClient();
  // Only donated_on may be sent (column privilege); the `prepare_donation`
  // trigger computes the next eligible date.
  const { error } = await supabase
    .from("donations")
    .insert({ donated_on: r.data.donatedOn } as TablesInsert<"donations">);
  if (error) {
    if (error.code === "23505") backToProfile("erro", "doacao-repetida", "doacoes");
    const key = Object.keys(DONATION_ERRORS).find((k) => error.message.includes(k));
    if (!key) console.error("add donation:", error.code, error.message);
    backToProfile("erro", key ? DONATION_ERRORS[key] : "salvar", "doacoes");
  }
  backToProfile("ok", "doacao", "doacoes");
}

export async function deleteDonation(donationId: string): Promise<void> {
  const user = await requireRegistration("/perfil");
  const supabase = await createClient();
  const { error } = await supabase
    .from("donations")
    .delete()
    .eq("id", donationId)
    .eq("user_id", user.id);
  if (error) backToProfile("erro", "salvar", "doacoes");
  backToProfile("ok", "doacao-apagada", "doacoes");
}

/**
 * Deletes the account. The database deletes the profile, donations, pledges
 * and reports (cascade) and closes the active request, deleting the patient
 * name. Access logs are kept (Marco Civil), with no link to the account.
 */
export async function deleteAccount(formData: FormData): Promise<void> {
  const user = await requireRegistration("/perfil");
  if (String(formData.get("confirmation") ?? "").trim().toUpperCase() !== "EXCLUIR") {
    backToProfile("erro", "confirmacao", "excluir");
  }

  await logAccess(user.id, "delete_account");
  const { error } = await createAdminClient().auth.admin.deleteUser(user.id);
  if (error) {
    console.error("delete account:", error.message);
    backToProfile("erro", "excluir", "excluir");
  }

  // Clears the session cookies (the account no longer exists on the server).
  const supabase = await createClient();
  await supabase.auth.signOut({ scope: "local" });
  updateTag(REQUESTS_TAG);
  redirect("/?conta=excluida");
}
