import Link from "next/link";
import { DropIcon } from "./icons";

/** Drop with a highlight + name. */
export function Logo() {
  return (
    <Link
      href="/"
      className="group flex items-center gap-1.5 font-display text-2xl font-extrabold tracking-tight text-foreground"
      aria-label="Gotaju — página inicial"
    >
      <span className="text-primary transition-transform group-hover:-rotate-6">
        <DropIcon className="h-8 w-8" />
      </span>
      <span>
        Gota<span className="text-primary">ju</span>
      </span>
    </Link>
  );
}
