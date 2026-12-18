import { timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { sendTelegramMessage } from "@/lib/telegram-bot";

interface TelegramUpdate {
  message?: {
    text?: string;
    from?: { id: number };
    chat?: { id: number };
  };
}

function isAuthorized(request: NextRequest): boolean {
  const expected = process.env.TELEGRAM_WEBHOOK_SECRET;
  const provided = request.headers.get("x-telegram-bot-api-secret-token");
  if (!expected || !provided) return false;

  const expectedBuf = Buffer.from(expected);
  const providedBuf = Buffer.from(provided);
  return expectedBuf.length === providedBuf.length && timingSafeEqual(expectedBuf, providedBuf);
}

export async function POST(request: NextRequest) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const update: TelegramUpdate = await request.json();
  const message = update.message;
  const telegramUserId = message?.from?.id;
  const chatId = message?.chat?.id;

  if (message?.text?.startsWith("/start") && telegramUserId && chatId) {
    const [linked] = await db
      .update(users)
      .set({ telegramChatId: chatId, updatedAt: sql`now()` })
      .where(eq(users.telegramUserId, telegramUserId))
      .returning();

    await sendTelegramMessage(
      chatId,
      linked
        ? "Готово, бот подключён — теперь можно бронировать слоты на сайте. Здесь будут напоминания о созвонах."
        : "Сначала войди на сайте через Telegram, а потом возвращайся сюда и снова нажми /start.",
    );
  }

  return NextResponse.json({ ok: true });
}
