import { randomUUID } from "node:crypto";

const YOOKASSA_API = "https://api.yookassa.ru/v3";

function credentials(): { shopId: string; secretKey: string } {
  const shopId = process.env.YOOKASSA_SHOP_ID;
  const secretKey = process.env.YOOKASSA_SECRET_KEY;
  if (!shopId || !secretKey) throw new Error("YooKassa credentials are not set");
  return { shopId, secretKey };
}

function authHeader(): string {
  const { shopId, secretKey } = credentials();
  return `Basic ${Buffer.from(`${shopId}:${secretKey}`).toString("base64")}`;
}

export interface YookassaPayment {
  id: string;
  status: "pending" | "waiting_for_capture" | "succeeded" | "canceled";
  paid: boolean;
  amount: { value: string; currency: string };
  metadata: Record<string, string>;
}

export async function createDepositPayment(params: {
  amountRub: number;
  description: string;
  returnUrl: string;
  metadata: Record<string, string>;
}): Promise<{ id: string; confirmationUrl: string }> {
  const res = await fetch(`${YOOKASSA_API}/payments`, {
    method: "POST",
    headers: {
      Authorization: authHeader(),
      "Content-Type": "application/json",
      "Idempotence-Key": randomUUID(),
    },
    body: JSON.stringify({
      amount: { value: params.amountRub.toFixed(2), currency: "RUB" },
      capture: true,
      confirmation: { type: "redirect", return_url: params.returnUrl },
      description: params.description,
      metadata: params.metadata,
    }),
  });

  if (!res.ok) {
    throw new Error(`YooKassa create payment failed: ${res.status} ${await res.text()}`);
  }

  const data = await res.json();
  const confirmationUrl = data?.confirmation?.confirmation_url;
  if (!data?.id || !confirmationUrl) {
    throw new Error("YooKassa create payment response missing id/confirmation_url");
  }
  return { id: data.id, confirmationUrl };
}

/**
 * The only trustworthy source of payment state. Webhook bodies are
 * attacker-spoofable (anyone can POST JSON to our endpoint), so callers
 * should extract nothing but the payment id from a webhook and re-fetch it
 * here before acting on it.
 */
export async function fetchPayment(paymentId: string): Promise<YookassaPayment | null> {
  const res = await fetch(`${YOOKASSA_API}/payments/${paymentId}`, {
    headers: { Authorization: authHeader() },
  });
  if (!res.ok) return null;
  return res.json();
}

export async function createRefund(paymentId: string, amountRub: number): Promise<boolean> {
  const res = await fetch(`${YOOKASSA_API}/refunds`, {
    method: "POST",
    headers: {
      Authorization: authHeader(),
      "Content-Type": "application/json",
      "Idempotence-Key": randomUUID(),
    },
    body: JSON.stringify({
      payment_id: paymentId,
      amount: { value: amountRub.toFixed(2), currency: "RUB" },
    }),
  });
  return res.ok;
}
