"use client";

import React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ArrowLeft, ChevronRight } from "lucide-react";
import styles from "./PageBreadcrumb.module.css";

const LABEL_MAP: Record<string, string> = {
  about: "About",
  courses: "Courses",
  meditations: "Guided Meditations",
  "book-session": "Book a Session",
  contact: "Contact",
  assessment: "Assessment",
  "mental-wellness": "Mental Wellness",
  result: "Result",
  coaches: "Life Coaches",
  "privacy-policy": "Privacy Policy",
  terms: "Terms & Conditions",
  faq: "FAQ",
  disclaimer: "Disclaimer",
  "refund-policy": "Refund Policy",
  checkout: "Checkout",
  payment: "Payment",
};

function formatSegment(seg: string): string {
  if (LABEL_MAP[seg]) return LABEL_MAP[seg];
  return seg
    .split("-")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

export default function PageBreadcrumb() {
  const pathname = usePathname();
  const router = useRouter();

  if (
    !pathname ||
    pathname === "/" ||
    pathname.startsWith("/admin") ||
    pathname.startsWith("/dashboard") ||
    pathname.startsWith("/coach")
  ) {
    return null;
  }

  const segments = pathname.split("/").filter(Boolean);

  return (
    <div className={styles.bar}>
      <div className={styles.inner}>
        <button
          type="button"
          onClick={() => {
            if (window.history.length > 1) {
              router.back();
            } else {
              router.push("/");
            }
          }}
          className={styles.backBtn}
        >
          <ArrowLeft size={15} aria-hidden="true" />
          <span>Back</span>
        </button>

        <nav aria-label="Breadcrumb" className={styles.crumbs}>
          <Link href="/" className={styles.crumbLink}>
            Home
          </Link>
          {segments.map((seg, idx) => {
            const href = "/" + segments.slice(0, idx + 1).join("/");
            const isLast = idx === segments.length - 1;
            const label = formatSegment(seg);
            return (
              <React.Fragment key={href}>
                <ChevronRight
                  size={14}
                  className={styles.sep}
                  aria-hidden="true"
                />
                {isLast ? (
                  <span className={styles.current} aria-current="page">
                    {label}
                  </span>
                ) : (
                  <Link href={href} className={styles.crumbLink}>
                    {label}
                  </Link>
                )}
              </React.Fragment>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
