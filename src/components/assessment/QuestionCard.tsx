"use client";

import React from "react";
import AnswerOption from "./AnswerOption";
import styles from "./QuestionCard.module.css";

interface QuestionCardProps {
  questionNumber: number;
  category: string;
  questionText: string;
  options: Array<{ label: string; score: number }>;
  selectedAnswer: string | undefined;
  onSelectAnswer: (label: string) => void;
}

export default function QuestionCard({
  questionNumber,
  category,
  questionText,
  options,
  selectedAnswer,
  onSelectAnswer,
}: QuestionCardProps) {
  return (
    <div key={questionNumber} className={styles.card}>
      <span className={styles.category}>{category}</span>
      <h2 className={styles.questionText}>{questionText}</h2>
      <p className={styles.prompt}>
        Select the option that best describes how you have generally felt during
        the past two weeks.
      </p>

      <div
        className={styles.optionsGrid}
        role="radiogroup"
        aria-label={questionText}
      >
        {options.map((opt) => (
          <AnswerOption
            key={opt.label}
            label={opt.label}
            selected={selectedAnswer === opt.label}
            onSelect={() => onSelectAnswer(opt.label)}
          />
        ))}
      </div>
    </div>
  );
}
