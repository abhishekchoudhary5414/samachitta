"use client";

import React from "react";
import styles from "./AssessmentHeader.module.css";

interface AssessmentHeaderProps {
  title: string;
  currentStep: number;
  totalSteps: number;
}

export default function AssessmentHeader({
  title,
  currentStep,
  totalSteps,
}: AssessmentHeaderProps) {
  return (
    <header className={styles.header}>
      <div className={styles.titleRow}>
        <h1 className={styles.title}>{title}</h1>
        <span className={styles.counter} aria-live="polite">
          Question {currentStep} of {totalSteps}
        </span>
      </div>
    </header>
  );
}
