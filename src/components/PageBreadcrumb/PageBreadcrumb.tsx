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

export type BreadcrumbItem = { label: string; href?: string };

function formatSegment(seg: string): string {
  if (LABEL_MAP[seg]) return LABEL_MAP[seg];
  return seg
    .split("-")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

export default function PageBreadcrumb({ items }: { items?: BreadcrumbItem[] }) {
  const pathname = usePathname();
  const router = useRouter();

  if (
    (!items && (!pathname || pathname === "/" || pathname.startsWith("/admin") || pathname.startsWith("/dashboard") || pathname.startsWith("/coach")))
  ) {
    return null;
  }

  const segments = pathname?.split("/").filter(Boolean) ?? [];

  // City landing pages render their own validated breadcrumb trail; the generic
  // segment links would point to unpublished country/state routes.
  if (!items && segments[0] === "courses" && segments.length === 5) return null;

  const crumbs = items ?? segments.map((segment, index) => ({
    label: formatSegment(segment),
    href: index < segments.length - 1 ? `/${segments.slice(0, index + 1).join("/")}` : undefined,
  }));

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
          {crumbs.map((crumb, idx) => {
            const isLast = idx === crumbs.length - 1;
            return (
              <React.Fragment key={`${crumb.href ?? "current"}-${crumb.label}`}>
                <ChevronRight
                  size={14}
                  className={styles.sep}
                  aria-hidden="true"
                />
                {isLast ? (
                  <span className={styles.current} aria-current="page">{crumb.label}</span>
                ) : crumb.href ? (
                  <Link href={crumb.href} className={styles.crumbLink}>{crumb.label}</Link>
                ) : (
                  <span className={styles.crumbLink}>{crumb.label}</span>
                )}
              </React.Fragment>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
