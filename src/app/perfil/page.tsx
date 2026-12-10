import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { requireRegistration } from "@/lib/auth";
import {
  addDays,
  BLOOD_TYPES,
  requestBloodTypeLabel,
  todaySergipe,
  type RequestBloodType,
} from "@/lib/blood";
import { daysBetween, longDate, shortDate } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import {
  addDonation,
  deleteAccount,
  deleteDonation,
  revokeHealthConsent,
  saveCity,
  saveHealthData,
  toggleReminder,
} from "./actions";

export const metadata: Metadata = { title: "Meu perfil", robots: { index: false } };

/** Keys are the values of the `ok` URL query param. */
const NOTICES: Record<string, string> = {
  dados: "Dados salvos.",
  saude: "Dados de saúde salvos.",
  revogado: "Consentimento revogado. Seu tipo sanguíneo, sexo e doações foram apagados.",
  "lembrete-on": "Lembrete ligado. Avisaremos por e-mail quando você puder doar de novo.",
  "lembrete-off": "Lembrete desligado.",
  doacao: "Doação registrada. Obrigado!",
  "doacao-apagada": "Doação apagada.",
};

/** Keys are the values of the `erro` URL query param. */
const ERRORS: Record<string, string> = {
  municipio: "Município inválido.",
  consentimento: "Marque a autorização para guardar seus dados de saúde.",
  salvar: "Não foi possível salvar agora. Tente de novo.",
  lembrete: "Para ligar o lembrete, informe seu sexo nos dados de saúde.",
  data: "Informe a data da doação.",
  "doacao-repetida": "Essa doação já está registrada.",
  "sem-consentimento": "Para registrar doações, autorize os dados de saúde.",
  "sem-sexo": "Para registrar doações, informe seu sexo nos dados de saúde.",
  "data-futura": "A data da doação não pode estar no futuro.",
  "data-antiga": "Registre só doações dos últimos 12 meses.",
  confirmacao: 'Digite EXCLUIR para confirmar a exclusão da conta.',
  excluir: "Não foi possível excluir a conta agora. Tente de novo.",
};

export default function ProfilePage({ searchParams }: PageProps<"/perfil">) {
  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-6">
      <h1 className="text-3xl font-bold tracking-tight">Meu perfil</h1>
      <Suspense fallback={<div className="h-[40rem] card" />}>
        <ProfileContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

const cardStyle = "flex scroll-mt-6 flex-col gap-4 card p-6";
const fieldStyle =
  "field";
const primaryButton =
  "self-start btn btn-primary btn-sm";
const secondaryButton =
  "self-start btn btn-secondary btn-sm";

const REQUEST_STATUS_LABELS: Record<string, string> = {
  active: "ativo",
  closed: "encerrado",
  expired: "expirado",
  hidden: "oculto por denúncias",
  anonymized: "arquivado",
};

async function ProfileContent({ searchParams }: Pick<PageProps<"/perfil">, "searchParams">) {
  const params = await searchParams;
  const user = await requireRegistration("/perfil");
  const supabase = await createClient();

  const [{ data: profile }, { data: donations }, { data: requests }, { data: pledges }] =
    await Promise.all([
      supabase.from("profiles").select("*").eq("id", user.id).single(),
      supabase
        .from("donations")
        .select("id, donated_on, next_eligible_on")
        .order("donated_on", { ascending: false }),
      supabase.rpc("my_requests"),
      supabase
        .from("pledges")
        .select("request_id, requests(id, blood_type, deadline, status)")
        .order("created_at", { ascending: false }),
    ]);

  if (!profile) throw new Error("Profile not found.");

  const today = todaySergipe();
  const consented = Boolean(profile.health_consent_at);
  const latest = donations?.[0];
  const notice = typeof params.ok === "string" ? NOTICES[params.ok] : undefined;
  const error = typeof params.erro === "string" ? ERRORS[params.erro] : undefined;

  return (
    <div className="flex flex-col gap-6">
      {notice && (
        <p role="status" className="notice font-medium">
          {notice}
        </p>
      )}
      {error && (
        <p role="alert" className="notice">
          {error}
        </p>
      )}

      {/* Account data */}
      <section id="dados" className={cardStyle}>
        <h2 className="text-lg font-bold">Conta</h2>
        <p>
          <span className="text-muted">E-mail:</span> {user.email}
        </p>
        <form action={saveCity} className="flex flex-col gap-2 sm:flex-row sm:items-end">
          <div className="flex flex-1 flex-col gap-1">
            <label htmlFor="city" className="font-medium">
              Município onde mora
            </label>
            <input
              id="city"
              name="city"
              defaultValue={profile.city ?? ""}
              maxLength={80}
              autoComplete="address-level2"
              className={fieldStyle}
            />
          </div>
          <button type="submit" className={secondaryButton}>
            Salvar
          </button>
        </form>
      </section>

      {/* Health data */}
      <section id="saude" className={cardStyle}>
        <h2 className="text-lg font-bold">Dados de saúde</h2>
        <p className="text-sm text-muted">
          Usados só para mostrar pedidos compatíveis com você e calcular quando você pode doar de
          novo. Guardamos apenas com a sua autorização.
        </p>
        <form action={saveHealthData} className="flex flex-col gap-4">
          <label className="flex items-start gap-3">
            <input
              type="checkbox"
              name="healthConsent"
              defaultChecked={consented}
              required
              className="mt-1 size-5 accent-primary"
            />
            <span>Autorizo o Gotaju a guardar meu tipo sanguíneo, sexo e datas de doação.</span>
          </label>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1">
              <label htmlFor="bloodType" className="font-medium">
                Tipo sanguíneo
              </label>
              <select
                id="bloodType"
                name="bloodType"
                defaultValue={profile.blood_type ?? ""}
                className={fieldStyle}
              >
                <option value="">Não sei / prefiro não dizer</option>
                {BLOOD_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
            <fieldset className="flex flex-col gap-1">
              <legend className="font-medium">Sexo</legend>
              <div className="flex gap-4 py-2">
                {(
                  [
                    ["F", "Feminino"],
                    ["M", "Masculino"],
                  ] as const
                ).map(([value, label]) => (
                  <label key={value} className="flex items-center gap-2">
                    <input
                      type="radio"
                      name="sex"
                      value={value}
                      defaultChecked={profile.sex === value}
                      className="size-4 accent-primary"
                    />
                    {label}
                  </label>
                ))}
              </div>
            </fieldset>
          </div>
          <button type="submit" className={primaryButton}>
            Salvar dados de saúde
          </button>
        </form>

        {consented && (
          <form action={revokeHealthConsent} className="border-t border-border pt-4">
            <p className="mb-2 text-sm text-muted">
              Revogar apaga seu tipo sanguíneo, sexo e todas as doações registradas, e desliga o
              lembrete.
            </p>
            <button type="submit" className="text-sm font-semibold text-primary underline">
              Revogar autorização e apagar dados de saúde
            </button>
          </form>
        )}
      </section>

      {/* Reminder */}
      <section id="lembrete" className={cardStyle}>
        <h2 className="text-lg font-bold">Lembrete por e-mail</h2>
        <p className="text-muted">
          {profile.reminder_enabled
            ? "Ligado: avisamos quando passar o intervalo desde a sua última doação registrada."
            : "Desligado. Ligue para receber um e-mail quando puder doar de novo."}
        </p>
        {consented && profile.sex ? (
          <form action={toggleReminder.bind(null, !profile.reminder_enabled)}>
            <button type="submit" className={profile.reminder_enabled ? secondaryButton : primaryButton}>
              {profile.reminder_enabled ? "Desligar lembrete" : "Ligar lembrete"}
            </button>
          </form>
        ) : (
          <p className="text-sm text-muted">
            Para usar o lembrete, autorize os dados de saúde e informe seu sexo acima.
          </p>
        )}
      </section>

      {/* Donations */}
      <section id="doacoes" className={cardStyle}>
        <h2 className="text-lg font-bold">Minhas doações</h2>
        {latest && (
          <p className="notice">
            {latest.next_eligible_on <= today ? (
              <strong>Você já pode doar de novo.</strong>
            ) : (
              <>
                Você poderá doar de novo a partir de{" "}
                <strong>{longDate(latest.next_eligible_on)}</strong> (
                {daysBetween(today, latest.next_eligible_on)} dias).
              </>
            )}
          </p>
        )}
        {consented && profile.sex ? (
          <form action={addDonation} className="flex flex-col gap-2 sm:flex-row sm:items-end">
            <div className="flex flex-col gap-1">
              <label htmlFor="donatedOn" className="font-medium">
                Doei em…
              </label>
              <input
                id="donatedOn"
                name="donatedOn"
                type="date"
                required
                max={today}
                min={addDays(today, -365)}
                defaultValue={today}
                className={fieldStyle}
              />
            </div>
            <button type="submit" className={primaryButton}>
              Registrar doação
            </button>
          </form>
        ) : (
          <p className="text-sm text-muted">
            Para registrar doações, autorize os dados de saúde e informe seu sexo acima.
          </p>
        )}
        {donations && donations.length > 0 && (
          <ul className="divide-y divide-border">
            {donations.map((d) => (
              <li key={d.id} className="flex items-center justify-between gap-3 py-2">
                <span>
                  {longDate(d.donated_on)}
                  <span className="block text-xs text-muted">
                    apto a partir de {shortDate(d.next_eligible_on)}
                  </span>
                </span>
                <form action={deleteDonation.bind(null, d.id)}>
                  <button type="submit" className="text-sm text-muted underline hover:text-primary">
                    Apagar
                  </button>
                </form>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Requests */}
      <section id="pedidos" className={cardStyle}>
        <h2 className="text-lg font-bold">Meus pedidos</h2>
        {requests && requests.length > 0 ? (
          <ul className="divide-y divide-border">
            {requests.map((r) => (
              <li key={r.id} className="flex items-center justify-between gap-3 py-2">
                <span>
                  {requestBloodTypeLabel(r.blood_type as RequestBloodType)} · até {shortDate(r.deadline)}
                  <span className="block text-xs text-muted">
                    {REQUEST_STATUS_LABELS[r.status] ?? r.status} · {r.pledge_count} de{" "}
                    {r.donors_needed} confirmados
                  </span>
                </span>
                {r.status === "active" && (
                  <Link href={`/pedidos/${r.id}`} className="text-sm font-medium text-primary underline">
                    Ver
                  </Link>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-muted">
            Você ainda não fez pedidos.{" "}
            <Link href="/pedidos/novo" className="font-medium text-primary underline">
              Pedir doação
            </Link>
          </p>
        )}

        <h3 className="mt-2 font-semibold">Pedidos em que vou doar</h3>
        {pledges && pledges.length > 0 ? (
          <ul className="divide-y divide-border">
            {pledges.map(({ request_id, requests: r }) => (
              <li key={request_id} className="flex items-center justify-between gap-3 py-2">
                <span>
                  {r ? `${requestBloodTypeLabel(r.blood_type as RequestBloodType)} · até ${shortDate(r.deadline)}` : "Pedido"}
                  {r && r.status !== "active" && (
                    <span className="block text-xs text-muted">{REQUEST_STATUS_LABELS[r.status] ?? r.status}</span>
                  )}
                </span>
                <Link href={`/pedidos/${request_id}`} className="text-sm font-medium text-primary underline">
                  Ver
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-muted">Nenhum por enquanto.</p>
        )}
      </section>

      {/* Delete account */}
      <section id="excluir" className={`${cardStyle} border-primary`}>
        <h2 className="text-lg font-bold">Excluir conta</h2>
        <p className="text-muted">
          Apaga seu perfil, doações, confirmações e denúncias. Seu pedido ativo é encerrado e o nome
          do paciente é apagado. Não dá para desfazer.
        </p>
        <form action={deleteAccount} className="flex flex-col gap-2 sm:flex-row sm:items-end">
          <div className="flex flex-col gap-1">
            <label htmlFor="confirmation" className="text-sm font-medium">
              Digite EXCLUIR para confirmar
            </label>
            <input id="confirmation" name="confirmation" autoComplete="off" required className={fieldStyle} />
          </div>
          <button
            type="submit"
            className="self-start btn btn-ghost btn-sm"
          >
            Excluir minha conta
          </button>
        </form>
      </section>
    </div>
  );
}
