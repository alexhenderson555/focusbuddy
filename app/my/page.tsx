import Link from "next/link";
import { redirect } from "next/navigation";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { slotBookings } from "@/db/schema";
import { getCurrentUser, isAdmin } from "@/lib/auth";
import { CANCELABLE_STATUSES, bookingStatusLabel } from "@/lib/booking-status";
import { CANCEL_MIN_NOTICE_MINUTES } from "@/lib/config";
import { CancelBookingButton } from "@/components/cancel-booking-button";
import { AppHeader } from "@/components/app-header";

export default async function MyBookingsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/");

  const bookings = await db
    .select()
    .from(slotBookings)
    .where(eq(slotBookings.userId, user.id))
    .orderBy(desc(slotBookings.slotStartAt))
    .limit(20);

  const renderedAt = currentTimeMs();

  return (
    <div className="flex flex-1 flex-col">
      <AppHeader active="my" showAdmin={isAdmin(user)} />

      <div className="flex flex-1 flex-col items-center px-4 py-8 sm:px-6 sm:py-10">
        <main className="flex w-full max-w-xl flex-col gap-5">
          <div className="flex items-end justify-between gap-4">
            <div>
              <h1 className="text-2xl font-semibold tracking-tight text-foreground">Мои сессии</h1>
              <p className="mt-1 text-sm text-muted">
                Ближайшие слоты и история фокус-сессий · время по МСК
              </p>
            </div>
            <Link
              href="/book"
              className="shrink-0 rounded-xl bg-accent px-3.5 py-2 text-xs font-semibold text-accent-foreground shadow-xs transition-opacity hover:opacity-90"
            >
              + Новый слот
            </Link>
          </div>

          {bookings.length === 0 ? (
            <div className="flex flex-col items-center gap-3 rounded-2xl bg-surface p-10 text-center shadow-[var(--shadow-card)]">
              <p className="text-sm font-medium text-foreground">Пока нет забронированных сессий</p>
              <p className="text-xs text-muted">Выбери удобный 50-минутный слот, и мы найдём напарника.</p>
              <Link
                href="/book"
                className="mt-1 rounded-xl bg-accent px-4 py-2 text-xs font-semibold text-accent-foreground"
              >
                Выбрать слот →
              </Link>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {bookings.map((booking) => {
                const cancelCutoff =
                  booking.slotStartAt.getTime() - CANCEL_MIN_NOTICE_MINUTES * 60_000;
                const cancelable =
                  CANCELABLE_STATUSES.includes(booking.status) && cancelCutoff > renderedAt;
                const parts = formatSlotParts(booking.slotStartAt);
                const badge = statusPillStyle(booking.status);

                return (
                  <div
                    key={booking.id}
                    className="flex items-center justify-between gap-4 rounded-2xl bg-surface p-4 shadow-[var(--shadow-card)] transition-transform"
                  >
                    <div className="flex items-center gap-3.5">
                      <div className="flex min-w-[66px] flex-col items-center justify-center rounded-xl bg-surface-tint px-2.5 py-2 text-center tabular-nums">
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-muted">
                          {parts.date}
                        </span>
                        <span className="text-base font-semibold leading-tight text-foreground">
                          {parts.time}
                        </span>
                      </div>
                      <div className="flex flex-col gap-1">
                        <span
                          className={`inline-flex w-fit items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ${badge.cls}`}
                        >
                          <span className={`size-1.5 rounded-full ${badge.dot}`} />
                          {bookingStatusLabel(booking.status)}
                        </span>
                        <span className="text-xs text-muted">50 мин · тихий видео-коворкинг</span>
                      </div>
                    </div>

                    <div className="flex flex-col items-end gap-2">
                      {booking.status === "matched" && booking.sessionId && (
                        <Link
                          href={`/session/${booking.sessionId}`}
                          className="rounded-lg bg-accent px-3 py-1.5 text-xs font-semibold text-accent-foreground shadow-xs transition-opacity hover:opacity-90"
                        >
                          Открыть →
                        </Link>
                      )}
                      {cancelable && <CancelBookingButton bookingId={booking.id} />}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

function currentTimeMs(): number {
  return Date.now();
}

function formatSlotParts(date: Date): { date: string; time: string } {
  const day = date.toLocaleDateString("ru-RU", {
    timeZone: "Europe/Moscow",
    day: "2-digit",
    month: "short",
  });
  const time = date.toLocaleTimeString("ru-RU", {
    timeZone: "Europe/Moscow",
    hour: "2-digit",
    minute: "2-digit",
  });
  return { date: day.replace(".", ""), time };
}

function statusPillStyle(status: string): { cls: string; dot: string } {
  switch (status) {
    case "matched":
      return {
        cls: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300",
        dot: "bg-emerald-500",
      };
    case "queued":
      return {
        cls: "bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300",
        dot: "bg-amber-500",
      };
    case "completed":
      return {
        cls: "bg-surface-tint text-foreground",
        dot: "bg-emerald-600",
      };
    case "no_show":
      return {
        cls: "bg-red-50 text-red-700 dark:bg-red-950/60 dark:text-red-300",
        dot: "bg-red-500",
      };
    default:
      return {
        cls: "bg-surface-tint text-muted",
        dot: "bg-muted",
      };
  }
}
