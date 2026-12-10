import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Página não encontrada", robots: { index: false } };

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-4 py-12 text-center">
      <p className="text-6xl font-bold text-primary">404</p>
      <h1 className="text-2xl font-bold">Página não encontrada</h1>
      <p className="text-muted">
        O endereço pode estar errado, ou o pedido já foi encerrado e saiu do mural.
      </p>
      <Link
        href="/"
        className="btn btn-primary"
      >
        Ver o mural de pedidos
      </Link>
    </div>
  );
}
