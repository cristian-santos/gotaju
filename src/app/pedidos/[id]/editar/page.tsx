import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { z } from "zod";
import { RequestForm } from "@/components/RequestForm";
import { requireRegistration } from "@/lib/auth";
import { maxRequestDeadline, SERGIPE_TIME_ZONE, todaySergipe } from "@/lib/blood";
import { getRequestForUser, listSites } from "@/lib/requests";
import { closeRequest, updateRequest } from "../../actions";

export const metadata: Metadata = { title: "Editar pedido", robots: { index: false } };

export default function EditRequestPage({ params }: PageProps<"/pedidos/[id]/editar">) {
  return (
    <div className="mx-auto flex max-w-xl flex-col gap-6">
      <h1 className="text-3xl font-bold tracking-tight">Editar pedido</h1>
      <Suspense fallback={<div className="h-[40rem] card" />}>
        <EditRequestContent params={params} />
      </Suspense>
    </div>
  );
}

async function EditRequestContent({ params }: Pick<PageProps<"/pedidos/[id]/editar">, "params">) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();

  await requireRegistration(`/pedidos/${id}/editar`);
  const [data, sites] = await Promise.all([getRequestForUser(id), listSites()]);
  if (!data || !data.isAuthor) notFound();
  if (data.request.status !== "active") redirect(`/pedidos/${id}`);

  const { request, privateData } = data;
  // The deadline is limited to 30 days after creation (not after today).
  const createdOn = new Intl.DateTimeFormat("sv-SE", { timeZone: SERGIPE_TIME_ZONE }).format(
    new Date(request.created_at),
  );

  return (
    <div className="flex flex-col gap-8">
      <RequestForm
        mode="edit"
        action={updateRequest.bind(null, id)}
        sites={sites}
        minDeadline={todaySergipe()}
        maxDeadline={maxRequestDeadline(createdOn)}
        cancelHref={`/pedidos/${id}`}
        initialValues={{
          bloodType: request.blood_type,
          siteId: request.site_id,
          deadline: request.deadline,
          donorsNeeded: String(request.donors_needed),
          patientName: privateData?.patient_name ?? "",
          notes: privateData?.notes ?? "",
        }}
      />

      <section className="flex flex-col gap-3 card p-6">
        <h2 className="text-lg font-bold">Encerrar pedido</h2>
        <p className="text-muted">
          Conseguiu os doadores ou não precisa mais? Encerrar tira o pedido do mural. Não dá para
          reabrir.
        </p>
        <form action={closeRequest.bind(null, id)}>
          <button
            type="submit"
            className="btn btn-ghost"
          >
            Encerrar pedido
          </button>
        </form>
      </section>
    </div>
  );
}
