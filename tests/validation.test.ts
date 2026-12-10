import { describe, expect, it } from "vitest";
import { loginSchema, safePath, welcomeSchema } from "@/lib/validation";

describe("safePath", () => {
  it("accepts internal paths", () => {
    expect(safePath("/pedidos/novo")).toBe("/pedidos/novo");
    expect(safePath("/?tipo=O-")).toBe("/?tipo=O-");
  });

  it("rejects external addresses and odd values", () => {
    expect(safePath("https://golpe.com")).toBe("/");
    expect(safePath("//golpe.com")).toBe("/");
    expect(safePath("/\\golpe.com")).toBe("/");
    expect(safePath(undefined)).toBe("/");
    expect(safePath(["/a"])).toBe("/");
  });
});

describe("loginSchema", () => {
  it("normalizes the email", () => {
    const r = loginSchema.parse({ email: "  Maria@Exemplo.COM ", captchaToken: "abc" });
    expect(r.email).toBe("maria@exemplo.com");
  });

  it("requires a valid email and captcha", () => {
    const r = loginSchema.safeParse({ email: "maria", captchaToken: "" });
    expect(r.success).toBe(false);
    const fields = r.error?.issues.map((i) => i.path[0]);
    expect(fields).toContain("email");
    expect(fields).toContain("captchaToken");
  });
});

describe("welcomeSchema", () => {
  const required = { terms: "on", adult: "on" };

  it("requires terms and 18+", () => {
    const r = welcomeSchema.safeParse({});
    expect(r.success).toBe(false);
    const fields = r.error?.issues.map((i) => i.path[0]);
    expect(fields).toEqual(expect.arrayContaining(["terms", "adult"]));
  });

  it("discards health data without consent", () => {
    const r = welcomeSchema.parse({ ...required, bloodType: "O-", sex: "F" });
    expect(r).toEqual({ city: null, consented: false, bloodType: null, sex: null });
  });

  it("keeps health data with consent", () => {
    const r = welcomeSchema.parse({
      ...required,
      healthConsent: "on",
      bloodType: "AB+",
      sex: "M",
      city: " Aracaju ",
    });
    expect(r).toEqual({ city: "Aracaju", consented: true, bloodType: "AB+", sex: "M" });
  });

  it("accepts consent without a blood type", () => {
    const r = welcomeSchema.parse({ ...required, healthConsent: "on", bloodType: "" });
    expect(r.bloodType).toBeNull();
  });

  it("rejects an invalid blood type", () => {
    const r = welcomeSchema.safeParse({ ...required, healthConsent: "on", bloodType: "Z+" });
    expect(r.success).toBe(false);
  });
});
