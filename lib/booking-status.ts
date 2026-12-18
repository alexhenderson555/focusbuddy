import type { slotBookings } from "@/db/schema";

type BookingStatus = (typeof slotBookings.$inferSelect)["status"];

export const CANCELABLE_STATUSES: BookingStatus[] = ["pending_payment", "queued", "matched"];

const LABELS: Record<BookingStatus, string> = {
  pending_payment: "Ждём оплату",
  queued: "Ищем напарника",
  matched: "Есть пара",
  completed: "Завершена",
  no_show: "Неявка",
  canceled: "Отменена",
  refunded: "Возврат оформлен",
};

export function bookingStatusLabel(status: BookingStatus): string {
  return LABELS[status];
}
