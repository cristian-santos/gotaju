/**
 * Business rules about blood, donations and deadlines.
 *
 * The same rules exist in the database (supabase/migrations). The database is
 * the source of truth; this module lets the UI display and filter the data.
 * Dates are ISO "YYYY-MM-DD" strings to avoid time zone issues.
 */

export const BLOOD_TYPES = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"] as const;
export type BloodType = (typeof BLOOD_TYPES)[number];

/** Blood type in a request: a specific type or "any type" (restocking the blood bank). */
export const REQUEST_BLOOD_TYPES = [...BLOOD_TYPES, "ANY"] as const;
export type RequestBloodType = (typeof REQUEST_BLOOD_TYPES)[number];

export type Sex = "M" | "F";

/** Maximum request deadline, in days from creation. */
export const MAX_DEADLINE_DAYS = 30;

/** Sergipe's time zone (UTC-3, no daylight saving time). */
export const SERGIPE_TIME_ZONE = "America/Maceio";

/**
 * For each type the patient needs, which donor types are compatible
 * (red blood cell transfusion).
 */
export const COMPATIBLE_DONORS: Record<BloodType, readonly BloodType[]> = {
  "O-": ["O-"],
  "O+": ["O+", "O-"],
  "A-": ["A-", "O-"],
  "A+": ["A+", "A-", "O+", "O-"],
  "B-": ["B-", "O-"],
  "B+": ["B+", "B-", "O+", "O-"],
  "AB-": ["AB-", "A-", "B-", "O-"],
  "AB+": ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"],
};

export function isBloodType(value: unknown): value is BloodType {
  return BLOOD_TYPES.includes(value as BloodType);
}

export function isRequestBloodType(value: unknown): value is RequestBloodType {
  return REQUEST_BLOOD_TYPES.includes(value as RequestBloodType);
}

/** Can this donor serve a request of this type? */
export function canDonateTo(donor: BloodType, needed: RequestBloodType): boolean {
  if (needed === "ANY") return true;
  return COMPATIBLE_DONORS[needed].includes(donor);
}

/** Request types a donor can serve (used by the "compatíveis comigo" filter). */
export function servableRequestTypes(donor: BloodType): RequestBloodType[] {
  return REQUEST_BLOOD_TYPES.filter((needed) => canDonateTo(donor, needed));
}

/** User-facing label for a request blood type. */
export function requestBloodTypeLabel(type: RequestBloodType): string {
  return type === "ANY" ? "Qualquer tipo" : type;
}

/** Minimum interval between donations: 60 days for men, 90 for women. */
export function donationIntervalDays(sex: Sex): number {
  return sex === "M" ? 60 : 90;
}

/** Adds days to an ISO date ("YYYY-MM-DD"). */
export function addDays(isoDate: string, days: number): string {
  const date = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(date.getTime()) || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) {
    throw new Error(`Invalid date: ${isoDate}`);
  }
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

/** Date from which the person can donate again. */
export function nextEligibleDate(donatedOn: string, sex: Sex): string {
  return addDays(donatedOn, donationIntervalDays(sex));
}

/** Today's date ("YYYY-MM-DD") in Sergipe's time zone. */
export function todaySergipe(now: Date = new Date()): string {
  // The sv-SE locale formats dates as YYYY-MM-DD.
  return new Intl.DateTimeFormat("sv-SE", { timeZone: SERGIPE_TIME_ZONE }).format(now);
}

/** Last allowed deadline for a request created on the given date. */
export function maxRequestDeadline(createdOn: string): string {
  return addDays(createdOn, MAX_DEADLINE_DAYS);
}

/** Is the deadline valid for a request created today? */
export function isValidDeadline(deadline: string, today: string): boolean {
  return deadline >= today && deadline <= maxRequestDeadline(today);
}
