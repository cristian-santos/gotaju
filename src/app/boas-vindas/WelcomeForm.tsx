"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { BLOOD_TYPES } from "@/lib/blood";
import { completeWelcome, type WelcomeState } from "./actions";

const fieldStyle =
  "field disabled:opacity-50";

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} className="text-sm text-primary">
      {message}
    </p>
  );
}

export function WelcomeForm({ next }: { next: string }) {
  const [state, action, saving] = useActionState<WelcomeState, FormData>(completeWelcome, {
    errors: {},
  });
  const [consented, setConsented] = useState(false);
  const { errors } = state;

  return (
    <form action={action} className="flex flex-col gap-6" noValidate>
      <input type="hidden" name="next" value={next} />

      <fieldset className="flex flex-col gap-3 card p-6">
        <legend className="px-1 text-lg font-bold">Obrigatório</legend>

        <label className="flex items-start gap-3">
          <input
            type="checkbox"
            name="terms"
            required
            aria-describedby={errors.terms ? "error-terms" : undefined}
            className="mt-1 size-5 accent-primary"
          />
          <span>
            Li e aceito os{" "}
            <Link href="/termos" target="_blank" className="font-medium text-primary underline">
              Termos de Uso
            </Link>{" "}
            e a{" "}
            <Link href="/privacidade" target="_blank" className="font-medium text-primary underline">
              Política de Privacidade
            </Link>
            .
          </span>
        </label>
        <FieldError id="error-terms" message={errors.terms} />

        <label className="flex items-start gap-3">
          <input
            type="checkbox"
            name="adult"
            required
            aria-describedby={errors.adult ? "error-adult" : undefined}
            className="mt-1 size-5 accent-primary"
          />
          <span>Declaro que tenho 18 anos ou mais.</span>
        </label>
        <FieldError id="error-adult" message={errors.adult} />
      </fieldset>

      <fieldset className="flex flex-col gap-3 card p-6">
        <legend className="px-1 text-lg font-bold">Opcional</legend>

        <div className="flex flex-col gap-1">
          <label htmlFor="city" className="font-medium">
            Município onde mora
          </label>
          <input id="city" name="city" autoComplete="address-level2" className={fieldStyle} />
          <FieldError id="error-city" message={errors.city} />
        </div>
      </fieldset>

      {/* Specific, separate consent for health data (LGPD, art. 11, I). */}
      <fieldset className="flex flex-col gap-4 card p-6">
        <legend className="px-1 text-lg font-bold">Dados de saúde (opcional)</legend>
        <p className="text-sm text-muted">
          Com seu tipo sanguíneo, mostramos os pedidos compatíveis com você. Com o sexo, calculamos
          quando você pode doar de novo (60 dias para homens, 90 para mulheres) e avisamos por
          e-mail, se você quiser. Você pode apagar esses dados quando quiser no seu perfil.
        </p>

        <label className="flex items-start gap-3">
          <input
            type="checkbox"
            name="healthConsent"
            checked={consented}
            onChange={(e) => setConsented(e.target.checked)}
            className="mt-1 size-5 accent-primary"
          />
          <span>
            Autorizo o Gotaju a guardar meu tipo sanguíneo e sexo para essas finalidades.
          </span>
        </label>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1">
            <label htmlFor="bloodType" className="font-medium">
              Tipo sanguíneo
            </label>
            <select
              id="bloodType"
              name="bloodType"
              disabled={!consented}
              defaultValue=""
              className={fieldStyle}
            >
              <option value="">Não sei / prefiro não dizer</option>
              {BLOOD_TYPES.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
          </div>

          <fieldset className="flex flex-col gap-1" disabled={!consented}>
            <legend className="font-medium">Sexo</legend>
            <div className="flex gap-4 py-2">
              <label className="flex items-center gap-2">
                <input type="radio" name="sex" value="F" className="size-4 accent-primary" />
                Feminino
              </label>
              <label className="flex items-center gap-2">
                <input type="radio" name="sex" value="M" className="size-4 accent-primary" />
                Masculino
              </label>
            </div>
          </fieldset>
        </div>
      </fieldset>

      {errors.form && (
        <p role="alert" className="text-sm text-primary">
          {errors.form}
        </p>
      )}

      <button
        type="submit"
        disabled={saving}
        className="btn btn-primary disabled:opacity-60"
      >
        {saving ? "Salvando…" : "Concluir"}
      </button>
    </form>
  );
}
