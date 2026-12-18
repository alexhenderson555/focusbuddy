import { describe, expect, it } from "vitest";
import { generateBookableDays } from "@/lib/slot-options";
import { BOOKING_WINDOW_DAYS } from "@/lib/config";
import { MIN_LEAD_MINUTES } from "@/lib/slots";

function mskHourMinute(iso: string): { hour: number; minute: number } {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Moscow",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(new Date(iso));
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value);
  return { hour: get("hour"), minute: get("minute") };
}

describe("generateBookableDays", () => {
  const now = new Date("2026-03-10T10:00:00Z"); // 13:00 MSK, midday — well clear of both window edges

  it("labels the first two days as Сегодня / Завтра", () => {
    const days = generateBookableDays(now);
    expect(days[0].label).toBe("Сегодня");
    expect(days[1].label).toBe("Завтра");
  });

  it("returns at most BOOKING_WINDOW_DAYS days", () => {
    const days = generateBookableDays(now);
    expect(days.length).toBeLessThanOrEqual(BOOKING_WINDOW_DAYS);
  });

  it("keeps every slot within the 07:00–22:30 MSK window", () => {
    const days = generateBookableDays(now);
    for (const day of days) {
      for (const slot of day.slots) {
        const { hour, minute } = mskHourMinute(slot.iso);
        const totalMinutes = hour * 60 + minute;
        expect(totalMinutes).toBeGreaterThanOrEqual(7 * 60);
        expect(totalMinutes).toBeLessThanOrEqual(22 * 60 + 30);
      }
    }
  });

  it("never returns a slot inside the minimum lead time", () => {
    const days = generateBookableDays(now);
    const minStart = new Date(now.getTime() + MIN_LEAD_MINUTES * 60_000);
    for (const day of days) {
      for (const slot of day.slots) {
        expect(new Date(slot.iso).getTime()).toBeGreaterThanOrEqual(minStart.getTime());
      }
    }
  });

  it("orders each day's slots ascending, 30 minutes apart", () => {
    const days = generateBookableDays(now);
    for (const day of days) {
      for (let i = 1; i < day.slots.length; i++) {
        const prev = new Date(day.slots[i - 1].iso).getTime();
        const curr = new Date(day.slots[i].iso).getTime();
        expect(curr - prev).toBe(30 * 60_000);
      }
    }
  });

  it("drops today entirely once the day's window has fully passed", () => {
    const lateNight = new Date("2026-03-10T20:31:00Z"); // 23:31 MSK — past the 22:30 cutoff
    const days = generateBookableDays(lateNight);
    expect(days[0].label).toBe("Завтра");
  });
});
