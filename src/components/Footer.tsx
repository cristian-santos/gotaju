import Link from "next/link";
import { DropIcon } from "./icons";

const linkStyle = "transition-colors hover:text-primary";

export function Footer() {
  return (
    <footer className="mt-auto border-t border-border bg-surface">
      <div className="mx-auto grid max-w-5xl gap-8 px-4 py-10 text-sm text-muted md:grid-cols-[2fr_1fr_1fr]">
        <div className="flex flex-col gap-3">
          <p className="flex items-center gap-1.5 font-display text-lg font-extrabold text-foreground">
            <DropIcon className="h-6 w-6 text-primary" />
            Gotaju
          </p>
          <p className="max-w-sm">
            O Gotaju é independente e não tem vínculo com hemocentros. A triagem
            é feita no local de coleta.
          </p>
        </div>

        <nav aria-label="Navegação do rodapé">
          <ul className="flex flex-col gap-2">
            <li>
              <Link href="/" className={linkStyle}>
                Mural
              </Link>
            </li>
            <li>
              <Link href="/posso-doar" className={linkStyle}>
                Posso doar?
              </Link>
            </li>
            <li>
              <Link href="/impacto" className={linkStyle}>
                Impacto
              </Link>
            </li>
          </ul>
        </nav>

        <nav aria-label="Links legais">
          <ul className="flex flex-col gap-2">
            <li>
              <Link href="/privacidade" className={linkStyle}>
                Privacidade
              </Link>
            </li>
            <li>
              <Link href="/termos" className={linkStyle}>
                Termos de uso
              </Link>
            </li>
          </ul>
        </nav>
      </div>
      <p className="border-t border-border py-5 text-center text-xs text-muted">
        Projeto de estudo · © J2S Software
      </p>
    </footer>
  );
}
