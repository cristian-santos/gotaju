"use client";

import Link from "next/link";
import { useActionState } from "react";
import type { RequestFormState } from "@/app/pedidos/actions";
import type { Site } from "@/lib/requests";
import { REQUEST_BLOOD_TYPES, requestBloodTypeLabel } from "@/lib/blood";
import { Turnstile } from "./Turnstile";

const fieldStyle =
  "w-full field";

function FieldError({ field, errors }: { field: string; errors: Record<string, string> }) {
  if (!errors[field]) return null;
  return (
    <p id={`error-${field}`} className="text-sm text-primary">
      {errors[field]}
    </p>
  );
}

const describedBy = (field: string, errors: Record<string, string>) => ({
  "aria-invalid": Boolean(errors[field]),
  "aria-describedby": errors[field] ? `error-${field}` : undefined,
});

type Props = {
  mode: "new" | "edit";
  action: (state: RequestFormState, formData: FormData) => Promise<RequestFormState>;
  sites: Site[];
  minDeadline: string;
  maxDeadline: string;
  /** Initial values (when editing). */
  initialValues?: Record<string, string>;
  cancelHref: string;
};

export function RequestForm({ mode, action, sites, minDeadline, maxDeadline, initialValues = {}, cancelHref }: Props) {
  const [state, submit, saving] = useActionState<RequestFormState, FormData>(action, {
    errors: {},
    values: initialValues,
    attempt: 0,
  });
  const { errors, values } = state;
  // `key` forces the fields to show the values returned after an error.
  const v = (field: string) => values[field] ?? "";

  return (
    <form key={state.attempt} action={submit} className="flex flex-col gap-6" noValidate>
      <fieldset className="flex flex-col gap-4 card p-6">
        <legend className="px-1 text-lg font-bold">Público</legend>
        <p className="-mt-2 text-sm text-muted">Aparece no mural para todo mundo.</p>

        <div className="flex flex-col gap-1">
          <label htmlFor="bloodType" className="font-medium">
            Tipo sanguíneo do paciente
          </label>
          <select
            id="bloodType"
            name="bloodType"
            defaultValue={v("bloodType")}
            required
            className={fieldStyle}
            {...describedBy("bloodType", errors)}
          >
            <option value="" disabled>
              Escolha…
            </option>
            {REQUEST_BLOOD_TYPES.map((t) => (
              <option key={t} value={t}>
                {t === "ANY" ? "Qualquer tipo (repor estoque)" : requestBloodTypeLabel(t)}
              </option>
            ))}
          </select>
          <FieldError field="bloodType" errors={errors} />
        </div>

        <fieldset className="flex flex-col gap-2" {...describedBy("siteId", errors)}>
          <legend className="mb-1 font-medium">Onde doar</legend>
          {sites.map((s) => (
            <label
              key={s.id}
              className="flex items-start gap-3 rounded-2xl border-[1.5px] border-border p-3 has-checked:border-primary has-checked:bg-primary-soft"
            >
              <input
                type="radio"
                name="siteId"
                value={s.id}
                defaultChecked={v("siteId") === s.id}
                required
                className="mt-1 size-4 accent-primary"
              />
              <span>
                <span className="font-medium">{s.name}</span>
                <span className="block text-sm text-muted">{s.opening_hours}</span>
              </span>
            </label>
          ))}
          <FieldError field="siteId" errors={errors} />
        </fieldset>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1">
            <label htmlFor="deadline" className="font-medium">
              Precisa até
            </label>
            <input
              id="deadline"
              name="deadline"
              type="date"
              min={minDeadline}
              max={maxDeadline}
              defaultValue={v("deadline")}
              required
              className={fieldStyle}
              {...describedBy("deadline", errors)}
            />
            <FieldError field="deadline" errors={errors} />
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="donorsNeeded" className="font-medium">
              Quantos doadores
            </label>
            <input
              id="donorsNeeded"
              name="donorsNeeded"
              type="number"
              inputMode="numeric"
              min={1}
              max={50}
              defaultValue={v("donorsNeeded") || "1"}
              required
              className={fieldStyle}
              {...describedBy("donorsNeeded", errors)}
            />
            <FieldError field="donorsNeeded" errors={errors} />
          </div>
        </div>
      </fieldset>

      <fieldset className="flex flex-col gap-4 card p-6">
        <legend className="px-1 text-lg font-bold">Privado</legend>
        <p className="-mt-2 text-sm text-muted">
          Só aparece para quem confirmar que vai doar, para informar no hemocentro.
        </p>

        <div className="flex flex-col gap-1">
          <label htmlFor="patientName" className="font-medium">
            Nome completo do paciente
          </label>
          <input
            id="patientName"
            name="patientName"
            defaultValue={v("patientName")}
            required
            maxLength={120}
            autoComplete="off"
            className={fieldStyle}
            {...describedBy("patientName", errors)}
          />
          <FieldError field="patientName" errors={errors} />
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor="notes" className="font-medium">
            Observações <span className="font-normal text-muted">(opcional)</span>
          </label>
          <textarea
            id="notes"
            name="notes"
            rows={3}
            maxLength={500}
            defaultValue={v("notes")}
            placeholder="Ex.: hospital onde está internado, setor"
            className={fieldStyle}
            {...describedBy("notes", errors)}
          />
          <p className="text-xs text-muted">
            Não escreva diagnóstico, telefone ou outros dados de saúde.
          </p>
          <FieldError field="notes" errors={errors} />
        </div>
      </fieldset>

      {mode === "new" && (
        <div className="flex flex-col gap-4 card p-6">
          <label className="flex items-start gap-3">
            <input
              type="checkbox"
              name="authorization"
              defaultChecked={v("authorization") === "on"}
              required
              className="mt-1 size-5 accent-primary"
              {...describedBy("authorization", errors)}
            />
            <span>
              Declaro que tenho autorização do paciente ou da família para publicar este pedido.
            </span>
          </label>
          <FieldError field="authorization" errors={errors} />

          <Turnstile />
          <FieldError field="captchaToken" errors={errors} />
        </div>
      )}

      {errors.form && (
        <p role="alert" className="notice">
          {errors.form}
        </p>
      )}

      <div className="flex flex-col gap-3 sm:flex-row">
        <button
          type="submit"
          disabled={saving}
          className="btn btn-primary disabled:opacity-60"
        >
          {saving ? "Salvando…" : mode === "new" ? "Publicar pedido" : "Salvar alterações"}
        </button>
        <Link
          href={cancelHref}
          className="btn btn-secondary"
        >
          Cancelar
        </Link>
      </div>
    </form>
  );
}
