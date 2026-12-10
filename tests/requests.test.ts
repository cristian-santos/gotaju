import { describe, expect, it } from "vitest";
import { daysBetween, deadlineText, shortDate } from "@/lib/format";
import { newRequestSchema, requestSchema } from "@/lib/validation";

const valid = {
  bloodType: "O-",
  siteId: "3f2b9c1e-8d4a-4b6e-9f1a-2c3d4e5f6a7b",
  deadline: "2026-12-20",
  donorsNeeded: "3",
  patientName: "  Maria da Silva ",
  notes: "",
};

describe("requestSchema", () => {
  it("accepts and normalizes a valid request", () => {
    const r = requestSchema.parse(valid);
    expect(r.donorsNeeded).toBe(3);
    expect(r.patientName).toBe("Maria da Silva");
    expect(r.notes).toBeNull();
  });

  it("accepts ANY as the blood type", () => {
    expect(requestSchema.safeParse({ ...valid, bloodType: "ANY" }).success).toBe(true);
  });

  it("rejects invalid fields", () => {
    const r = requestSchema.safeParse({
      bloodType: "X",
      siteId: "hemose",
      deadline: "20/12/2026",
      donorsNeeded: "0",
      patientName: "Al",
      notes: "a".repeat(501),
    });
    expect(r.success).toBe(false);
    const fields = new Set(r.error?.issues.map((i) => i.path[0]));
    for (const field of ["bloodType", "siteId", "deadline", "donorsNeeded", "patientName", "notes"]) {
      expect(fields).toContain(field);
    }
  });

  it("a new request requires authorization and captcha", () => {
    const r = newRequestSchema.safeParse(valid);
    const fields = r.error?.issues.map((i) => i.path[0]);
    expect(fields).toEqual(expect.arrayContaining(["authorization", "captchaToken"]));
    expect(newRequestSchema.safeParse({ ...valid, authorization: "on", captchaToken: "t" }).success).toBe(true);
  });
});

describe("format", () => {
  it("formats dates without time zone errors", () => {
    expect(shortDate("2026-12-01")).toBe("01/12");
  });

  it("counts days between dates", () => {
    expect(daysBetween("2026-12-30", "2027-01-02")).toBe(3);
    expect(daysBetween("2026-12-10", "2026-12-09")).toBe(-1);
  });

  it("describes the deadline", () => {
    expect(deadlineText("2026-12-09", "2026-12-09")).toBe("vence hoje");
    expect(deadlineText("2026-12-10", "2026-12-09")).toBe("vence amanhã");
    expect(deadlineText("2026-12-20", "2026-12-09")).toBe("até 20/12");
    expect(deadlineText("2026-12-08", "2026-12-09")).toBe("prazo encerrado");
  });
});
