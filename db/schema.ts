import { sql } from "drizzle-orm";
import {
  bigint,
  boolean,
  integer,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

export const bookingStatus = pgEnum("booking_status", [
  "pending_payment",
  "queued",
  "matched",
  "completed",
  "no_show",
  "canceled",
  "refunded",
]);

export const sessionStatus = pgEnum("session_status", [
  "scheduled",
  "completed",
  "partial_no_show",
  "both_no_show",
  "canceled",
]);

export const paymentStatus = pgEnum("payment_status", [
  "pending",
  "succeeded_captured",
  "refund_pending",
  "succeeded_refunded",
  "canceled",
]);

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  telegramUserId: bigint("telegram_user_id", { mode: "number" }).notNull(),
  telegramUsername: text("telegram_username"),
  telegramFirstName: text("telegram_first_name"),
  telegramPhotoUrl: text("telegram_photo_url"),
  telegramChatId: bigint("telegram_chat_id", { mode: "number" }),
  noShowCount: integer("no_show_count").notNull().default(0),
  completedSessionsCount: integer("completed_sessions_count").notNull().default(0),
  isBanned: boolean("is_banned").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  uniqueIndex("users_telegram_user_id_idx").on(table.telegramUserId),
]);

export const payments = pgTable("payments", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull().references(() => users.id),
  // booking_id is intentionally not a FK here — slot_bookings.payment_id points
  // back at this row, and Postgres can't have two tables each FK-ing the other
  // without one side being nullable+deferred. The booking is the owning side.
  bookingId: uuid("booking_id"),
  yookassaPaymentId: text("yookassa_payment_id"),
  amountKopeks: integer("amount_kopeks").notNull(),
  status: paymentStatus("status").notNull().default("pending"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  capturedAt: timestamp("captured_at", { withTimezone: true }),
  refundedAt: timestamp("refunded_at", { withTimezone: true }),
  canceledAt: timestamp("canceled_at", { withTimezone: true }),
}, (table) => [
  uniqueIndex("payments_yookassa_payment_id_idx").on(table.yookassaPaymentId),
]);

export const sessions = pgTable("sessions", {
  id: uuid("id").primaryKey().defaultRandom(),
  slotStartAt: timestamp("slot_start_at", { withTimezone: true }).notNull(),
  durationMinutes: integer("duration_minutes").notNull().default(50),
  jitsiRoomSlug: text("jitsi_room_slug").notNull(),
  bookingAId: uuid("booking_a_id").notNull(),
  bookingBId: uuid("booking_b_id").notNull(),
  status: sessionStatus("status").notNull().default("scheduled"),
  userAJoinedAt: timestamp("user_a_joined_at", { withTimezone: true }),
  userBJoinedAt: timestamp("user_b_joined_at", { withTimezone: true }),
  reminderSentAt: timestamp("reminder_sent_at", { withTimezone: true }),
  settledAt: timestamp("settled_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  uniqueIndex("sessions_jitsi_room_slug_idx").on(table.jitsiRoomSlug),
]);

export const slotBookings = pgTable("slot_bookings", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull().references(() => users.id),
  slotStartAt: timestamp("slot_start_at", { withTimezone: true }).notNull(),
  durationMinutes: integer("duration_minutes").notNull().default(50),
  status: bookingStatus("status").notNull().default("pending_payment"),
  paymentId: uuid("payment_id").references(() => payments.id),
  sessionId: uuid("session_id").references(() => sessions.id),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  // Partial, not a plain unique(user_id, slot_start_at): a canceled/refunded/
  // no-show booking must not permanently block the user from ever booking
  // that exact slot again (e.g. they abandon a YooKassa checkout, then come
  // back to pay properly for the same time).
  uniqueIndex("slot_bookings_user_slot_idx")
    .on(table.userId, table.slotStartAt)
    .where(sql`${table.status} in ('pending_payment', 'queued', 'matched')`),
]);

export const processedWebhookEvents = pgTable("processed_webhook_events", {
  id: uuid("id").primaryKey().defaultRandom(),
  yookassaPaymentId: text("yookassa_payment_id").notNull(),
  eventStatus: text("event_status").notNull(),
  processedAt: timestamp("processed_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  uniqueIndex("processed_webhook_events_payment_status_idx").on(
    table.yookassaPaymentId,
    table.eventStatus,
  ),
]);
