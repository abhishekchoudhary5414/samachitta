"use client";

import { useEffect, type ReactNode } from "react";

export default function ResourceStatsRefresh({ ids, children }: { ids: string[]; children: ReactNode }) {
  const key = ids.join(",");
  useEffect(() => {
    if (!key) return;
    let disposed = false;
    const refresh = () => {
      if (disposed || document.visibilityState === "hidden") return;
      void fetch(`/api/free-resources/stats?ids=${encodeURIComponent(key)}`, {
        cache: "no-store",
      })
        .then((response) => response.ok ? response.json() as Promise<{ resources: Array<{ id: string; viewCount: number; downloadCount: number; likeCount: number; liked: boolean }> }> : null)
        .then((data) => {
          if (disposed) return;
          data?.resources.forEach((resource) => {
            window.dispatchEvent(new CustomEvent("free-resource-stats", { detail: resource }));
          });
        })
        .catch((error: unknown) => {
          if (!disposed && error instanceof Error && error.name !== "AbortError") {
            console.error("Could not refresh free resource statistics.", error);
          }
        });
    };
    refresh();
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      disposed = true;
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [key]);

  return <>{children}</>;
}
