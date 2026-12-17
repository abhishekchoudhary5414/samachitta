"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import PsychologyOutlinedIcon from "@mui/icons-material/PsychologyOutlined";
import styles from "./FloatingAssessmentButton.module.css";

export default function FloatingAssessmentButton() {
  const pathname = usePathname();

  if (pathname?.startsWith("/assessment")) {
    return null;
  }

  return (
    <Link
      href="/assessment/mental-wellness"
      className={styles.floatingBtn}
      aria-label="Take Mental Wellness Assessment"
    >
      <PsychologyOutlinedIcon className={styles.icon} />
      <span className={styles.label}>Wellness Checkup</span>
    </Link>
  );
}
