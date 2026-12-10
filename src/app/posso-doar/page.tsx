import type { Metadata } from "next";
import Link from "next/link";
import { TextPage } from "@/components/TextPage";
import { readContent } from "@/lib/content";
import { listSites } from "@/lib/requests";

export const metadata: Metadata = {
  title: "Posso doar?",
  description:
    "Requisitos para doar sangue, intervalo entre doações e onde doar em Sergipe (Hemose e IHHS).",
};

export default async function CanIDonatePage() {
  const [content, sites] = await Promise.all([readContent("can-i-donate"), listSites()]);

  return (
    <TextPage content={content}>
      <section aria-labelledby="where-to-donate" className="flex flex-col gap-4">
        <h2 id="where-to-donate" className="text-xl font-bold">
          Onde doar em Sergipe
        </h2>
        <ul className="grid gap-4 sm:grid-cols-2">
          {sites.map((s) => (
            <li key={s.id} className="card p-5">
              <p className="font-semibold">{s.name}</p>
              <p className="mt-1 text-sm text-muted">
                {s.address} — {s.neighborhood}, {s.city}
              </p>
              <p className="mt-2 text-sm">{s.opening_hours}</p>
            </li>
          ))}
        </ul>
        <Link
          href="/"
          className="self-start btn btn-primary"
        >
          Ver quem está precisando
        </Link>
      </section>
    </TextPage>
  );
}
