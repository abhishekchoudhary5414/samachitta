"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function LegacyCheckoutRedirect({ courseSlug }: { courseSlug: string }) {
  const router = useRouter();

  useEffect(() => {
    let active = true;
    void fetch("/api/checkout/select", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ courseSlug }),
    }).then((response) => {
      if (!active) return;
      router.replace(response.ok ? "/checkout" : `/courses/${encodeURIComponent(courseSlug)}`);
    }).catch(() => {
      if (active) router.replace(`/courses/${encodeURIComponent(courseSlug)}`);
    });

    return () => { active = false; };
  }, [courseSlug, router]);

  return <p role="status">Preparing your checkout…</p>;
}
