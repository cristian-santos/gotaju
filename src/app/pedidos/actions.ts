"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { logAccess, requireRegistration } from "@/lib/auth";
import { todaySergipe, isValidDeadline } from "@/lib/blood";
import { isCaptchaValid } from "@/lib/captcha";
import { REQUESTS_TAG, requestErrorMessage } from "@/lib/requests";
import { createClient } from "@/lib/supabase/server";
import { fieldErrors, newRequestSchema, readForm, reportSchema, requestSchema } from "@/lib/validation";

export type RequestFormState = {
  errors: Record<string, string>;
  /** Values typed by the user, so nothing is lost after an error. */
  values: Record<string, string>;
  attempt: number;
};

function fail(
  previous: RequestFormState,
  values: Record<string, string>,
  errors: Record<string, string>,
): RequestFormState {
  return { errors, values, attempt: previous.attempt + 1 };
}

export async function createRequest(previous: RequestFormState, formData: FormData): Promise<RequestFormState> {
  const user = await requireRegistration("/pedidos/novo");
  const values = readForm(formData);
  const result = newRequestSchema.safeParse(values);
  if (!result.success) return fail(previous, values, fieldErrors(result.error));

  const r = result.data;
  if (!isValidDeadline(r.deadline, todaySergipe())) {
    return fail(previous, values, { deadline: "Escolha uma data entre hoje e os próximos 30 dias." });
  }
  if (!(await isCaptchaValid(r.captchaToken))) {
    return fail(previous, values, { captchaToken: "Não foi possível confirmar que você não é um robô." });
  }

  const supabase = await createClient();
  const { data: id, error } = await supabase.rpc("create_request", {
    p_blood_type: r.bloodType,
    p_site_id: r.siteId,
    p_deadline: r.deadline,
    p_donors_needed: r.donorsNeeded,
    p_patient_name: r.patientName,
    p_notes: r.notes ?? "",
    p_authorization: true,
  });
  if (error || !id) {
    if (error) console.error("create_request:", error.code, error.message);
    return fail(previous, values, { form: requestErrorMessage(error?.message ?? "", error?.code) });
  }

  await logAccess(user.id, "create_request");
  updateTag(REQUESTS_TAG);
  redirect(`/pedidos/${id}?criado=1`);
}

export async function updateRequest(
  requestId: string,
  previous: RequestFormState,
  formData: FormData,
): Promise<RequestFormState> {
  const user = await requireRegistration(`/pedidos/${requestId}/editar`);
  const values = readForm(formData);
  const result = requestSchema.safeParse(values);
  if (!result.success) return fail(previous, values, fieldErrors(result.error));

  const r = result.data;
  const supabase = await createClient();
  const { error } = await supabase.rpc("update_request", {
    p_request_id: requestId,
    p_blood_type: r.bloodType,
    p_site_id: r.siteId,
    p_deadline: r.deadline,
    p_donors_needed: r.donorsNeeded,
    p_patient_name: r.patientName,
    p_notes: r.notes ?? "",
  });
  if (error) {
    console.error("update_request:", error.code, error.message);
    return fail(previous, values, { form: requestErrorMessage(error.message, error.code) });
  }

  await logAccess(user.id, "edit_request");
  updateTag(REQUESTS_TAG);
  redirect(`/pedidos/${requestId}`);
}

/** "Vou doar": reveals the patient name and increments the counter. */
export async function pledge(requestId: string): Promise<void> {
  const user = await requireRegistration(`/pedidos/${requestId}`);
  const supabase = await createClient();
  // RLS only allows pledging to someone else's active request, with a complete registration.
  const { error } = await supabase.from("pledges").insert({ request_id: requestId });
  if (error && error.code !== "23505") {
    console.error("pledge:", error.code, error.message);
    redirect(`/pedidos/${requestId}?erro=confirmar`);
  }

  await logAccess(user.id, "pledge");
  updateTag(REQUESTS_TAG);
  redirect(`/pedidos/${requestId}?confirmado=1`);
}

export async function cancelPledge(requestId: string): Promise<void> {
  const user = await requireRegistration(`/pedidos/${requestId}`);
  const supabase = await createClient();
  const { error } = await supabase
    .from("pledges")
    .delete()
    .eq("request_id", requestId)
    .eq("user_id", user.id);
  if (error) {
    console.error("cancel pledge:", error.code, error.message);
    redirect(`/pedidos/${requestId}?erro=cancelar`);
  }

  await logAccess(user.id, "cancel_pledge");
  updateTag(REQUESTS_TAG);
  redirect(`/pedidos/${requestId}?cancelado=1`);
}

export async function reportRequest(requestId: string, formData: FormData): Promise<void> {
  const user = await requireRegistration(`/pedidos/${requestId}`);
  const result = reportSchema.safeParse(readForm(formData));
  if (!result.success) redirect(`/pedidos/${requestId}?erro=motivo#denunciar`);

  const supabase = await createClient();
  const { error } = await supabase
    .from("reports")
    .insert({ request_id: requestId, reason: result.data.reason });
  // 23505 = already reported: treat as success.
  if (error && error.code !== "23505") {
    console.error("report:", error.code, error.message);
    redirect(`/pedidos/${requestId}?erro=denunciar`);
  }

  await logAccess(user.id, "report_request");
  // Enough reports hide the request from the board: refresh the cache.
  updateTag(REQUESTS_TAG);
  redirect("/?denuncia=recebida");
}

export async function closeRequest(requestId: string): Promise<void> {
  const user = await requireRegistration(`/pedidos/${requestId}/editar`);
  const supabase = await createClient();
  const { error } = await supabase.rpc("close_request", { p_request_id: requestId });
  if (error) {
    console.error("close_request:", error.code, error.message);
    redirect(`/pedidos/${requestId}?erro=encerrar`);
  }

  await logAccess(user.id, "close_request");
  updateTag(REQUESTS_TAG);
  redirect(`/pedidos/${requestId}?encerrado=1`);
}
