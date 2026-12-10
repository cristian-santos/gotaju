import { beforeAll, describe, expect, it } from "vitest";
import { createUnsubscribeToken, verifyUnsubscribeToken } from "@/lib/unsubscribe";

const ID = "3f2b9c1e-8d4a-4b6e-9f1a-2c3d4e5f6a7b";

beforeAll(() => {
  process.env.UNSUBSCRIBE_SECRET = "test-secret-with-more-than-32-characters";
});

describe("unsubscribe token", () => {
  it("verifies its own token", () => {
    expect(verifyUnsubscribeToken(createUnsubscribeToken(ID))).toBe(ID);
  });

  it("rejects a tampered token or one for another user", () => {
    const token = createUnsubscribeToken(ID);
    const signature = token.split(".")[1];
    const otherId = "00000000-0000-4000-8000-000000000000";
    expect(verifyUnsubscribeToken(`${otherId}.${signature}`)).toBeNull();
    expect(verifyUnsubscribeToken(`${token}x`)).toBeNull();
    expect(verifyUnsubscribeToken(ID)).toBeNull();
    expect(verifyUnsubscribeToken(undefined)).toBeNull();
  });

  it("changes when the secret changes", () => {
    const token = createUnsubscribeToken(ID);
    process.env.UNSUBSCRIBE_SECRET = "another-test-secret-with-more-than-32-characters";
    expect(verifyUnsubscribeToken(token)).toBeNull();
  });
});
