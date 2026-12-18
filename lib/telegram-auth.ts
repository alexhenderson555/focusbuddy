import { createHash, createHmac, timingSafeEqual } from "node:crypto";

const MAX_AUTH_AGE_SECONDS = 24 * 60 * 60;

/**
 * Verifies a Telegram Login Widget payload per
 * https://core.telegram.org/widgets/login#checking-authorization
 *
 * Rejects a stale auth_date so a captured redirect URL can't be replayed
 * indefinitely to mint a session.
 */
export function verifyTelegramAuth(data: Record<string, string>, botToken: string): boolean {
  const { hash, ...rest } = data;
  if (!hash || !rest.id || !rest.auth_date) return false;

  const dataCheckString = Object.keys(rest)
    .sort()
    .map((key) => `${key}=${rest[key]}`)
    .join("\n");

  const secretKey = createHash("sha256").update(botToken).digest();
  const computedHash = createHmac("sha256", secretKey)
    .update(dataCheckString)
    .digest("hex");

  const computed = Buffer.from(computedHash, "hex");
  const provided = Buffer.from(hash, "hex");
  if (computed.length !== provided.length || !timingSafeEqual(computed, provided)) {
    return false;
  }

  const authDateSeconds = Number(rest.auth_date);
  if (!Number.isFinite(authDateSeconds)) return false;
  const ageSeconds = Date.now() / 1000 - authDateSeconds;
  if (ageSeconds < 0 || ageSeconds > MAX_AUTH_AGE_SECONDS) return false;

  return true;
}
