import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { BoardFilters, type BoardFilterValues } from "@/components/BoardFilters";
import { DropIcon, HeartIcon } from "@/components/icons";
import { RequestCard } from "@/components/RequestCard";
import { getUser } from "@/lib/auth";
import { servableRequestTypes, todaySergipe, type RequestBloodType } from "@/lib/blood";
import { getImpactStats, listActiveRequests, listSites, myBloodType } from "@/lib/requests";

export default function Home({ searchParams }: PageProps<"/">) {
  return (
    <div className="flex flex-col gap-12">
      <section className="relative overflow-hidden rounded-[2rem] border border-border bg-linear-to-br from-primary-soft via-primary-soft/60 to-surface px-6 py-10 md:px-12 md:py-14">
        <div className="relative z-10 max-w-xl">
          <p className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-surface/80 px-3 py-1 text-sm font-semibold text-primary">
            <HeartIcon className="size-4" />
            Doação de sangue em Sergipe
          </p>
          <h1 className="text-4xl leading-[1.05] font-extrabold text-primary-strong md:text-6xl">
            Uma gota pode salvar uma vida.
          </h1>
          <p className="mt-4 text-lg text-muted">
            Veja quem precisa de sangue em Sergipe e doe no Hemose ou no IHHS. Se
            alguém próximo de você precisa, publique um pedido.
          </p>
          <div className="mt-7 flex flex-col gap-3 sm:flex-row">
            <Link href="/pedidos/novo" className="btn btn-primary">
              Pedir doação
            </Link>
            <Link href="/posso-doar" className="btn btn-secondary">
              Posso doar?
            </Link>
          </div>
          <Suspense fallback={<div className="mt-6 h-6" />}>
            <HeroStats />
          </Suspense>
        </div>

        {/* Decorative drops. */}
        <div aria-hidden className="pointer-events-none absolute -right-10 -bottom-16 hidden text-primary md:block">
          <DropIcon className="h-80 w-80 rotate-12 opacity-90 drop-shadow-2xl" />
        </div>
        <div aria-hidden className="pointer-events-none absolute top-8 right-64 hidden text-primary/30 md:block">
          <DropIcon className="h-14 w-14 -rotate-12" />
        </div>
      </section>

      <section aria-labelledby="board-title" className="flex flex-col gap-5">
        <div>
          <h2 id="board-title" className="text-3xl font-extrabold">
            Pedidos ativos
          </h2>
          <p className="mt-1 text-muted">Escolha um pedido, confirme e doe no local indicado.</p>
        </div>
        <Suspense fallback={<BoardSkeleton />}>
          <Board searchParams={searchParams} />
        </Suspense>
      </section>
    </div>
  );
}

/** Anonymous numbers under the hero buttons. Optional: hidden while empty or on error. */
async function HeroStats() {
  // Read per request (from the cache), so the build doesn't depend on the database.
  await connection();
  const stats = await getImpactStats().catch(() => null);
  if (!stats || stats.requests === 0) return <div className="mt-6 h-6" />;
  return (
    <p className="mt-6 flex flex-wrap gap-x-5 gap-y-1 text-sm font-semibold text-foreground">
      <span className="flex items-center gap-1.5">
        <span className="size-2 rounded-full bg-primary" aria-hidden />
        {stats.active} {stats.active === 1 ? "pedido ativo" : "pedidos ativos"}
      </span>
      <span className="flex items-center gap-1.5">
        <span className="size-2 rounded-full bg-primary" aria-hidden />
        {stats.pledges} {stats.pledges === 1 ? "confirmação de doação" : "confirmações de doação"}
      </span>
    </p>
  );
}

function BoardSkeleton() {
  return (
    <div className="flex animate-pulse flex-col gap-5" aria-hidden>
      <div className="card h-20" />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="card h-48" />
        <div className="card h-48" />
      </div>
    </div>
  );
}

function param(value: string | string[] | undefined): string {
  return typeof value === "string" ? value : "";
}

async function Board({ searchParams }: Pick<PageProps<"/">, "searchParams">) {
  const params = await searchParams;
  const filters: BoardFilterValues = {
    local: param(params.local),
    tipo: param(params.tipo),
    compativeis: params.compativeis === "1",
  };

  const [sites, allRequests] = await Promise.all([listSites(), listActiveRequests()]);
  // "Today" must be computed per request, not frozen at prerender time.
  await connection();
  const today = todaySergipe();
  const siteById = new Map(sites.map((s) => [s.id, s]));
  const filteredSite = sites.find((s) => s.slug === filters.local);

  // "Compatíveis comigo" depends on the viewer's blood type.
  let servableTypes: RequestBloodType[] | null = null;
  let compatibleNotice: React.ReactNode = null;
  if (filters.compativeis) {
    const user = await getUser();
    const bloodType = user ? await myBloodType(user.id) : null;
    if (bloodType) {
      servableTypes = servableRequestTypes(bloodType);
    } else {
      compatibleNotice = user ? (
        <>
          Para filtrar pelos pedidos compatíveis, informe seu tipo sanguíneo no seu{" "}
          <Link href="/perfil#saude" className="font-medium text-primary underline">
            perfil
          </Link>
          .
        </>
      ) : (
        <>
          Para ver os pedidos compatíveis com você,{" "}
          <Link href="/entrar?proximo=%2F%3Fcompativeis%3D1" className="font-medium text-primary underline">
            entre
          </Link>{" "}
          e informe seu tipo sanguíneo.
        </>
      );
    }
  }

  const requests = allRequests.filter(
    (r) =>
      r.deadline >= today &&
      (!filteredSite || r.site_id === filteredSite.id) &&
      (!filters.tipo || r.blood_type === filters.tipo) &&
      (!servableTypes || servableTypes.includes(r.blood_type)),
  );
  const filtering = Boolean(filters.local || filters.tipo || servableTypes);

  return (
    <div className="flex flex-col gap-5">
      {params.conta === "excluida" && (
        <p role="status" className="notice font-medium">
          Sua conta foi excluída. Obrigado por ter feito parte do Gotaju.
        </p>
      )}

      {params.denuncia === "recebida" && (
        <p role="status" className="notice font-medium">
          Denúncia recebida. Obrigado por ajudar a manter o mural confiável.
        </p>
      )}

      <BoardFilters sites={sites} filters={filters} />

      {compatibleNotice && (
        <p role="status" className="notice">
          {compatibleNotice}
        </p>
      )}

      {requests.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-[1.5rem] border-2 border-dashed border-border bg-surface px-6 py-14 text-center">
          <DropIcon className="h-12 w-12 text-primary/40" />
          <p className="font-display text-lg font-bold">
            {filtering ? "Nenhum pedido com esses filtros." : "Nenhum pedido por enquanto."}
          </p>
          <p className="max-w-sm text-sm text-muted">
            {filtering
              ? "Tente mudar o local ou o tipo sanguíneo."
              : "Se alguém próximo de você precisa de sangue, publique um pedido e compartilhe."}
          </p>
          {!filtering && (
            <Link href="/pedidos/novo" className="btn btn-primary btn-sm mt-2">
              Pedir doação
            </Link>
          )}
        </div>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {requests.map((r) => (
            <RequestCard
              key={r.id}
              request={r}
              siteName={siteById.get(r.site_id)?.short_name ?? "local de coleta"}
              today={today}
            />
          ))}
        </ul>
      )}
    </div>
  );
}
