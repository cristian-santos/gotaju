/** Date formatting for display. Dates are ISO "YYYY-MM-DD" strings. */

const shortFormat = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "2-digit",
  timeZone: "UTC",
});

const longFormat = new Intl.DateTimeFormat("pt-BR", {
  weekday: "long",
  day: "numeric",
  month: "long",
  timeZone: "UTC",
});

function toDate(isoDate: string): Date {
  return new Date(`${isoDate}T00:00:00Z`);
}

/** "12/12" */
export function shortDate(isoDate: string): string {
  return shortFormat.format(toDate(isoDate));
}

/** "sexta-feira, 12 de dezembro" */
export function longDate(isoDate: string): string {
  return longFormat.format(toDate(isoDate));
}

/** Days from `from` to `to` (may be negative). */
export function daysBetween(from: string, to: string): number {
  return Math.round((toDate(to).getTime() - toDate(from).getTime()) / 86_400_000);
}

/** User-facing deadline text: "vence hoje", "vence amanhã", "até 12/12". */
export function deadlineText(deadline: string, today: string): string {
  const days = daysBetween(today, deadline);
  if (days < 0) return "prazo encerrado";
  if (days === 0) return "vence hoje";
  if (days === 1) return "vence amanhã";
  return `até ${shortDate(deadline)}`;
}
