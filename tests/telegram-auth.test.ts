import { createHash, createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import { verifyTelegramAuth } from "@/lib/telegram-auth";

const botToken = "123456:FAKE-BOT-TOKEN-FOR-TEST";

function sign(fields: Record<string, string>): string {
  const dataCheckString = Object.keys(fields)
    .sort()
    .map((k) => `${k}=${fields[k]}`)
    .join("\n");
  const secretKey = createHash("sha256").update(botToken).digest();
  return createHmac("sha256", secretKey).update(dataCheckString).digest("hex");
}

function baseFields() {
  return { id: "42", first_name: "Alex", auth_date: String(Math.floor(Date.now() / 1000)) };
}

describe("verifyTelegramAuth", () => {
  it("accepts a correctly signed payload", () => {
    const base = baseFields();
    expect(verifyTelegramAuth({ ...base, hash: sign(base) }, botToken)).toBe(true);
  });

  it("rejects a wrong hash", () => {
    const base = baseFields();
    expect(verifyTelegramAuth({ ...base, hash: "0".repeat(64) }, botToken)).toBe(false);
  });

  it("rejects a payload tampered with after signing", () => {
    const base = baseFields();
    const hash = sign(base);
    expect(verifyTelegramAuth({ ...base, first_name: "Mallory", hash }, botToken)).toBe(false);
  });

  it("rejects a stale auth_date beyond the 24h window", () => {
    const stale = { ...baseFields(), auth_date: String(Math.floor(Date.now() / 1000) - 25 * 60 * 60) };
    expect(verifyTelegramAuth({ ...stale, hash: sign(stale) }, botToken)).toBe(false);
  });

  it("rejects a valid signature checked against the wrong bot token", () => {
    const base = baseFields();
    expect(verifyTelegramAuth({ ...base, hash: sign(base) }, "different-bot-token")).toBe(false);
  });
});
