"use client";

import React from "react";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import CheckIcon from "@mui/icons-material/Check";
import styles from "./AssessmentNavigation.module.css";

interface AssessmentNavigationProps {
  canGoPrevious: boolean;
  canGoNext: boolean;
  isLastQuestion: boolean;
  onPrevious: () => void;
  onNext: () => void;
}

export default function AssessmentNavigation({
  canGoPrevious,
  canGoNext,
  isLastQuestion,
  onPrevious,
  onNext,
}: AssessmentNavigationProps) {
  return (
    <div className={styles.nav}>
      <button
        type="button"
        className={styles.prevButton}
        onClick={onPrevious}
        disabled={!canGoPrevious}
      >
        <ArrowBackIcon className={styles.icon} />
        <span>Previous</span>
      </button>

      <button
        type="button"
        className={styles.nextButton}
        onClick={onNext}
        disabled={!canGoNext}
      >
        <span>{isLastQuestion ? "Review & Submit" : "Next"}</span>
        {isLastQuestion ? (
          <CheckIcon className={styles.icon} />
        ) : (
          <ArrowForwardIcon className={styles.icon} />
        )}
      </button>
    </div>
  );
}
