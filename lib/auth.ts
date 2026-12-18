import "server-only";
import { cookies } from "next/headers";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { SESSION_COOKIE_NAME, verifySessionToken } from "@/lib/session";
import { ADMIN_TELEGRAM_USER_IDS } from "@/lib/config";

export type CurrentUser = typeof users.$inferSelect;

export async function getCurrentUser(): Promise<CurrentUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;

  const userId = await verifySessionToken(token);
  if (!userId) return null;

  const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  return user ?? null;
}

/** A user must have pressed Start in the bot before they can book — this is
 * both our identity-verification signal and the guarantee that reminders
 * will actually reach them before they pay for anything. */
export function isBotLinked(user: CurrentUser): boolean {
  return user.telegramChatId != null;
}

export function isAdmin(user: CurrentUser): boolean {
  return ADMIN_TELEGRAM_USER_IDS.includes(user.telegramUserId);
}
