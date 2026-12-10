import Link from "next/link";
import { getUser } from "@/lib/auth";
import { signOut } from "@/lib/session-actions";

const buttonStyle =
  "rounded-full px-3 py-2 text-sm font-semibold text-foreground transition-colors hover:bg-primary-soft";

/** "Entrar" link (also the fallback while the session loads). */
export function LoginLink() {
  return (
    <Link href="/entrar" className={buttonStyle}>
      Entrar
    </Link>
  );
}

/** Reads the session: must be rendered inside a <Suspense>. */
export async function UserMenu() {
  const user = await getUser();
  if (!user) return <LoginLink />;

  return (
    <div className="flex items-center gap-1">
      <Link href="/perfil" className={buttonStyle} title={user.email ?? undefined}>
        Perfil
      </Link>
      <form action={signOut}>
        <button type="submit" className={buttonStyle}>
          Sair
        </button>
      </form>
    </div>
  );
}
