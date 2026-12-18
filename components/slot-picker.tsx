"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { generateBookableDays } from "@/lib/slot-options";

export function SlotPicker() {
  const router = useRouter();
  const days = useMemo(() => generateBookableDays(), []);
  const [dayKey, setDayKey] = useState(days[0]?.dayKey);
  const [selectedIso, setSelectedIso] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const activeDay = days.find((d) => d.dayKey === dayKey) ?? days[0];
  const selectedSlot = activeDay?.slots.find((s) => s.iso === selectedIso);

  if (!activeDay) {
    return (
      <div className="rounded-2xl bg-surface p-6 text-center shadow-[var(--shadow-card)]">
        <p className="text-sm text-muted">Сегодня уже нет доступных слотов, загляни завтра.</p>
      </div>
    );
  }

  async function handleConfirm() {
    if (!selectedIso) return;
    setPending(true);
    setError(null);
    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slotStartAt: selectedIso }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(bookingErrorMessage(data?.error));
        return;
      }
      if (data.status === "payment_required") {
        window.location.href = data.confirmationUrl;
        return;
      }
      router.push(`/book/confirmed?matched=${data.matched}`);
    } catch {
      setError("Что-то пошло не так, попробуй ещё раз");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="flex w-full flex-col gap-5 rounded-2xl bg-surface p-5 shadow-[var(--shadow-card)] sm:p-6">
      <div>
        <div className="mb-2.5 flex items-center justify-between">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-muted">
            1. Выбери день
          </span>
          <span className="text-[11px] tabular-nums text-muted">
            {activeDay.slots.length} слотов
          </span>
        </div>
        <div className="flex flex-wrap gap-2">
          {days.map((d) => {
            const isActive = d.dayKey === activeDay.dayKey;
            return (
              <button
                key={d.dayKey}
                type="button"
                onClick={() => {
                  setDayKey(d.dayKey);
                  setSelectedIso(null);
                }}
                className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-all ${
                  isActive
                    ? "bg-accent text-accent-foreground shadow-xs"
                    : "bg-surface-tint text-foreground hover:bg-surface-tint/80"
                }`}
              >
                {d.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="border-t border-[var(--border-ring)] pt-4">
        <div className="mb-2.5 flex items-center justify-between">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-muted">
            2. Время начала (МСК)
          </span>
          {selectedSlot && (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400">
              <span className="size-1.5 rounded-full bg-emerald-500" />
              Выбрано {selectedSlot.label}
            </span>
          )}
        </div>
        <div className="grid grid-cols-4 gap-2">
          {activeDay.slots.map((slot) => {
            const isSel = slot.iso === selectedIso;
            return (
              <button
                key={slot.iso}
                type="button"
                onClick={() => setSelectedIso(slot.iso)}
                className={`rounded-xl px-2 py-2.5 text-sm font-medium tabular-nums transition-all ${
                  isSel
                    ? "bg-accent text-accent-foreground shadow-sm ring-2 ring-accent/25"
                    : "bg-background text-foreground shadow-[var(--shadow-slot)] hover:bg-surface-tint"
                }`}
              >
                {slot.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex items-center justify-between rounded-xl bg-surface-tint/70 px-3.5 py-2.5 text-[11px] text-muted">
        <span>01 · 2 мин цель</span>
        <span className="opacity-40">→</span>
        <span>02 · 45 мин тишина</span>
        <span className="opacity-40">→</span>
        <span>03 · 3 мин итог</span>
      </div>

      <button
        type="button"
        onClick={handleConfirm}
        disabled={!selectedSlot || pending}
        className="w-full rounded-xl bg-accent px-4 py-3 text-sm font-semibold text-accent-foreground shadow-xs transition-all hover:opacity-90 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-40"
      >
        {pending
          ? "Бронируем..."
          : selectedSlot
            ? `Забронировать слот на ${selectedSlot.label} →`
            : "Выбери удобное время"}
      </button>

      {error && (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-center text-xs font-medium text-red-700 dark:bg-red-950/50 dark:text-red-300">
          {error}
        </p>
      )}
    </div>
  );
}

function bookingErrorMessage(code: string | undefined): string {
  switch (code) {
    case "already_booked":
      return "Ты уже бронировал этот слот";
    case "invalid_slot":
      return "Этот слот больше недоступен, выбери другой";
    case "bot_not_linked":
      return "Сначала подключи бота на главной странице";
    case "banned":
      return "Аккаунт заблокирован за неявки";
    case "rate_limited":
      return "Слишком много попыток, подожди немного";
    default:
      return "Не получилось забронировать, попробуй ещё раз";
  }
}
