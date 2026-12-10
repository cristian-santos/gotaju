import type { Metadata } from "next";
import { TextPage } from "@/components/TextPage";
import { readContent } from "@/lib/content";

export const metadata: Metadata = {
  title: "Termos de Uso",
  description: "Regras de uso do Gotaju, o mural de doação de sangue de Sergipe.",
};

export default async function TermsPage() {
  return <TextPage content={await readContent("terms")} />;
}
