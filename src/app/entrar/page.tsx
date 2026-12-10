import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getUser } from "@/lib/auth";
import { safePath } from "@/lib/validation";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = { title: "Entrar" };

export default function LoginPage({ searchParams }: PageProps<"/entrar">) {
  return (
    <div className="mx-auto flex max-w-md flex-col gap-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Entrar</h1>
        <p className="mt-2 text-muted">
          Para pedir doação, confirmar que vai doar ou receber lembretes.
        </p>
      </div>
      <Suspense fallback={<div className="h-72 card" />}>
        <LoginContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function LoginContent({ searchParams }: Pick<PageProps<"/entrar">, "searchParams">) {
  const params = await searchParams;
  const next = safePath(params.proximo);

  // Signed-in users do not need to see the form.
  if (await getUser()) redirect(next);

  return <LoginForm next={next} linkError={params.erro === "link"} />;
}
