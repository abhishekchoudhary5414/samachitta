"use client";

import React from "react";
import styles from "./CoachOverview.module.css";

export default function CoachOverview({
  assignedStudentsCount,
  activeAssignmentsCount,
  assignedCoursesCount,
  notesCount,
}: {
  assignedStudentsCount: number;
  activeAssignmentsCount: number;
  assignedCoursesCount: number;
  notesCount: number;
}) {
  return (
    <div className={styles.grid}>
      <div className={styles.card}>
        <span className={styles.label}>Assigned Students</span>
        <strong className={styles.value}>{assignedStudentsCount}</strong>
      </div>
      <div className={styles.card}>
        <span className={styles.label}>Active Assignments</span>
        <strong className={styles.value}>{activeAssignmentsCount}</strong>
      </div>
      <div className={styles.card}>
        <span className={styles.label}>Assigned Courses</span>
        <strong className={styles.value}>{assignedCoursesCount}</strong>
      </div>
      <div className={styles.card}>
        <span className={styles.label}>Session Notes</span>
        <strong className={styles.value}>{notesCount}</strong>
      </div>
    </div>
  );
}
