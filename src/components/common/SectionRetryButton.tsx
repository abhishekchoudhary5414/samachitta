"use client";

import { useRouter } from "next/navigation";

export default function SectionRetryButton() {
  const router = useRouter();
  return (
    <button type="button" className="btnSecondary" onClick={() => router.refresh()}>
      Try again
    </button>
  );
}
