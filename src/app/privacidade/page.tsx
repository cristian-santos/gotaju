import type { Metadata } from "next";
import { TextPage } from "@/components/TextPage";
import { readContent } from "@/lib/content";

export const metadata: Metadata = {
  title: "Política de Privacidade",
  description: "Como o Gotaju trata seus dados pessoais, conforme a LGPD.",
};

export default async function PrivacyPage() {
  return <TextPage content={await readContent("privacy")} />;
}
