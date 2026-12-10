"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";

const links = [
  { href: "/", label: "Mural" },
  { href: "/posso-doar", label: "Posso doar?" },
  { href: "/impacto", label: "Impacto" },
];

type Variant = "desktop" | "mobile";

/**
 * Main navigation links, highlighting the current page.
 * usePathname suspends on routes with unknown params (cacheComponents), so the
 * fallback renders the same links without the highlight.
 */
export function NavLinks({ variant }: { variant: Variant }) {
  return (
    <Suspense fallback={<NavList variant={variant} pathname={null} />}>
      <CurrentNavList variant={variant} />
    </Suspense>
  );
}

function CurrentNavList({ variant }: { variant: Variant }) {
  return <NavList variant={variant} pathname={usePathname()} />;
}

function NavList({ variant, pathname }: { variant: Variant; pathname: string | null }) {
  return (
    <ul
      className={
        variant === "desktop"
          ? "flex gap-1 text-sm font-semibold"
          : "mx-auto flex max-w-5xl gap-1 px-2 pb-2 text-sm font-semibold"
      }
    >
      {links.map((link) => {
        const current =
          pathname !== null && (link.href === "/" ? pathname === "/" : pathname.startsWith(link.href));
        return (
          <li key={link.href} className={variant === "mobile" ? "flex-1" : undefined}>
            <Link
              href={link.href}
              aria-current={current ? "page" : undefined}
              className={`block rounded-full px-4 py-2 text-center transition-colors ${
                current
                  ? "bg-primary-soft text-primary"
                  : "text-muted hover:bg-primary-soft hover:text-foreground"
              }`}
            >
              {link.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
