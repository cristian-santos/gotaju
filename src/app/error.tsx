"use client";

import Link from "next/link";
import { useEffect } from "react";

/** Unexpected error in a page (header and footer keep working). */
export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-4 py-12 text-center">
      <p className="text-6xl font-bold text-primary">Ops</p>
      <h1 className="text-2xl font-bold">Algo deu errado</h1>
      <p className="text-muted">
        Não foi possível carregar esta página agora. Tente de novo em instantes.
      </p>
      <div className="flex flex-col gap-3 sm:flex-row">
        <button
          type="button"
          onClick={() => retry()}
          className="btn btn-primary"
        >
          Tentar de novo
        </button>
        <Link
          href="/"
          className="btn btn-secondary"
        >
          Ir para o mural
        </Link>
      </div>
    </div>
  );
}
