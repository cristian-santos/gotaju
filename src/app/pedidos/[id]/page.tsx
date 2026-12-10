import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { z } from "zod";
import { ArrowLeftIcon, ClockIcon, PinIcon, UsersIcon } from "@/components/icons";
import { BloodTypeBadge, PledgeBar, pledgeText } from "@/components/RequestCard";
import { ShareButtons } from "@/components/ShareButtons";
import { getUser } from "@/lib/auth";
import { requestBloodTypeLabel, todaySergipe } from "@/lib/blood";
import { deadlineText, longDate } from "@/lib/format";
import { getPublicRequest, getRequestForUser, listSites } from "@/lib/requests";
import { REPORT_REASONS } from "@/lib/validation";
import { cancelPledge, pledge, reportRequest } from "../actions";

const isValidId = (id: string) => z.uuid().safeParse(id).success;

export async function generateMetadata({ params }: PageProps<"/pedidos/[id]">): Promise<Metadata> {
  const { id } = await params;
  const request = isValidId(id) ? await getPublicRequest(id) : null;
  if (!request) return { title: "Pedido de doação", robots: { index: false } };

  const sites = await listSites();
  const siteName = sites.find((s) => s.id === request.site_id)?.short_name ?? "Sergipe";
  const type = requestBloodTypeLabel(request.blood_type);
  const title = `Precisa-se de sangue ${type} no ${siteName}`;
  const description = `Doe até ${longDate(request.deadline)}. ${pledgeText(
    request.pledge_count,
    request.donors_needed,
  )}. Toda doação ajuda.`;

  return {
    title,
    description,
    openGraph: { title, description, type: "website", locale: "pt_BR" },
  };
}

export default function RequestPage({ params, searchParams }: PageProps<"/pedidos/[id]">) {
  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-6">
      <Link
        href="/"
        className="flex items-center gap-1.5 self-start text-sm font-semibold text-muted transition-colors hover:text-primary"
      >
        <ArrowLeftIcon />
        Voltar ao mural
      </Link>
      <Suspense fallback={<div className="card h-96 animate-pulse" />}>
        <RequestDetails params={params} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

/** Keys are the URL query params (kept in Portuguese). */
const NOTICES: Record<string, string> = {
  criado: "Pedido publicado! Compartilhe o link para alcançar mais doadores.",
  encerrado: "Pedido encerrado. Ele não aparece mais no mural.",
  confirmado: "Obrigado! Agora você vê o nome do paciente para informar no hemocentro.",
  cancelado: "Confirmação cancelada.",
};

/** Keys are the values of the `erro` URL query param. */
const ERRORS: Record<string, string> = {
  encerrar: "Não foi possível encerrar o pedido. Tente de novo.",
  confirmar: "Não foi possível confirmar. O pedido pode ter sido encerrado.",
  cancelar: "Não foi possível cancelar a confirmação. Tente de novo.",
  denunciar: "Não foi possível enviar a denúncia. Tente de novo.",
  motivo: "Escolha o motivo da denúncia.",
};

async function RequestDetails({
  params,
  searchParams,
}: Pick<PageProps<"/pedidos/[id]">, "params" | "searchParams">) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  if (!isValidId(id)) notFound();

  const [data, sites, user] = await Promise.all([getRequestForUser(id), listSites(), getUser()]);
  if (!data) notFound();

  const { request, privateData, isAuthor, hasPledged, hasReported } = data;
  const error = typeof query.erro === "string" ? ERRORS[query.erro] : undefined;
  const site = sites.find((s) => s.id === request.site_id);
  const today = todaySergipe();
  const active = request.status === "active";
  const notice = Object.keys(NOTICES).find((key) => query[key] === "1");
  const type = requestBloodTypeLabel(request.blood_type);
  const url = `${process.env.NEXT_PUBLIC_SITE_URL}/pedidos/${request.id}`;

  return (
    <article className="flex flex-col gap-6">
      {notice && (
        <p role="status" className="notice font-medium">
          {NOTICES[notice]}
        </p>
      )}
      {error && (
        <p role="alert" className="notice">
          {error}
        </p>
      )}

      <header className="flex flex-col items-start gap-5 rounded-[2rem] border border-border bg-linear-to-br from-primary-soft to-surface p-6 sm:flex-row sm:items-center md:p-8">
        <BloodTypeBadge type={request.blood_type} large />
        <div>
          <h1 className="text-3xl font-extrabold text-primary-strong md:text-4xl">
            {request.blood_type === "ANY"
              ? "Precisa-se de sangue de qualquer tipo"
              : `Precisa-se de sangue ${type}`}
          </h1>
          <p className="mt-2 flex items-center gap-1.5 text-muted">
            <ClockIcon />
            {active ? (
              <>Doe {deadlineText(request.deadline, today)} ({longDate(request.deadline)})</>
            ) : (
              <>Este pedido não está mais ativo.</>
            )}
          </p>
        </div>
      </header>

      <section className="card flex flex-col gap-5 p-6">
        <div className="flex flex-col gap-2">
          <p className="flex items-center gap-1.5 font-bold">
            <UsersIcon className="size-5 text-primary" />
            {pledgeText(request.pledge_count, request.donors_needed)}
          </p>
          <PledgeBar pledged={request.pledge_count} needed={request.donors_needed} />
        </div>
        {site && (
          <div className="flex gap-3 border-t border-border pt-5">
            <PinIcon className="mt-0.5 size-5 text-primary" />
            <div className="flex flex-col gap-1">
              <h2 className="text-lg font-bold">{site.name}</h2>
              <p className="text-muted">
                {site.address} — {site.neighborhood}, {site.city}
              </p>
              <p className="text-sm text-muted">{site.opening_hours}</p>
            </div>
          </div>
        )}
        <p className="rounded-2xl bg-background px-4 py-3 text-sm text-muted">
          Leve um documento com foto. A triagem é feita no local; nem todo mundo pode doar.{" "}
          <Link href="/posso-doar" className="font-medium text-primary underline">
            Posso doar?
          </Link>
        </p>
      </section>

      {privateData && (
        <section className="rounded-[1.5rem] border-2 border-primary bg-primary-soft p-6">
          <h2 className="text-sm font-semibold tracking-wide text-muted uppercase">
            Para informar no hemocentro
          </h2>
          <p className="mt-2 text-lg font-semibold">{privateData.patient_name}</p>
          {privateData.notes && <p className="mt-2 whitespace-pre-line">{privateData.notes}</p>}
          <p className="mt-3 text-xs text-muted">
            {isAuthor
              ? "Só você e quem confirmar que vai doar veem estes dados."
              : "Informe este nome na recepção para a doação ir para o paciente. Não compartilhe."}
          </p>
        </section>
      )}

      {/* "Vou doar": only for people other than the author. */}
      {!isAuthor && active && !hasPledged && (
        <section className="card flex flex-col gap-3 border-2 border-primary/40 p-6">
          <h2 className="text-2xl font-extrabold">Pode doar?</h2>
          <p className="text-muted">
            Confirme para avisar a família e ver o nome do paciente, que você informa na recepção do
            hemocentro.
          </p>
          {user ? (
            <form action={pledge.bind(null, request.id)}>
              <button type="submit" className="btn btn-primary w-full sm:w-auto">
                Vou doar
              </button>
            </form>
          ) : (
            <Link
              href={`/entrar?proximo=${encodeURIComponent(`/pedidos/${request.id}`)}`}
              className="btn btn-primary self-start"
            >
              Entrar para confirmar
            </Link>
          )}
        </section>
      )}

      {hasPledged && (
        <section className="card flex flex-col gap-2 p-6">
          <p className="font-semibold">Você confirmou que vai doar.</p>
          {active && (
            <>
              <p className="text-sm text-muted">
                Não vai conseguir? Cancele para a família saber quantos doadores ainda faltam.
              </p>
              <form action={cancelPledge.bind(null, request.id)}>
                <button type="submit" className="btn btn-secondary btn-sm">
                  Cancelar confirmação
                </button>
              </form>
            </>
          )}
        </section>
      )}

      {isAuthor && active && (
        <Link
          href={`/pedidos/${request.id}/editar`}
          className="btn btn-secondary self-start"
        >
          Editar ou encerrar pedido
        </Link>
      )}

      {active && (
        <section className="flex flex-col gap-3">
          <h2 className="text-xl font-extrabold">Ajude a espalhar</h2>
          <ShareButtons
            url={url}
            text={`Precisa-se de sangue ${type} no ${site?.short_name ?? "hemocentro"}. Você pode doar?`}
          />
        </section>
      )}

      {!isAuthor && active && (
        <details id="denunciar" className="card p-4 text-sm" open={query.erro === "motivo"}>
          <summary className="cursor-pointer font-medium text-muted">Denunciar este pedido</summary>
          {hasReported ? (
            <p className="mt-3 text-muted">Você já denunciou este pedido. Obrigado por avisar.</p>
          ) : user ? (
            <form action={reportRequest.bind(null, request.id)} className="mt-3 flex flex-col gap-3">
              <fieldset className="flex flex-col gap-2">
                <legend className="mb-1 text-muted">
                  Pedidos com várias denúncias saem do mural automaticamente. Qual o problema?
                </legend>
                {Object.entries(REPORT_REASONS).map(([value, label]) => (
                  <label key={value} className="flex items-center gap-2">
                    <input type="radio" name="reason" value={value} required className="size-4 accent-primary" />
                    {label}
                  </label>
                ))}
              </fieldset>
              <button type="submit" className="btn btn-ghost btn-sm self-start">
                Enviar denúncia
              </button>
            </form>
          ) : (
            <p className="mt-3 text-muted">
              <Link
                href={`/entrar?proximo=${encodeURIComponent(`/pedidos/${request.id}`)}`}
                className="font-medium text-primary underline"
              >
                Entre
              </Link>{" "}
              para denunciar.
            </p>
          )}
        </details>
      )}
    </article>
  );
}
