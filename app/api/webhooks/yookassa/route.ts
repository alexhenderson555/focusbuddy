import { NextRequest, NextResponse } from "next/server";
import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { payments, processedWebhookEvents, slotBookings } from "@/db/schema";
import { fetchPayment } from "@/lib/yookassa";
import { isYookassaSourceIp } from "@/lib/yookassa-ip-allowlist";
import { attemptMatch } from "@/lib/matching";
import { notifyMatch } from "@/lib/notifications";

function clientIp(request: NextRequest): string {
  const forwardedFor = request.headers.get("x-forwarded-for");
  return forwardedFor?.split(",")[0]?.trim() ?? "";
}

/** True if a payment_id was newly claimed; false if already processed. */
async function claimWebhookEvent(yookassaPaymentId: string, eventStatus: string): Promise<boolean> {
  try {
    await db.insert(processedWebhookEvents).values({ yookassaPaymentId, eventStatus });
    return true;
  } catch (err) {
    if (isUniqueViolation(err)) return false;
    throw err;
  }
}

function isUniqueViolation(err: unknown): boolean {
  return typeof err === "object" && err !== null && "code" in err && (err as { code?: string }).code === "23505";
}

export async function POST(request: NextRequest) {
  if (!isYookassaSourceIp(clientIp(request))) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  const event: string | undefined = body?.event;
  const paymentId: string | undefined = body?.object?.id;
  if (!event || !paymentId) {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  }

  // The body above is only a hint of what to look up — everything we act on
  // comes from this authoritative re-fetch, keyed with our own credentials.
  const verified = await fetchPayment(paymentId);
  if (!verified) {
    return NextResponse.json({ error: "unverifiable" }, { status: 400 });
  }

  if (verified.status === "succeeded" && verified.paid) {
    await handleSucceeded(verified);
  } else if (verified.status === "canceled") {
    await handleCanceled(verified);
  }

  return NextResponse.json({ ok: true });
}

async function handleSucceeded(verified: Awaited<ReturnType<typeof fetchPayment>> & object) {
  const ourPaymentId = verified.metadata?.paymentId;
  if (!ourPaymentId) return;

  const [payment] = await db.select().from(payments).where(eq(payments.id, ourPaymentId)).limit(1);
  if (!payment) return;

  const paidKopeks = Math.round(Number(verified.amount.value) * 100);
  if (paidKopeks !== payment.amountKopeks) return;

  const isNewClaim = await claimWebhookEvent(verified.id, "succeeded");
  if (!isNewClaim) return; // Redelivery of an already-credited event — no-op.

  await db
    .update(payments)
    .set({ status: "succeeded_captured", capturedAt: sql`now()`, yookassaPaymentId: verified.id })
    .where(eq(payments.id, payment.id));

  const [booking] = await db
    .update(slotBookings)
    .set({ status: "queued", updatedAt: sql`now()` })
    .where(eq(slotBookings.paymentId, payment.id))
    .returning();
  if (!booking) return;

  const match = await attemptMatch(booking.id);
  if (match) {
    await notifyMatch(match.session, match.bookingA, match.bookingB);
  }
}

async function handleCanceled(verified: Awaited<ReturnType<typeof fetchPayment>> & object) {
  const ourPaymentId = verified.metadata?.paymentId;
  if (!ourPaymentId) return;

  const isNewClaim = await claimWebhookEvent(verified.id, "canceled");
  if (!isNewClaim) return;

  const [payment] = await db.select().from(payments).where(eq(payments.id, ourPaymentId)).limit(1);
  if (!payment) return;

  await db
    .update(payments)
    .set({ status: "canceled", canceledAt: sql`now()` })
    .where(eq(payments.id, payment.id));

  await db
    .update(slotBookings)
    .set({ status: "canceled", updatedAt: sql`now()` })
    .where(eq(slotBookings.paymentId, payment.id));
}
