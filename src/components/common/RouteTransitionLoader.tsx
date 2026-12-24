"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import CommonLoader from "./CommonLoader";
import styles from "./RouteTransitionLoader.module.css";

export default function RouteTransitionLoader() {
  const pathname = usePathname();
  const loaderRef = useRef<HTMLDivElement>(null);
  const previousPathRef = useRef(pathname);

  useEffect(() => {
    if (previousPathRef.current !== pathname) {
      loaderRef.current?.classList.remove(styles.visible);
      previousPathRef.current = pathname;
    }
  }, [pathname]);

  useEffect(() => {
    let fallbackTimer: ReturnType<typeof setTimeout> | null = null;

    const showLoader = () => {
      loaderRef.current?.classList.add(styles.visible);
      if (fallbackTimer) clearTimeout(fallbackTimer);
      fallbackTimer = setTimeout(() => {
        loaderRef.current?.classList.remove(styles.visible);
      }, 12000);
    };

    const hideLoader = () => {
      if (fallbackTimer) clearTimeout(fallbackTimer);
      loaderRef.current?.classList.remove(styles.visible);
    };

    const handleClick = (event: MouseEvent) => {
      const target = event.target;
      if (!(target instanceof Element)) return;

      const link = target.closest("a[href]");
      if (!link) return;

      const href = link.getAttribute("href");
      if (!href || href.startsWith("http") || href.startsWith("mailto:") || href.startsWith("tel:") || href.startsWith("#")) return;

      const destination = new URL(href, window.location.href);
      if (destination.origin !== window.location.origin) return;
      if (destination.pathname === window.location.pathname && !destination.search) return;

      showLoader();
    };

    document.addEventListener("click", handleClick, true);
    window.addEventListener("popstate", showLoader);
    window.addEventListener("beforeunload", showLoader);
    window.addEventListener("common-loader:start", showLoader);
    window.addEventListener("common-loader:end", hideLoader);

    return () => {
      if (fallbackTimer) clearTimeout(fallbackTimer);
      document.removeEventListener("click", handleClick, true);
      window.removeEventListener("popstate", showLoader);
      window.removeEventListener("beforeunload", showLoader);
      window.removeEventListener("common-loader:start", showLoader);
      window.removeEventListener("common-loader:end", hideLoader);
    };
  }, []);

  return (
    <div ref={loaderRef} className={styles.wrapper} aria-hidden="true">
      <CommonLoader label="Relax Your Mind by SamaChitta" />
    </div>
  );
}
