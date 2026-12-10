import type { Metadata } from "next";
import Link from "next/link";
import { getImpactStats } from "@/lib/requests";
import { requestBloodTypeLabel, type RequestBloodType } from "@/lib/blood";

export const metadata: Metadata = {
  title: "Impacto",
  description: "Quantas pessoas o Gotaju já ajudou a encontrar doadores de sangue em Sergipe.",
};

const numberFormat = new Intl.NumberFormat("pt-BR");

function Highlight({ value, label }: { value: number; label: string }) {
  return (
    <div className="card p-5">
      <p className="text-3xl font-bold text-primary tabular-nums">{numberFormat.format(value)}</p>
      <p className="mt-1 text-sm text-muted">{label}</p>
    </div>
  );
}

function Ranking({ title, items }: { title: string; items: [string, number][] }) {
  if (items.length === 0) return null;
  return (
    <section className="flex flex-col gap-3 card p-6">
      <h2 className="text-lg font-bold">{title}</h2>
      <ol className="divide-y divide-border">
        {items.map(([name, count]) => (
          <li key={name} className="flex justify-between gap-4 py-2">
            <span>{name}</span>
            <span className="font-semibold tabular-nums">
              {numberFormat.format(count)} {count === 1 ? "pedido" : "pedidos"}
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}

const sortByCount = (record: Record<string, number>) =>
  Object.entries(record).sort((a, b) => b[1] - a[1]);

export default async function ImpactPage() {
  const stats = await getImpactStats();
  const byBloodType = sortByCount(stats.by_blood_type).map(
    ([type, count]) => [requestBloodTypeLabel(type as RequestBloodType), count] as [string, number],
  );
  const bySite = sortByCount(stats.by_site);
  const mostRequested = byBloodType[0]?.[0];

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Impacto</h1>
        <p className="mt-2 max-w-2xl text-muted">
          O que o Gotaju já ajudou a mobilizar em Sergipe. Os números são anônimos: pedidos antigos
          perdem o nome do paciente e do autor, e ficam só as contagens.
        </p>
      </div>

      {stats.requests === 0 ? (
        <div className="rounded-[1.5rem] border-2 border-dashed border-border bg-surface px-6 py-12 text-center text-muted">
          Ainda não há pedidos. Os números aparecem aqui assim que o mural começar a ser usado.
        </div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Highlight value={stats.requests} label="pedidos publicados" />
            <Highlight value={stats.pledges} label={'doadores mobilizados ("vou doar")'} />
            <Highlight value={stats.fulfilled} label="pedidos que atingiram a meta de doadores" />
            <Highlight value={stats.active} label="pedidos ativos agora" />
          </div>

          {mostRequested && (
            <p className="text-lg">
              O tipo mais pedido é <strong className="text-primary">{mostRequested}</strong>.
            </p>
          )}

          <div className="grid gap-4 md:grid-cols-2">
            <Ranking title="Pedidos por tipo sanguíneo" items={byBloodType} />
            <Ranking title="Pedidos por local de doação" items={bySite} />
          </div>
        </>
      )}

      <p className="text-sm text-muted">
        Pedidos removidos por denúncia não entram nestes números. &quot;Atingiram a meta&quot;
        significa que o número de pessoas que confirmaram &quot;vou doar&quot; chegou ao pedido; a
        doação em si acontece no hemocentro.{" "}
        <Link href="/" className="font-medium text-primary underline">
          Ver o mural
        </Link>
      </p>
    </div>
  );
}
