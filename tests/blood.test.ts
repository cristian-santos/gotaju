import { describe, expect, it } from "vitest";
import {
  addDays,
  BLOOD_TYPES,
  canDonateTo,
  COMPATIBLE_DONORS,
  donationIntervalDays,
  isRequestBloodType,
  isValidDeadline,
  maxRequestDeadline,
  nextEligibleDate,
  requestBloodTypeLabel,
  servableRequestTypes,
  todaySergipe,
} from "@/lib/blood";

describe("blood compatibility", () => {
  it("O- is the universal donor", () => {
    for (const needed of BLOOD_TYPES) {
      expect(canDonateTo("O-", needed)).toBe(true);
    }
  });

  it("AB+ is the universal recipient", () => {
    for (const donor of BLOOD_TYPES) {
      expect(canDonateTo(donor, "AB+")).toBe(true);
    }
  });

  it("AB+ only donates to AB+", () => {
    const served = BLOOD_TYPES.filter((t) => canDonateTo("AB+", t));
    expect(served).toEqual(["AB+"]);
  });

  it("Rh negative does not receive from Rh positive", () => {
    expect(canDonateTo("A+", "A-")).toBe(false);
    expect(canDonateTo("O+", "O-")).toBe(false);
    expect(canDonateTo("B+", "AB-")).toBe(false);
  });

  it("A and B are not compatible with each other", () => {
    expect(canDonateTo("A+", "B+")).toBe(false);
    expect(canDonateTo("B-", "A+")).toBe(false);
  });

  it("everyone can serve requests for any type", () => {
    for (const donor of BLOOD_TYPES) {
      expect(canDonateTo(donor, "ANY")).toBe(true);
    }
  });

  it("the table covers the 8 types and each type receives from itself", () => {
    expect(Object.keys(COMPATIBLE_DONORS)).toHaveLength(8);
    for (const type of BLOOD_TYPES) {
      expect(COMPATIBLE_DONORS[type]).toContain(type);
    }
  });

  it("'compatíveis comigo' filter for an A+ donor", () => {
    expect(servableRequestTypes("A+")).toEqual(["A+", "AB+", "ANY"]);
  });

  it("'compatíveis comigo' filter for an O- donor", () => {
    expect(servableRequestTypes("O-")).toHaveLength(9);
  });

  it("validates and labels request types", () => {
    expect(isRequestBloodType("ANY")).toBe(true);
    expect(isRequestBloodType("Z+")).toBe(false);
    expect(requestBloodTypeLabel("ANY")).toBe("Qualquer tipo");
    expect(requestBloodTypeLabel("O-")).toBe("O-");
  });
});

describe("interval between donations", () => {
  it("60 days for men and 90 for women", () => {
    expect(donationIntervalDays("M")).toBe(60);
    expect(donationIntervalDays("F")).toBe(90);
  });

  it("computes the next eligible date across months and years", () => {
    expect(nextEligibleDate("2026-11-01", "M")).toBe("2026-12-31");
    expect(nextEligibleDate("2026-11-01", "F")).toBe("2027-01-30");
  });

  it("handles leap years", () => {
    expect(addDays("2028-02-28", 1)).toBe("2028-02-29");
    expect(addDays("2027-02-28", 1)).toBe("2027-03-01");
  });

  it("rejects invalid dates", () => {
    expect(() => addDays("19/11/2026", 1)).toThrow();
  });
});

describe("deadlines and time zone", () => {
  it("uses the Sergipe time zone (UTC-3)", () => {
    // 01:30 UTC on the 20th is still the 19th in Sergipe.
    expect(todaySergipe(new Date("2026-11-20T01:30:00Z"))).toBe("2026-11-19");
    expect(todaySergipe(new Date("2026-11-20T03:00:00Z"))).toBe("2026-11-20");
  });

  it("the maximum deadline is 30 days", () => {
    expect(maxRequestDeadline("2026-11-19")).toBe("2026-12-19");
  });

  it("validates a request deadline", () => {
    const today = "2026-11-19";
    expect(isValidDeadline("2026-11-19", today)).toBe(true);
    expect(isValidDeadline("2026-12-19", today)).toBe(true);
    expect(isValidDeadline("2026-12-20", today)).toBe(false);
    expect(isValidDeadline("2026-11-18", today)).toBe(false);
  });
});
