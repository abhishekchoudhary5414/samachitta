"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { MouseEvent, ReactNode } from "react";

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
  const router = useRouter();

  const handleClick = (e: MouseEvent<HTMLAnchorElement>) => {
    if (href === "/dashboard" && typeof window !== "undefined") {
      e.preventDefault();
      try {
        window.sessionStorage.setItem("pendingCoachChat", coachEmail.trim().toLowerCase());
      } catch {
        // Ignore storage errors
      }
      router.push(href);
    }
  };

  return (
    <Link href={href} className={className} onClick={handleClick}>
      {children}
    </Link>
  );
}
