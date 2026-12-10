import { describe, expect, it } from "vitest";
import { capMaxAge } from "@/lib/supabase/session";

const THIRTY_DAYS = 30 * 24 * 60 * 60;

describe("capMaxAge", () => {
  it("reduces Supabase's default 400 days to 30", () => {
    const r = capMaxAge({ path: "/", sameSite: "lax", maxAge: 400 * 24 * 60 * 60 });
    expect(r).toEqual({ path: "/", sameSite: "lax", maxAge: THIRTY_DAYS });
  });

  it("drops `expires` so only maxAge applies", () => {
    const r = capMaxAge({ maxAge: 400 * 24 * 60 * 60, expires: new Date("2030-01-01") });
    expect(r).toEqual({ maxAge: THIRTY_DAYS });
  });

  it("leaves cookies being deleted alone (maxAge 0)", () => {
    const options = { path: "/", maxAge: 0 };
    expect(capMaxAge(options)).toBe(options);
  });

  it("keeps shorter lifetimes", () => {
    expect(capMaxAge({ maxAge: 3600 }).maxAge).toBe(3600);
  });
});
