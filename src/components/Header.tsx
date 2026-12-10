import Link from "next/link";
import { Suspense } from "react";
import { LoginLink, UserMenu } from "./UserMenu";
import { Logo } from "./Logo";
import { NavLinks } from "./NavLinks";

export function Header() {
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-2 px-3 py-3 sm:gap-4 sm:px-4">
        <Logo />

        <nav aria-label="Principal" className="hidden md:block">
          <NavLinks variant="desktop" />
        </nav>

        <div className="flex items-center gap-1 sm:gap-2">
          <Suspense fallback={<LoginLink />}>
            <UserMenu />
          </Suspense>
          <Link href="/pedidos/novo" aria-label="Pedir doação" className="btn btn-primary btn-sm">
            <span className="sm:hidden">Pedir</span>
            <span className="hidden sm:inline">Pedir doação</span>
          </Link>
        </div>
      </div>

      {/* Mobile navigation: a row below the top bar, no menu JavaScript. */}
      <nav aria-label="Principal (celular)" className="md:hidden">
        <NavLinks variant="mobile" />
      </nav>
    </header>
  );
}
