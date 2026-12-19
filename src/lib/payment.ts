export function getRazorpayConfig() {
  const keyId =
    process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID?.trim() ||
    process.env.RAZORPAY_KEY_ID?.trim() ||
    "";
  const keySecret =
    process.env.RAZORPAY_SECRET_KEY_ID?.trim() ||
    process.env.RAZORPAY_KEY_SECRET?.trim() ||
    "";
  const isConfigured = Boolean(keyId && keySecret);
  return { keyId, keySecret, isConfigured };
}

export async function createRazorpayOrder(params: {
  amountCents: number;
  currency?: string;
  receipt: string;
}) {
  const { keyId, keySecret, isConfigured } = getRazorpayConfig();
  if (!isConfigured) {
    return null;
  }

  const auth = Buffer.from(`${keyId}:${keySecret}`).toString("base64");
  const res = await fetch("https://api.razorpay.com/v1/orders", {
    method: "POST",
    headers: {
      Authorization: `Basic ${auth}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      amount: params.amountCents,
      currency: params.currency || "USD",
      receipt: params.receipt,
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Razorpay order creation failed: ${errText}`);
  }

  return (await res.json()) as {
    id: string;
    amount: number;
    currency: string;
    receipt: string;
  };
}

export function formatUsd(cents: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(cents / 100);
}

export function getPaymentMinimumCents(currency: string): number {
  // Razorpay minimum charge amounts are 100 minor units for INR and
  // 50 minor units for USD/EUR/GBP; use those boundaries to avoid
  // creating gateway orders that will always be rejected.
  return currency === "INR" ? 100 : 50;
}
