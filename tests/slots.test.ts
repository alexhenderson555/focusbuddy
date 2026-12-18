import { describe, expect, it } from "vitest";
import { assertValidSlot, InvalidSlotError } from "@/lib/slots";
import { BOOKING_WINDOW_DAYS } from "@/lib/config";

/** Floors "now" to the current or previous :00/:30 grid point — always <= now,
 * so offsets built from it stay on the predictable side of any boundary
 * regardless of what minute the test happens to run at. */
function gridFloorNow(): Date {
  const date = new Date();
  date.setUTCSeconds(0, 0);
  date.setUTCMinutes(date.getUTCMinutes() < 30 ? 0 : 30);
  return date;
}

function addMinutes(date: Date, minutes: number): Date {
  return new Date(date.getTime() + minutes * 60_000);
}

describe("assertValidSlot", () => {
  it("accepts a valid future slot on the grid", () => {
    expect(() => assertValidSlot(addMinutes(gridFloorNow(), 24 * 60))).not.toThrow();
  });

  it("rejects a slot not on the :00/:30 grid", () => {
    const date = addMinutes(gridFloorNow(), 24 * 60 + 5);
    expect(() => assertValidSlot(date)).toThrow(InvalidSlotError);
  });

  it("rejects a slot with non-zero seconds", () => {
    const date = addMinutes(gridFloorNow(), 24 * 60);
    date.setUTCSeconds(15);
    expect(() => assertValidSlot(date)).toThrow(InvalidSlotError);
  });

  it("rejects a slot less than 30 minutes out", () => {
    // gridFloorNow() is always <= now, so it's always under the 30min lead time.
    expect(() => assertValidSlot(gridFloorNow())).toThrow(InvalidSlotError);
  });

  it("rejects a slot in the past", () => {
    expect(() => assertValidSlot(addMinutes(gridFloorNow(), -24 * 60))).toThrow(InvalidSlotError);
  });

  it("rejects a slot beyond the booking window", () => {
    const tooFar = addMinutes(gridFloorNow(), (BOOKING_WINDOW_DAYS + 1) * 24 * 60);
    expect(() => assertValidSlot(tooFar)).toThrow(InvalidSlotError);
  });

  it("rejects an invalid date", () => {
    expect(() => assertValidSlot(new Date(NaN))).toThrow(InvalidSlotError);
  });
});
