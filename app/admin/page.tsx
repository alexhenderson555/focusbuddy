import { notFound } from "next/navigation";
import { desc, inArray } from "drizzle-orm";
import { db } from "@/db";
import { sessions, slotBookings, users } from "@/db/schema";
import { getCurrentUser, isAdmin } from "@/lib/auth";
import { AppHeader } from "@/components/app-header";

export default async function AdminPage() {
  const user = await getCurrentUser();
  if (!user || !isAdmin(user)) notFound();

  const recentSessions = await db
    .select()
    .from(sessions)
    .orderBy(desc(sessions.slotStartAt))
    .limit(50);

  const bookingIds = recentSessions.flatMap((s) => [s.bookingAId, s.bookingBId]);
  const bookings = bookingIds.length
    ? await db.select().from(slotBookings).where(inArray(slotBookings.id, bookingIds))
    : [];
  const bookingById = new Map(bookings.map((b) => [b.id, b]));

  const userIds = bookings.map((b) => b.userId);
  const participants = userIds.length
    ? await db.select().from(users).where(inArray(users.id, userIds))
    : [];
  const userById = new Map(participants.map((u) => [u.id, u]));

  const totalCount = recentSessions.length;
  const scheduledCount = recentSessions.filter((s) => s.status === "scheduled").length;
  const completedCount = recentSessions.filter((s) => s.status === "completed").length;
  const finished = recentSessions.filter((s) => s.status !== "scheduled");
  const showUpRate = finished.length
    ? Math.round((completedCount / finished.length) * 100)
    : 100;

  function participantInfo(bookingId: string): { name: string; status: string; initials: string } {
    const booking = bookingById.get(bookingId);
    const u = booking && userById.get(booking.userId);
    if (!u || !booking) return { name: "?", status: "", initials: "?" };
    const name = u.telegramFirstName ?? u.telegramUsername ?? String(u.telegramUserId);
    return {
      name,
      status: booking.status,
      initials: name.slice(0, 1).toUpperCase(),
    };
  }

  return (
    <div className="flex flex-1 flex-col">
      <AppHeader active="admin" showAdmin />

      <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-6 px-4 py-8 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <span className="font-mono text-[11px] font-semibold uppercase tracking-widest text-muted">
              OPERATIONS · LIVE LEDGER
            </span>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight text-foreground">
              Сессии и пары (последние 50)
            </h1>
          </div>
          <span className="rounded-full bg-surface px-3 py-1 font-mono text-xs tabular-nums text-muted shadow-[var(--shadow-slot)]">
            {totalCount} записей
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-2xl bg-surface p-4 shadow-[var(--shadow-card)]">
            <span className="text-xs text-muted">Всего сессий</span>
            <p className="mt-1 text-2xl font-semibold tabular-nums text-foreground">{totalCount}</p>
          </div>
          <div className="rounded-2xl bg-surface p-4 shadow-[var(--shadow-card)]">
            <span className="text-xs text-muted">Запланировано</span>
            <p className="mt-1 text-2xl font-semibold tabular-nums text-amber-700 dark:text-amber-400">
              {scheduledCount}
            </p>
          </div>
          <div className="rounded-2xl bg-surface p-4 shadow-[var(--shadow-card)]">
            <span className="text-xs text-muted">Завершено</span>
            <p className="mt-1 text-2xl font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
              {completedCount}
            </p>
          </div>
          <div className="rounded-2xl bg-surface p-4 shadow-[var(--shadow-card)]">
            <span className="text-xs text-muted">Явка пар</span>
            <p className="mt-1 text-2xl font-semibold tabular-nums text-foreground">{showUpRate}%</p>
          </div>
        </div>

        <div className="overflow-x-auto rounded-2xl bg-surface shadow-[var(--shadow-card)]">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--border-ring)] bg-surface-tint/60 text-[11px] font-semibold uppercase tracking-wider text-muted">
                <th className="px-4 py-3">Время (МСК)</th>
                <th className="px-4 py-3">Статус</th>
                <th className="px-4 py-3">Участник A</th>
                <th className="px-4 py-3">Участник B</th>
                <th className="px-4 py-3 text-center">Join A</th>
                <th className="px-4 py-3 text-center">Join B</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-ring)]">
              {recentSessions.map((s) => {
                const a = participantInfo(s.bookingAId);
                const b = participantInfo(s.bookingBId);
                const badge = sessionBadge(s.status);
                return (
                  <tr key={s.id} className="transition-colors hover:bg-surface-tint/40">
                    <td className="whitespace-nowrap px-4 py-3 font-mono text-xs tabular-nums text-foreground">
                      {s.slotStartAt.toLocaleString("ru-RU", {
                        timeZone: "Europe/Moscow",
                        day: "2-digit",
                        month: "2-digit",
                        year: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ${badge.cls}`}
                      >
                        <span className={`size-1.5 rounded-full ${badge.dot}`} />
                        {s.status}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center gap-2">
                        <span className="flex size-6 items-center justify-center rounded-full bg-surface-tint text-[11px] font-semibold text-foreground">
                          {a.initials}
                        </span>
                        <span className="font-medium text-foreground">{a.name}</span>
                        <span className="text-xs text-muted">({a.status})</span>
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center gap-2">
                        <span className="flex size-6 items-center justify-center rounded-full bg-surface-tint text-[11px] font-semibold text-foreground">
                          {b.initials}
                        </span>
                        <span className="font-medium text-foreground">{b.name}</span>
                        <span className="text-xs text-muted">({b.status})</span>
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center">
                      {s.userAJoinedAt ? (
                        <span className="inline-flex size-5 items-center justify-center rounded-full bg-emerald-50 text-xs font-bold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                          ✓
                        </span>
                      ) : (
                        <span className="text-muted">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-center">
                      {s.userBJoinedAt ? (
                        <span className="inline-flex size-5 items-center justify-center rounded-full bg-emerald-50 text-xs font-bold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                          ✓
                        </span>
                      ) : (
                        <span className="text-muted">—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function sessionBadge(status: string): { cls: string; dot: string } {
  switch (status) {
    case "completed":
      return {
        cls: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300",
        dot: "bg-emerald-500",
      };
    case "scheduled":
      return {
        cls: "bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300",
        dot: "bg-amber-500",
      };
    case "partial_no_show":
    case "both_no_show":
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
