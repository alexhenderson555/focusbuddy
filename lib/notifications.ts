import { inArray } from "drizzle-orm";
import { db } from "@/db";
import { users, type sessions, type slotBookings } from "@/db/schema";
import { sendTelegramMessage } from "@/lib/telegram-bot";
import { jitsiRoomUrl } from "@/lib/jitsi";

function formatSlotTime(date: Date): string {
  return date.toLocaleString("ru-RU", {
    timeZone: "Europe/Moscow",
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export async function notifyMatch(
  session: typeof sessions.$inferSelect,
  bookingA: typeof slotBookings.$inferSelect,
  bookingB: typeof slotBookings.$inferSelect,
): Promise<void> {
  const participants = await db
    .select()
    .from(users)
    .where(inArray(users.id, [bookingA.userId, bookingB.userId]));

  const roomUrl = jitsiRoomUrl(session.jitsiRoomSlug);
  const timeLabel = formatSlotTime(session.slotStartAt);

  await Promise.all(
    participants
      .filter((p) => p.telegramChatId != null)
      .map((p) =>
        sendTelegramMessage(
          p.telegramChatId!,
          `Нашёлся напарник на ${timeLabel} (МСК)!\n\nСсылка на созвон: ${roomUrl}\n\nПриходи вовремя — депозит возвращается только при явке.`,
        ),
      ),
  );
}

export async function notifyUnmatchedRefund(booking: typeof slotBookings.$inferSelect): Promise<void> {
  const [user] = await db.select().from(users).where(inArray(users.id, [booking.userId]));
  if (!user?.telegramChatId) return;
  const timeLabel = formatSlotTime(booking.slotStartAt);
  await sendTelegramMessage(
    user.telegramChatId,
    `Не нашлось напарника на слот ${timeLabel} (МСК) — депозит возвращён. Попробуй забронировать другое время.`,
  );
}

export async function notifyPartnerCanceled(booking: typeof slotBookings.$inferSelect): Promise<void> {
  const [user] = await db.select().from(users).where(inArray(users.id, [booking.userId]));
  if (!user?.telegramChatId) return;
  const timeLabel = formatSlotTime(booking.slotStartAt);
  await sendTelegramMessage(
    user.telegramChatId,
    `Напарник отменил сессию на ${timeLabel} (МСК) — депозит возвращён. Можешь забронировать другое время.`,
  );
}

export async function notifyReminder(booking: typeof slotBookings.$inferSelect, roomUrl: string): Promise<void> {
  const [user] = await db.select().from(users).where(inArray(users.id, [booking.userId]));
  if (!user?.telegramChatId) return;
  const timeLabel = formatSlotTime(booking.slotStartAt);
  await sendTelegramMessage(
    user.telegramChatId,
    `Через 15 минут — созвон в ${timeLabel} (МСК).\nСсылка: ${roomUrl}`,
  );
}
