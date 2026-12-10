import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { RequestForm } from "@/components/RequestForm";
import { requireRegistration } from "@/lib/auth";
import { maxRequestDeadline, todaySergipe } from "@/lib/blood";
import { listSites, myActiveRequest } from "@/lib/requests";
import { createRequest } from "../actions";

export const metadata: Metadata = { title: "Pedir doação", robots: { index: false } };

export default function NewRequestPage() {
  return (
    <div className="mx-auto flex max-w-xl flex-col gap-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Pedir doação</h1>
        <p className="mt-2 text-muted">
          O pedido fica no mural até o prazo ou até você encerrar. Cada conta pode ter um pedido
          ativo por vez.
        </p>
      </div>
      <Suspense fallback={<div className="h-[40rem] card" />}>
        <NewRequestContent />
      </Suspense>
    </div>
  );
}

async function NewRequestContent() {
  await requireRegistration("/pedidos/novo");

  const active = await myActiveRequest();
  if (active) {
    return (
      <div className="card p-6">
        <p className="font-semibold">Você já tem um pedido ativo.</p>
        <p className="mt-2 text-muted">
          Para criar outro, encerre o atual primeiro.
        </p>
        <Link
          href={`/pedidos/${active.id}`}
          className="mt-4 btn btn-primary"
        >
          Ver meu pedido
        </Link>
      </div>
    );
  }

  const sites = await listSites();
  const today = todaySergipe();

  return (
    <RequestForm
      mode="new"
      action={createRequest}
      sites={sites}
      minDeadline={today}
      maxDeadline={maxRequestDeadline(today)}
      cancelHref="/"
    />
  );
}
