import { BOOKING_WINDOW_DAYS } from "@/lib/config";

export const MIN_LEAD_MINUTES = 30;

export class InvalidSlotError extends Error {}

/** Slots sit on a fixed :00/:30 grid so we never need an availability editor. */
export function assertValidSlot(date: Date): void {
  if (Number.isNaN(date.getTime())) throw new InvalidSlotError("Invalid date");
  if (date.getUTCSeconds() !== 0 || date.getUTCMilliseconds() !== 0) {
    throw new InvalidSlotError("Slot must start exactly on the minute");
  }
  if (date.getUTCMinutes() !== 0 && date.getUTCMinutes() !== 30) {
    throw new InvalidSlotError("Slot must start on :00 or :30");
  }

  const now = new Date();
  const minStart = new Date(now.getTime() + MIN_LEAD_MINUTES * 60_000);
  if (date < minStart) {
    throw new InvalidSlotError(`Slot must be at least ${MIN_LEAD_MINUTES} minutes out`);
  }

  const maxStart = new Date(now.getTime() + BOOKING_WINDOW_DAYS * 24 * 60 * 60_000);
  if (date > maxStart) {
    throw new InvalidSlotError(`Slot must be within ${BOOKING_WINDOW_DAYS} days`);
  }
}
