"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function CancelBookingButton({ bookingId }: { bookingId: string }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleClick() {
    if (!confirm("Точно отменить бронь?")) return;

    setPending(true);
    setError(null);
    try {
      const res = await fetch(`/api/bookings/${bookingId}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) {
        setError(cancelErrorMessage(data?.error));
        setPending(false);
        return;
      }
      router.refresh();
    } catch {
      setError("Не получилось отменить, попробуй ещё раз");
      setPending(false);
    }
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <button
        onClick={handleClick}
        disabled={pending}
        className="rounded-lg border border-red-200 px-2.5 py-1 text-xs font-medium text-red-700 transition-colors hover:bg-red-50 disabled:opacity-50 dark:border-red-900/60 dark:text-red-400 dark:hover:bg-red-950/40"
      >
        {pending ? "Отменяем..." : "Отменить"}
      </button>
      {error && <span className="text-xs text-red-600 dark:text-red-400">{error}</span>}
    </div>
  );
}

function cancelErrorMessage(code: string | undefined): string {
  switch (code) {
    case "too_late_to_cancel":
      return "Слишком поздно отменять";
    case "cannot_cancel":
      return "Эту бронь уже нельзя отменить";
    default:
      return "Не получилось отменить";
  }
}
