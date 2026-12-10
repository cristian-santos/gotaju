"use client";

import Form from "next/form";
import type { Site } from "@/lib/requests";
import { REQUEST_BLOOD_TYPES, requestBloodTypeLabel } from "@/lib/blood";

/** Field names match the URL query params (kept in Portuguese). */
export type BoardFilterValues = { local: string; tipo: string; compativeis: boolean };

const fieldStyle = "field min-w-36 text-sm font-medium";

/**
 * Board filters. A plain GET form (works without JavaScript);
 * with JavaScript, applies the filter as soon as something changes.
 */
export function BoardFilters({ sites, filters }: { sites: Site[]; filters: BoardFilterValues }) {
  const apply = (e: React.ChangeEvent<HTMLElement>) =>
    (e.currentTarget as HTMLInputElement).form?.requestSubmit();

  return (
    <Form
      action="/"
      scroll={false}
      replace
      className="card flex flex-wrap items-end gap-4 p-4 sm:p-5"
    >
      <div className="flex flex-col gap-1">
        <label htmlFor="filter-site" className="text-xs font-bold tracking-wide text-muted uppercase">
          Local
        </label>
        <select id="filter-site" name="local" defaultValue={filters.local} onChange={apply} className={fieldStyle}>
          <option value="">Todos</option>
          {sites.map((s) => (
            <option key={s.id} value={s.slug}>
              {s.short_name}
            </option>
          ))}
        </select>
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="filter-type" className="text-xs font-bold tracking-wide text-muted uppercase">
          Tipo pedido
        </label>
        <select id="filter-type" name="tipo" defaultValue={filters.tipo} onChange={apply} className={fieldStyle}>
          <option value="">Todos</option>
          {REQUEST_BLOOD_TYPES.map((t) => (
            <option key={t} value={t}>
              {requestBloodTypeLabel(t)}
            </option>
          ))}
        </select>
      </div>

      {/* Native checkbox styled as a chip. */}
      <label className="flex cursor-pointer items-center gap-2 rounded-full border-[1.5px] border-border px-4 py-2 text-sm font-semibold transition-colors hover:border-primary has-checked:border-primary has-checked:bg-primary-soft has-checked:text-primary has-focus-visible:outline-2 has-focus-visible:outline-primary">
        <input
          type="checkbox"
          name="compativeis"
          value="1"
          defaultChecked={filters.compativeis}
          onChange={apply}
          className="size-4 accent-primary focus-visible:outline-none"
        />
        Compatíveis comigo
      </label>

      <noscript>
        <button type="submit" className="btn btn-primary btn-sm">
          Filtrar
        </button>
      </noscript>
    </Form>
  );
}
