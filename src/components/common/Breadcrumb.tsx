"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ChevronRight } from "lucide-react";
import styles from "./Breadcrumb.module.css";

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

export default function Breadcrumb({ items }: { items: BreadcrumbItem[] }) {
  const router = useRouter();

  return (
    <div className={styles.bar}>
      <div className={`container ${styles.inner}`}>
        <button
          type="button"
          onClick={() => router.back()}
          className={styles.backBtn}
          aria-label="Go back to previous page"
        >
          <ArrowLeft size={15} aria-hidden="true" />
          <span>Back</span>
        </button>

        <nav className={styles.nav} aria-label="Breadcrumb">
          {items.map((item, idx) => {
            const isLast = idx === items.length - 1;
            return (
              <span key={item.label} className={styles.segment}>
                {idx > 0 && (
                  <ChevronRight
                    size={14}
                    className={styles.sep}
                    aria-hidden="true"
                  />
                )}
                {item.href && !isLast ? (
                  <Link href={item.href} className={styles.link}>
                    {item.label}
                  </Link>
                ) : (
                  <span
                    className={styles.current}
                    aria-current={isLast ? "page" : undefined}
                  >
                    {item.label}
                  </span>
                )}
              </span>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
