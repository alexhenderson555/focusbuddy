import { BOOKING_WINDOW_DAYS } from "@/lib/config";
import { MIN_LEAD_MINUTES } from "@/lib/slots";

const MSK_OFFSET_HOURS = 3;
// Bookable window: 07:00–22:30 MSK. Nobody wants to be matched for a
// silent-coworking call at 3am — this only curates what the picker shows;
// the API itself still accepts any grid slot (see lib/slots.ts).
const DAY_START_HALF_HOUR = 7 * 2; // 07:00
const DAY_END_HALF_HOUR = 22 * 2 + 1; // 22:30

export interface SlotOption {
  iso: string;
  label: string;
}

export interface DayOptions {
  dayKey: string;
  label: string;
  slots: SlotOption[];
}

function mskTodayParts(now: Date): { year: number; month: number; day: number } {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Moscow",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value);
  return { year: get("year"), month: get("month"), day: get("day") };
}

/** Generates the bookable day/time grid, in MSK, for the picker UI. */
export function generateBookableDays(now: Date = new Date()): DayOptions[] {
  const { year, month, day } = mskTodayParts(now);
  const minStart = new Date(now.getTime() + MIN_LEAD_MINUTES * 60_000);

  const days: DayOptions[] = [];
  for (let dayOffset = 0; dayOffset < BOOKING_WINDOW_DAYS; dayOffset++) {
    const slots: SlotOption[] = [];

    for (let halfHour = DAY_START_HALF_HOUR; halfHour <= DAY_END_HALF_HOUR; halfHour++) {
      const mskHour = Math.floor(halfHour / 2);
      const mskMinute = (halfHour % 2) * 30;
      const utcDate = new Date(Date.UTC(year, month - 1, day + dayOffset, mskHour - MSK_OFFSET_HOURS, mskMinute));
      if (utcDate < minStart) continue;

      slots.push({
        iso: utcDate.toISOString(),
        label: `${String(mskHour).padStart(2, "0")}:${String(mskMinute).padStart(2, "0")}`,
      });
    }

    if (slots.length === 0) continue;

    const dayDate = new Date(Date.UTC(year, month - 1, day + dayOffset));
    days.push({ dayKey: dayDate.toISOString().slice(0, 10), label: dayLabel(dayOffset, dayDate), slots });
  }

  return days;
}

function dayLabel(offset: number, dayDate: Date): string {
  if (offset === 0) return "Сегодня";
  if (offset === 1) return "Завтра";
  return dayDate.toLocaleDateString("ru-RU", { timeZone: "UTC", weekday: "short", day: "2-digit", month: "short" });
}
