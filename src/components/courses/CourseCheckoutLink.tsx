"use client";

import { useState, type MouseEvent, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

type CourseCheckoutLinkProps = {
  courseSlug: string;
  className: string;
  children: ReactNode;
  tabIndex?: number;
  onError?: (message: string) => void;
};

export default function CourseCheckoutLink({
  courseSlug,
  className,
  children,
  tabIndex,
  onError,
}: CourseCheckoutLinkProps) {
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleClick = async (event: MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault();
    if (loading) return;

    setLoading(true);
    try {
      const response = await fetch("/api/checkout/select", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ courseSlug }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to prepare checkout.");
      router.push("/checkout");
    } catch (error) {
      onError?.(error instanceof Error ? error.message : "Unable to prepare checkout.");
      setLoading(false);
    }
  };

  return (
    <Link
      href="/checkout"
      onClick={handleClick}
      className={className}
      tabIndex={tabIndex}
      aria-busy={loading}
      aria-disabled={loading || undefined}
    >
      {loading ? "Preparing checkout…" : children}
    </Link>
  );
}
