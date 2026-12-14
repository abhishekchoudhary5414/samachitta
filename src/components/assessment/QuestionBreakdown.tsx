"use client";

import React from "react";
import styles from "./QuestionBreakdown.module.css";

export interface BreakdownItem {
  questionId: string;
  questionOrder: number;
  category: string;
  questionText: string;
  selectedAnswer: string;
  score: number;
}

interface QuestionBreakdownProps {
  items: BreakdownItem[];
}

export default function QuestionBreakdown({ items }: QuestionBreakdownProps) {
  return (
    <section className={styles.section} aria-labelledby="breakdown-heading">
      <h2 id="breakdown-heading" className={styles.heading}>
        Individual Question Breakdown
      </h2>

      <div className={styles.tableWrapper}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>Assessment Area</th>
              <th>Response</th>
              <th className={styles.scoreCol}>Score</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr key={item.questionId}>
                <td>
                  <span className={styles.category}>{item.category}</span>
                  <span className={styles.questionText}>{item.questionText}</span>
                </td>
                <td>
                  <span className={styles.answerBadge}>{item.selectedAnswer}</span>
                </td>
                <td className={styles.scoreCol}>
                  <span className={styles.scoreValue}>{item.score}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
