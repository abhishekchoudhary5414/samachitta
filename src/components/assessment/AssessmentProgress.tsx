"use client";

import React from "react";
import styles from "./AssessmentProgress.module.css";

interface AssessmentProgressProps {
  currentStep: number;
  totalSteps: number;
}

export default function AssessmentProgress({
  currentStep,
  totalSteps,
}: AssessmentProgressProps) {
  const percentage = Math.round((currentStep / totalSteps) * 100);

  return (
    <div
      className={styles.track}
      role="progressbar"
      aria-valuenow={currentStep}
      aria-valuemin={1}
      aria-valuemax={totalSteps}
      aria-label={`Question ${currentStep} of ${totalSteps}`}
    >
      <div
        className={styles.fill}
        style={{ width: `${percentage}%` }}
      />
    </div>
  );
}
