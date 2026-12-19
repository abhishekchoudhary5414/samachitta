"use client";

import React from "react";
import type { CoachTab } from "./CoachSidebar";
import styles from "./CoachHeader.module.css";

const TAB_TITLES: Record<CoachTab, string> = {
  overview: "Coach Overview",
  students: "My Assigned Students",
  availability: "Availability",
  courses: "My Assigned Courses",
  notes: "Private Session Notes",
  profile: "My Profile",
};

export default function CoachHeader({
  activeTab,
  userName,
  designation,
}: {
  activeTab: CoachTab;
  userName: string;
  designation?: string;
}) {
  return (
    <header className={styles.header}>
      <div>
        <h1 className={styles.title}>{TAB_TITLES[activeTab]}</h1>
        <p className={styles.subtitle}>
          Welcome back, {userName}
          {designation ? ` • ${designation}` : ""}
        </p>
      </div>
    </header>
  );
}
