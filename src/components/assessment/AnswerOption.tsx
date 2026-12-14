"use client";

import React from "react";
import RadioButtonUncheckedIcon from "@mui/icons-material/RadioButtonUnchecked";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import styles from "./AnswerOption.module.css";

interface AnswerOptionProps {
  label: string;
  selected: boolean;
  onSelect: () => void;
}

export default function AnswerOption({
  label,
  selected,
  onSelect,
}: AnswerOptionProps) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      className={`${styles.option} ${selected ? styles.selected : ""}`}
      onClick={onSelect}
    >
      <span className={styles.iconWrap} aria-hidden="true">
        {selected ? (
          <CheckCircleIcon className={styles.iconSelected} />
        ) : (
          <RadioButtonUncheckedIcon className={styles.iconDefault} />
        )}
      </span>
      <span className={styles.label}>{label}</span>
    </button>
  );
}
