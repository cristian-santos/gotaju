import { z } from "zod";
import { BLOOD_TYPES, REQUEST_BLOOD_TYPES } from "./blood";

// Error messages are user-facing, so they stay in Portuguese.

/** Safe internal path to return to after login (prevents redirecting to another site). */
export function safePath(value: unknown, fallback = "/"): string {
  if (typeof value !== "string") return fallback;
  if (!value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) {
    return fallback;
  }
  return value;
}

const captchaToken = z
  .string({ error: "Confirme que você não é um robô." })
  .min(1, { error: "Confirme que você não é um robô." });

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .pipe(z.email({ error: "Digite um e-mail válido." })),
  captchaToken,
});

const emptyToUndefined = (v: unknown) => (v === "" ? undefined : v);

const checked = (message: string) => z.literal("on", { error: message });

const optionalCity = z
  .string()
  .trim()
  .max(80, { error: "Município muito longo." })
  .optional()
  .transform((v) => (v ? v : null))
  .refine((v) => v === null || v.length >= 2, { error: "Município muito curto." });

const optionalBloodType = z.preprocess(emptyToUndefined, z.enum(BLOOD_TYPES).optional());
const optionalSex = z.preprocess(emptyToUndefined, z.enum(["M", "F"]).optional());

export const welcomeSchema = z
  .object({
    terms: checked("Você precisa aceitar os Termos de Uso e a Política de Privacidade."),
    adult: checked("O Gotaju é só para maiores de 18 anos."),
    city: optionalCity,
    healthConsent: z.literal("on").optional(),
    bloodType: optionalBloodType,
    sex: optionalSex,
  })
  .transform((data) => {
    // Without consent, health data is discarded (LGPD, art. 11, I).
    const consented = data.healthConsent === "on";
    return {
      city: data.city,
      consented,
      bloodType: consented ? (data.bloodType ?? null) : null,
      sex: consented ? (data.sex ?? null) : null,
    };
  });

/** Fields shared by creating and editing a request. */
export const requestSchema = z.object({
  bloodType: z.enum(REQUEST_BLOOD_TYPES, { error: "Escolha o tipo sanguíneo." }),
  siteId: z.uuid({ error: "Escolha o local de doação." }),
  deadline: z
    .string({ error: "Informe até quando precisa." })
    .regex(/^\d{4}-\d{2}-\d{2}$/, { error: "Informe até quando precisa." }),
  donorsNeeded: z.coerce
    .number({ error: "Informe quantos doadores são necessários." })
    .int({ error: "Use um número inteiro." })
    .min(1, { error: "Pelo menos 1 doador." })
    .max(50, { error: "No máximo 50 doadores." }),
  patientName: z
    .string({ error: "Informe o nome do paciente." })
    .trim()
    .min(3, { error: "Nome muito curto." })
    .max(120, { error: "Nome muito longo." }),
  notes: z
    .string()
    .trim()
    .max(500, { error: "Use no máximo 500 caracteres." })
    .optional()
    .transform((v) => v || null),
});

export const newRequestSchema = requestSchema.extend({
  authorization: checked("Confirme que você tem autorização do paciente ou da família."),
  captchaToken,
});

export type RequestData = z.infer<typeof requestSchema>;

/** Report reasons (same as the CHECK on the `reports` table) and their labels. */
export const REPORT_REASONS = {
  fake: "Pedido falso",
  blood_sale: "Venda ou pagamento por sangue",
  scam: "Golpe ou pedido de dinheiro",
  offensive: "Conteúdo ofensivo",
  duplicate: "Pedido duplicado",
  other: "Outro motivo",
} as const;

export type ReportReason = keyof typeof REPORT_REASONS;

export const reportSchema = z.object({
  reason: z.enum(Object.keys(REPORT_REASONS) as [ReportReason, ...ReportReason[]], {
    error: "Escolha um motivo.",
  }),
});

export const citySchema = z.object({ city: optionalCity });

/** Giving or updating health data consent on the profile. */
export const healthSchema = z.object({
  healthConsent: checked("Marque a autorização para guardar seus dados de saúde."),
  bloodType: optionalBloodType,
  sex: optionalSex,
});

export const donationSchema = z.object({
  donatedOn: z
    .string({ error: "Informe a data da doação." })
    .regex(/^\d{4}-\d{2}-\d{2}$/, { error: "Informe a data da doação." }),
});

/** Converts FormData into a plain object, ignoring file fields. */
export function readForm(formData: FormData): Record<string, string> {
  const data: Record<string, string> = {};
  for (const [key, value] of formData.entries()) {
    if (typeof value === "string") data[key] = value;
  }
  return data;
}

/** First error message of each field (form-level errors go under `form`). */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const issue of error.issues) {
    const field = String(issue.path[0] ?? "form");
    errors[field] ??= issue.message;
  }
  return errors;
}
