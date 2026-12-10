import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Geist_Mono, Nunito_Sans } from "next/font/google";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import "./globals.css";

// Titles: expressive and warm. Body: rounded and easy to read.
const heading = Bricolage_Grotesque({
  variable: "--font-heading",
  subsets: ["latin"],
});

const body = Nunito_Sans({
  variable: "--font-body",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  // Base for absolute URLs (WhatsApp link preview, canonical).
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  applicationName: "Gotaju",
  openGraph: { siteName: "Gotaju", locale: "pt_BR", type: "website" },
  title: {
    default: "Gotaju — Doação de sangue em Sergipe",
    template: "%s | Gotaju",
  },
  description:
    "Mural de pedidos de doação de sangue em Sergipe. Veja quem precisa, onde doar e receba um lembrete quando puder doar de novo.",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fff8f6" },
    { media: "(prefers-color-scheme: dark)", color: "#140e0f" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="pt-BR"
      className={`${heading.variable} ${body.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col font-sans">
        <a
          href="#conteudo"
          className="btn btn-primary btn-sm sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50"
        >
          Pular para o conteúdo
        </a>
        <p className="bg-primary-strong px-4 py-2 text-center text-xs font-semibold text-white dark:bg-primary-soft dark:text-primary-strong">
          Projeto de estudo em fase de demonstração. Em caso de urgência, procure
          diretamente o Hemose ou o IHHS.
        </p>
        <Header />
        <main id="conteudo" tabIndex={-1} className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 focus:outline-none">
          {children}
        </main>
        <Footer />
      </body>
    </html>
  );
}
