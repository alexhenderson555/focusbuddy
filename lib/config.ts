// Launching deposit-free to remove friction for the first cohort — no
// no-show penalty yet. Flip via env once there's enough volume to justify
// the payment integration risk; the YooKassa flow below stays wired up.
export const DEPOSITS_ENABLED = process.env.DEPOSITS_ENABLED === "true";

export const SESSION_DURATION_MINUTES = 50;
export const DEPOSIT_AMOUNT_RUB = 199;
export const DEPOSIT_AMOUNT_KOPEKS = DEPOSIT_AMOUNT_RUB * 100;

export const BOOKING_WINDOW_DAYS = 7;
export const SETTLEMENT_GRACE_MINUTES = 10;
export const JOIN_WINDOW_EARLY_MINUTES = 5;
export const CANCEL_MIN_NOTICE_MINUTES = 15;
export const REMINDER_MINUTES_BEFORE = 15;
export const UNMATCHED_REFUND_LEAD_MINUTES = 10;
export const NO_SHOW_BAN_THRESHOLD = 3;
export const MATCH_SWEEP_INTERVAL_SECONDS = 60;

export const ADMIN_TELEGRAM_USER_IDS = (process.env.ADMIN_TELEGRAM_USER_IDS ?? "")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean)
  .map(Number);
