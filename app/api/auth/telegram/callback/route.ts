import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { users } from "@/db/schema";
import { verifyTelegramAuth } from "@/lib/telegram-auth";
import { createSessionToken, sessionCookieOptions, SESSION_COOKIE_NAME } from "@/lib/session";
import { sql } from "drizzle-orm";

export async function GET(request: NextRequest) {
  const botToken = process.env.TELEGRAM_BOT_TOKEN;
  if (!botToken) {
    return NextResponse.json({ error: "server_not_configured" }, { status: 500 });
  }

  const params = Object.fromEntries(request.nextUrl.searchParams.entries());
  if (!verifyTelegramAuth(params, botToken)) {
    return NextResponse.json({ error: "invalid_telegram_auth" }, { status: 401 });
  }

  const telegramUserId = Number(params.id);

  const [user] = await db
    .insert(users)
    .values({
      telegramUserId,
      telegramUsername: params.username ?? null,
      telegramFirstName: params.first_name ?? null,
      telegramPhotoUrl: params.photo_url ?? null,
    })
    .onConflictDoUpdate({
      target: users.telegramUserId,
      set: {
        telegramUsername: params.username ?? null,
        telegramFirstName: params.first_name ?? null,
        telegramPhotoUrl: params.photo_url ?? null,
        updatedAt: sql`now()`,
      },
    })
    .returning();

  const token = await createSessionToken(user.id);

  const redirectUrl = new URL("/", request.nextUrl.origin);
  const response = NextResponse.redirect(redirectUrl);
  response.cookies.set(SESSION_COOKIE_NAME, token, sessionCookieOptions);
  return response;
}
