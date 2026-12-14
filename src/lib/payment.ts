import Stripe from "stripe";

const stripeSecretKey = process.env.STRIPE_SECRET_KEY;

export const stripe =
  stripeSecretKey && !stripeSecretKey.includes("placeholder")
    ? new Stripe(stripeSecretKey, {
        apiVersion: "2025-02-24.acacia" as Stripe.LatestApiVersion,
      })
    : null;

export function formatUsd(cents: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(cents / 100);
}
