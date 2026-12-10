import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { verifyUnsubscribeToken } from "@/lib/unsubscribe";
import { disableReminder } from "./actions";

export const metadata: Metadata = { title: "Desligar lembretes", robots: { index: false } };

export default function UnsubscribePage({ searchParams }: PageProps<"/descadastrar">) {
  return (
    <div className="mx-auto flex max-w-md flex-col gap-6">
      <h1 className="text-3xl font-bold tracking-tight">Lembretes de doação</h1>
      <Suspense fallback={<div className="h-40 card" />}>
        <UnsubscribeContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

const boxStyle = "flex flex-col gap-4 card p-6";

async function UnsubscribeContent({ searchParams }: Pick<PageProps<"/descadastrar">, "searchParams">) {
  const params = await searchParams;

  if (params.ok === "1") {
    return (
      <div role="status" className={boxStyle}>
        <p className="font-semibold">Pronto, você não vai mais receber lembretes.</p>
        <p className="text-muted">
          Se mudar de ideia, ligue de novo no seu{" "}
          <Link href="/perfil" className="font-medium text-primary underline">
            perfil
          </Link>
          .
        </p>
      </div>
    );
  }

  // Requires a confirmation click (not just opening the link), because some
  // email providers open links automatically for security checks.
  const token = typeof params.token === "string" ? params.token : "";
  if (!verifyUnsubscribeToken(token)) {
    return (
      <div role="alert" className={boxStyle}>
        <p className="font-semibold">Link inválido.</p>
        <p className="text-muted">
          Você pode desligar os lembretes no seu{" "}
          <Link href="/perfil" className="font-medium text-primary underline">
            perfil
          </Link>
          .
        </p>
      </div>
    );
  }

  return (
    <form action={disableReminder} className={boxStyle}>
      <input type="hidden" name="token" value={token} />
      <p>Quer parar de receber o e-mail avisando quando você pode doar de novo?</p>
      {params.erro === "1" && (
        <p role="alert" className="text-sm text-primary">
          Não foi possível salvar agora. Tente de novo.
        </p>
      )}
      <button
        type="submit"
        className="btn btn-primary"
      >
        Desligar lembretes
      </button>
    </form>
  );
}
