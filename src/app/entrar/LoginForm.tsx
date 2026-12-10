"use client";

import { useActionState } from "react";
import { Turnstile } from "@/components/Turnstile";
import { sendLoginLink, type LoginState } from "./actions";

export function LoginForm({ next, linkError }: { next: string; linkError: boolean }) {
  const [state, action, sending] = useActionState<LoginState, FormData>(sendLoginLink, {
    status: "idle",
  });

  if (state.status === "sent") {
    return (
      <div role="status" className="card p-6">
        <h2 className="text-xl font-bold">Confira seu e-mail</h2>
        <p className="mt-2 text-muted">
          Enviamos um link de entrada para <strong className="text-foreground">{state.email}</strong>.
          Ele vale por 1 hora e pode ser aberto em qualquer aparelho.
        </p>
        <p className="mt-2 text-sm text-muted">
          Não chegou? Veja a caixa de spam ou recarregue esta página para tentar de novo.
        </p>
      </div>
    );
  }

  const errors = state.status === "error" ? state.errors : {};

  return (
    <form action={action} className="flex flex-col gap-4 card p-6" noValidate>
      {linkError && state.status === "idle" && (
        <p role="alert" className="notice">
          Esse link de entrada é inválido ou já expirou. Peça um novo abaixo.
        </p>
      )}

      <input type="hidden" name="next" value={next} />

      <div className="flex flex-col gap-1">
        <label htmlFor="email" className="font-medium">
          E-mail
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          inputMode="email"
          required
          defaultValue={state.status === "error" ? state.email : ""}
          aria-invalid={Boolean(errors.email)}
          aria-describedby={errors.email ? "error-email" : undefined}
          className="field"
        />
        {errors.email && (
          <p id="error-email" className="text-sm text-primary">
            {errors.email}
          </p>
        )}
      </div>

      {/* Each captcha token is single-use: remount on every attempt. */}
      <Turnstile key={state.status === "error" ? state.attempt : 0} />
      {errors.captchaToken && <p className="text-sm text-primary">{errors.captchaToken}</p>}

      {errors.form && (
        <p role="alert" className="text-sm text-primary">
          {errors.form}
        </p>
      )}

      <button
        type="submit"
        disabled={sending}
        className="btn btn-primary disabled:opacity-60"
      >
        {sending ? "Enviando…" : "Receber link de entrada"}
      </button>

      <p className="text-sm text-muted">
        Não usamos senha: você recebe um link por e-mail. Se ainda não tem conta, ela é criada
        automaticamente.
      </p>
    </form>
  );
}
