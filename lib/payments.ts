import { and, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { payments } from "@/db/schema";
import { createRefund } from "@/lib/yookassa";

/**
 * Refunds a captured deposit. Claims the row first (succeeded_captured ->
 * refund_pending) so two concurrent callers (e.g. an unmatched-slot sweep
 * racing a manual retry) can't both fire a refund for the same payment.
 */
export async function refundPayment(paymentId: string): Promise<boolean> {
  const claimed = await db
    .update(payments)
    .set({ status: "refund_pending" })
    .where(and(eq(payments.id, paymentId), eq(payments.status, "succeeded_captured")))
    .returning();

  const payment = claimed[0];
  if (!payment?.yookassaPaymentId) return false;

  const ok = await createRefund(payment.yookassaPaymentId, payment.amountKopeks / 100);

  await db
    .update(payments)
    .set(
      ok
        ? { status: "succeeded_refunded", refundedAt: sql`now()` }
        // Revert the claim so a later manual/automatic retry can pick it back up.
        : { status: "succeeded_captured" },
    )
    .where(eq(payments.id, paymentId));

  return ok;
}
