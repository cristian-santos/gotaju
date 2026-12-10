import "server-only";
import { cache } from "react";
import { cacheLife, cacheTag } from "next/cache";
import type { BloodType, RequestBloodType } from "./blood";
import { createPublicClient } from "./supabase/public";
import { createClient } from "./supabase/server";

export type Site = {
  id: string;
  slug: string;
  name: string;
  short_name: string;
  address: string;
  neighborhood: string;
  city: string;
  opening_hours: string;
  website: string | null;
};

export type RequestStatus = "active" | "closed" | "expired" | "hidden" | "anonymized";

export type DonationRequest = {
  id: string;
  blood_type: RequestBloodType;
  site_id: string;
  deadline: string;
  donors_needed: number;
  pledge_count: number;
  status: RequestStatus;
  created_at: string;
};

export type PrivateData = { patient_name: string; notes: string | null };

/** Cache tag for everything public about requests (board, details, stats). */
export const REQUESTS_TAG = "requests";

const REQUEST_COLUMNS =
  "id, blood_type, site_id, deadline, donors_needed, pledge_count, status, created_at";

/** Active collection sites (fixed list: Hemose and IHHS). */
export async function listSites(): Promise<Site[]> {
  "use cache";
  cacheLife("days");
  cacheTag("sites");

  const { data, error } = await createPublicClient()
    .from("collection_sites")
    .select("id, slug, name, short_name, address, neighborhood, city, opening_hours, website")
    .order("sort_order");
  if (error) throw new Error(`Failed to list sites: ${error.message}`);
  return data;
}

/**
 * Active requests, closest deadline first. Same for every visitor, so it is
 * cached and invalidated on every change. Requests past their deadline may
 * still show up here until the scheduled job expires them: filter by today's
 * date when displaying.
 */
export async function listActiveRequests(): Promise<DonationRequest[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag(REQUESTS_TAG);

  const { data, error } = await createPublicClient()
    .from("requests")
    .select(REQUEST_COLUMNS)
    .eq("status", "active")
    .order("deadline")
    .order("created_at");
  if (error) throw new Error(`Failed to list requests: ${error.message}`);
  return data as DonationRequest[];
}

/** An active request as a visitor sees it (also used for the link preview). */
export async function getPublicRequest(id: string): Promise<DonationRequest | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag(REQUESTS_TAG, `request:${id}`);

  const { data, error } = await createPublicClient()
    .from("requests")
    .select(REQUEST_COLUMNS)
    .eq("id", id)
    .eq("status", "active")
    .maybeSingle();
  if (error) throw new Error(`Failed to get request: ${error.message}`);
  return data as DonationRequest | null;
}

export type RequestForUser = {
  request: DonationRequest;
  privateData: PrivateData | null;
  isAuthor: boolean;
  /** Pledged to donate ("vou doar"). */
  hasPledged: boolean;
  /** Already reported this request. */
  hasReported: boolean;
};

/**
 * The request as the signed-in user sees it: RLS decides whether they see
 * non-active requests and the patient name (only the author and pledgers).
 * For visitors, the pledge and report queries come back empty.
 */
export const getRequestForUser = cache(async (id: string): Promise<RequestForUser | null> => {
  const supabase = await createClient();
  const [{ data: request }, { data: privateData }, { data: isAuthor }, { data: hasPledged }, { data: report }] =
    await Promise.all([
      supabase.from("requests").select(REQUEST_COLUMNS).eq("id", id).maybeSingle(),
      supabase.from("request_private").select("patient_name, notes").eq("request_id", id).maybeSingle(),
      supabase.rpc("is_request_author", { p_request: id }),
      supabase.rpc("has_pledged", { p_request: id }),
      supabase.from("reports").select("request_id").eq("request_id", id).maybeSingle(),
    ]);
  if (!request) return null;
  return {
    request: request as DonationRequest,
    privateData: privateData ?? null,
    isAuthor: isAuthor === true,
    hasPledged: hasPledged === true,
    hasReported: Boolean(report),
  };
});

/** The signed-in user's active request, if any (there can be only one). */
export async function myActiveRequest(): Promise<{ id: string } | null> {
  const supabase = await createClient();
  const { data } = await supabase.rpc("my_requests");
  const active = data?.find((r) => r.status === "active");
  return active ? { id: active.id } : null;
}

/** The signed-in user's blood type (only exists with health consent). */
export async function myBloodType(userId: string): Promise<BloodType | null> {
  const supabase = await createClient();
  const { data } = await supabase.from("profiles").select("blood_type").eq("id", userId).maybeSingle();
  return (data?.blood_type as BloodType | null) ?? null;
}

export type ImpactStats = {
  requests: number;
  active: number;
  fulfilled: number;
  pledges: number;
  by_blood_type: Record<string, number>;
  by_site: Record<string, number>;
};

/** Anonymous numbers for the /impacto page (includes already anonymized requests). */
export async function getImpactStats(): Promise<ImpactStats> {
  "use cache";
  cacheLife("hours");
  cacheTag(REQUESTS_TAG);

  const { data, error } = await createPublicClient().rpc("impact_stats");
  if (error) throw new Error(`Failed to get stats: ${error.message}`);
  return data as ImpactStats;
}

/** Translates database error codes (see the migration) into user-facing messages. */
export function requestErrorMessage(message: string, code?: string): string {
  if (code === "23505" || message.includes("ACTIVE_REQUEST_EXISTS")) {
    return "Você já tem um pedido ativo. Encerre-o antes de criar outro.";
  }
  const messages: Record<string, string> = {
    DEADLINE_IN_PAST: "O prazo não pode estar no passado.",
    DEADLINE_TOO_FAR: "O prazo pode ser de no máximo 30 dias a partir da criação do pedido.",
    AUTHORIZATION_REQUIRED: "Confirme que você tem autorização do paciente ou da família.",
    REGISTRATION_INCOMPLETE: "Conclua seu cadastro antes de continuar.",
    NOT_AUTHENTICATED: "Sua sessão expirou. Entre de novo.",
    INVALID_SITE: "Escolha um local de doação válido.",
    INVALID_BLOOD_TYPE: "Escolha um tipo sanguíneo válido.",
    REQUEST_NOT_FOUND: "Pedido não encontrado ou já encerrado.",
  };
  const key = Object.keys(messages).find((k) => message.includes(k));
  return key ? messages[key] : "Não foi possível salvar agora. Tente de novo.";
}
