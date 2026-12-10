import Link from "next/link";
import { daysBetween, deadlineText } from "@/lib/format";
import type { DonationRequest } from "@/lib/requests";
import { requestBloodTypeLabel } from "@/lib/blood";
import { ArrowRightIcon, ClockIcon, PinIcon, UsersIcon } from "./icons";

export function BloodTypeBadge({
  type,
  large = false,
}: {
  type: DonationRequest["blood_type"];
  large?: boolean;
}) {
  // "Qualquer tipo" is long: smaller text.
  const any = type === "ANY";
  const size = large
    ? `h-20 min-w-20 rounded-3xl px-3 ${any ? "text-base" : "text-3xl"}`
    : `h-14 min-w-14 rounded-2xl px-2 ${any ? "text-xs leading-tight" : "text-xl"}`;
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center bg-linear-to-br from-primary to-primary-hover text-center font-display font-extrabold text-on-primary shadow-[0_6px_16px_-6px_rgb(179_18_31/0.6)] ${size}`}
    >
      {requestBloodTypeLabel(type)}
    </span>
  );
}

export function pledgeText(pledged: number, needed: number): string {
  if (pledged === 0) return `Precisa de ${needed} ${needed === 1 ? "doador" : "doadores"}`;
  return `${pledged} de ${needed} ${needed === 1 ? "doador confirmado" : "doadores confirmados"}`;
}

/** Donors progress bar (decorative: the text next to it says the same). */
export function PledgeBar({ pledged, needed }: { pledged: number; needed: number }) {
  const progress = Math.min(100, (pledged / needed) * 100);
  return (
    <div className="h-2.5 overflow-hidden rounded-full bg-primary-soft" role="presentation">
      <div
        className="h-full rounded-full bg-linear-to-r from-primary-hover to-primary"
        style={{ width: `${Math.max(progress, pledged > 0 ? 6 : 0)}%` }}
      />
    </div>
  );
}

export function RequestCard({
  request,
  siteName,
  today,
}: {
  request: DonationRequest;
  siteName: string;
  today: string;
}) {
  const urgent = daysBetween(today, request.deadline) <= 2;

  return (
    <li>
      <Link
        href={`/pedidos/${request.id}`}
        className="card card-link group flex h-full flex-col gap-4 p-5"
      >
        <div className="flex items-start gap-4">
          <BloodTypeBadge type={request.blood_type} />
          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <p className="flex items-center gap-1.5 font-bold">
              <PinIcon className="size-4 text-primary" />
              Doar no {siteName}
            </p>
            <p
              className={`flex items-center gap-1.5 text-sm ${
                urgent ? "font-semibold text-primary" : "text-muted"
              }`}
            >
              <ClockIcon />
              {deadlineText(request.deadline, today)}
            </p>
          </div>
          {urgent && (
            <span className="shrink-0 rounded-full bg-primary-soft px-2.5 py-1 text-xs font-bold tracking-wide text-primary uppercase">
              Urgente
            </span>
          )}
        </div>

        <div className="flex flex-col gap-2">
          <p className="flex items-center gap-1.5 text-sm text-muted">
            <UsersIcon />
            {pledgeText(request.pledge_count, request.donors_needed)}
          </p>
          <PledgeBar pledged={request.pledge_count} needed={request.donors_needed} />
        </div>

        <p className="mt-auto flex items-center gap-1 text-sm font-bold text-primary">
          Ver pedido
          <ArrowRightIcon className="size-4 transition-transform group-hover:translate-x-1" />
        </p>
      </Link>
    </li>
  );
}
