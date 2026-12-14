"use client";

import React from "react";
import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircle";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import SendIcon from "@mui/icons-material/Send";
import styles from "./AssessmentConfirmation.module.css";

interface AssessmentConfirmationProps {
  totalQuestions: number;
  answeredCount: number;
  isSubmitting: boolean;
  error: string | null;
  onBack: () => void;
  onConfirmSubmit: () => void;
}

export default function AssessmentConfirmation({
  totalQuestions,
  answeredCount,
  isSubmitting,
  error,
  onBack,
  onConfirmSubmit,
}: AssessmentConfirmationProps) {
  return (
    <div className={styles.card} role="region" aria-label="Confirm submission">
      <div className={styles.iconCircle}>
        <CheckCircleOutlineIcon className={styles.icon} />
      </div>

      <h2 className={styles.title}>Ready to Submit Your Assessment?</h2>
      <p className={styles.subtitle}>
        You have answered {answeredCount} of {totalQuestions} questions. Once
        submitted, we will calculate your score and prepare your personalized
        wellness reflection.
      </p>

      {error && (
        <div className={styles.errorBox} role="alert">
          {error}
        </div>
      )}

      <div className={styles.actions}>
        <button
          type="button"
          className={styles.backButton}
          onClick={onBack}
          disabled={isSubmitting}
        >
          <ArrowBackIcon className={styles.btnIcon} />
          <span>Review Answers</span>
        </button>

        <button
          type="button"
          className={styles.submitButton}
          onClick={onConfirmSubmit}
          disabled={isSubmitting}
        >
          <span>{isSubmitting ? "Calculating..." : "Submit Assessment"}</span>
          <SendIcon className={styles.btnIcon} />
        </button>
      </div>
    </div>
  );
}
