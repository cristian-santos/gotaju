import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { isRegistrationComplete, requireUser } from "@/lib/auth";
import { safePath } from "@/lib/validation";
import { WelcomeForm } from "./WelcomeForm";

export const metadata: Metadata = { title: "Boas-vindas", robots: { index: false } };

export default function WelcomePage({ searchParams }: PageProps<"/boas-vindas">) {
  return (
    <div className="mx-auto flex max-w-xl flex-col gap-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Boas-vindas ao Gotaju</h1>
        <p className="mt-2 text-muted">Antes de continuar, só mais um passo.</p>
      </div>
      <Suspense fallback={<div className="h-96 card" />}>
        <WelcomeContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function WelcomeContent({ searchParams }: Pick<PageProps<"/boas-vindas">, "searchParams">) {
  const next = safePath((await searchParams).proximo);
  const user = await requireUser("/boas-vindas");

  if (await isRegistrationComplete(user.id)) redirect(next);

  return <WelcomeForm next={next} />;
}
