"use client";

import Link from "next/link";
import type { ReactNode } from "react";

interface CoachChatLinkProps {
  href: string;
  coachEmail: string;
  className?: string;
  children: ReactNode;
}

export default function CoachChatLink({
  href,
  coachEmail,
  className,
  children,
}: CoachChatLinkProps) {
  const handleClick = () => {
    if (href === "/dashboard" && typeof window !== "undefined") {
      try {
        window.sessionStorage.setItem("pendingCoachChat", coachEmail.trim().toLowerCase());
      } catch {
        // Ignore storage errors
      }
    }
  };

  return (
    <Link href={href} className={className} onClick={handleClick}>
      {children}
    </Link>
  );
}
