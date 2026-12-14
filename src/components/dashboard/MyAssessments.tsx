"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import PsychologyOutlinedIcon from "@mui/icons-material/PsychologyOutlined";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import RefreshIcon from "@mui/icons-material/Refresh";
import TrendingUpIcon from "@mui/icons-material/TrendingUp";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";
import styles from "./MyAssessments.module.css";

interface AssessmentHistoryItem {
  id: string;
  assessmentTitle: string;
  assessmentSlug: string;
  totalScore: number;
  maximumScore: number;
  resultCategory: string;
  completedAt: string;
}

export default function MyAssessments() {
  const [attempts, setAttempts] = useState<AssessmentHistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/assessments/history")
      .then((res) => {
        if (!res.ok) throw new Error("Failed to load history");
        return res.json();
      })
      .then((data) => {
        if (active) {
          setAttempts(data.attempts || []);
          setLoading(false);
        }
      })
      .catch(() => {
        if (active) {
          setError("Unable to load your wellness assessments.");
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  const latest = attempts[0];
  const previous = attempts[1];
  const scoreDiff =
    latest && previous ? latest.totalScore - previous.totalScore : null;

  return (
    <section className={styles.section} aria-labelledby="my-assessments-heading">
      <div className={styles.headerRow}>
        <div className={styles.titleWrap}>
          <PsychologyOutlinedIcon className={styles.headerIcon} />
          <h2 id="my-assessments-heading" className={styles.heading}>
            My Wellness Assessments
          </h2>
        </div>

        <Link href="/assessment/mental-wellness" className={styles.retakeLink}>
          <RefreshIcon className={styles.linkIcon} />
          <span>Take Assessment</span>
        </Link>
      </div>

      {loading && <p className={styles.statusText}>Loading your assessments...</p>}
      {error && <p className={styles.errorText}>{error}</p>}

      {!loading && !error && attempts.length === 0 && (
        <div className={styles.emptyBox}>
          <p>You haven&apos;t completed any wellness assessments yet.</p>
          <Link href="/assessment/mental-wellness" className={styles.startLink}>
            Start Mental Wellness Assessment
          </Link>
        </div>
      )}

      {!loading && !error && attempts.length > 0 && (
        <>
          {scoreDiff !== null && (
            <div className={styles.comparisonBox}>
              <TrendingUpIcon className={styles.compareIcon} />
              <span>
                Compared to your previous reflection, your latest score is{" "}
                <strong>
                  {scoreDiff > 0
                    ? `+${scoreDiff} points higher`
                    : scoreDiff < 0
                    ? `${Math.abs(scoreDiff)} points lower`
                    : "the same"}
                </strong>{" "}
                ({latest.totalScore}/{latest.maximumScore} vs{" "}
                {previous.totalScore}/{previous.maximumScore}).
              </span>
            </div>
          )}

          <div className={styles.list}>
            {attempts.map((item) => (
              <div key={item.id} className={styles.card}>
                <div className={styles.cardInfo}>
                  <h3 className={styles.cardTitle}>{item.assessmentTitle}</h3>
                  <div className={styles.meta}>
                    <span>
                      {new Date(item.completedAt).toLocaleDateString(undefined, {
                        year: "numeric",
                        month: "short",
                        day: "numeric",
                      })}
                    </span>
                    <span className={styles.dot}>•</span>
                    <span className={styles.categoryBadge}>
                      {item.resultCategory}
                    </span>
                  </div>
                </div>

                <div className={styles.cardRight}>
                  <div className={styles.scoreBox}>
                    <span className={styles.scoreValue}>{item.totalScore}</span>
                    <span className={styles.scoreMax}>/{item.maximumScore}</span>
                  </div>

                  <div className={styles.actions}>
                    <Link
                      href={`/assessment/${item.assessmentSlug}/result/${item.id}`}
                      className={styles.viewBtn}
                    >
                      <VisibilityOutlinedIcon className={styles.btnIcon} />
                      <span>View Result</span>
                    </Link>
                    <Link
                      href={`/assessment/${item.assessmentSlug}`}
                      className={styles.retakeBtn}
                    >
                      <RefreshIcon className={styles.btnIcon} />
                      <span>Retake</span>
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className={styles.note} role="note">
            <InfoOutlinedIcon className={styles.noteIcon} />
            <p>
              Score changes over time are self-reported reflections and should
              not be treated as clinical improvement or deterioration.
            </p>
          </div>
        </>
      )}
    </section>
  );
}
