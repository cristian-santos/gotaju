"use client";

import { useState } from "react";

/** Share on WhatsApp and copy the request link. */
export function ShareButtons({ url, text }: { url: string; text: string }) {
  const [copied, setCopied] = useState(false);
  const whatsapp = `https://wa.me/?text=${encodeURIComponent(`${text}\n${url}`)}`;

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      window.prompt("Copie o link:", url);
    }
  }

  return (
    <div className="flex flex-col gap-3 sm:flex-row">
      <a
        href={whatsapp}
        target="_blank"
        rel="noopener noreferrer"
        className="btn bg-[#1f7a43] text-white hover:bg-[#17603a]"
      >
        Compartilhar no WhatsApp
      </a>
      <button
        type="button"
        onClick={copy}
        className="btn btn-secondary"
      >
        <span aria-live="polite">{copied ? "Link copiado!" : "Copiar link"}</span>
      </button>
    </div>
  );
}
