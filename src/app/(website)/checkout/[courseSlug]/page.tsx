"use client";

import { use, useEffect } from "react";
import { useRouter } from "next/navigation";

/**
 * Legacy /checkout/[courseSlug] entry.
 * Selects the course server-side, then moves to /checkout.
 * (LegacyCheckoutRedirect was merged into this file.)
 */
export default function CheckoutPage({
  params,
}: {
  params: Promise<{ courseSlug: string }>;
}) {
  const { courseSlug } = use(params);
  const router = useRouter();

  useEffect(() => {
    let active = true;
    const fallback = `/courses/${encodeURIComponent(courseSlug)}`;

    fetch("/api/checkout/select", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ courseSlug }),
    })
      .then((res) => active && router.replace(res.ok ? "/checkout" : fallback))
      .catch(() => active && router.replace(fallback));

    return () => {
      active = false;
    };
  }, [courseSlug, router]);

  return <p role="status">Preparing your checkout…</p>;
}