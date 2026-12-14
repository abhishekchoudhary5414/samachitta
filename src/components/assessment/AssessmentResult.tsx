"use client";

import React, { useState } from "react";
import Link from "next/link";
import CalendarTodayOutlinedIcon from "@mui/icons-material/CalendarTodayOutlined";
import RefreshIcon from "@mui/icons-material/Refresh";
import DownloadOutlinedIcon from "@mui/icons-material/DownloadOutlined";
import SchoolOutlinedIcon from "@mui/icons-material/SchoolOutlined";
import DashboardOutlinedIcon from "@mui/icons-material/DashboardOutlined";
import BookmarkAddedOutlinedIcon from "@mui/icons-material/BookmarkAddedOutlined";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";
import ScoreIndicator from "./ScoreIndicator";
import QuestionBreakdown, { type BreakdownItem } from "./QuestionBreakdown";
import WellnessRecommendations, {
  type RecommendationItem,
} from "./WellnessRecommendations";
import { downloadAssessmentResultPdf } from "@/lib/assessments/pdf";
import styles from "./AssessmentResult.module.css";

export interface AssessmentResultData {
  attemptId: string;
  assessmentTitle: string;
  assessmentSlug: string;
  totalScore: number;
  minimumScore: number;
  maximumScore: number;
  completedAt: string;
  isGuest: boolean;
  canClaim: boolean;
  category: {
    key: string;
    label: string;
    title: string;
    description: string;
  };
  breakdown: BreakdownItem[];
  recommendations: RecommendationItem[];
}

interface AssessmentResultProps {
  data: AssessmentResultData;
}

export default function AssessmentResult({ data }: AssessmentResultProps) {
  const [claimed, setClaimed] = useState(!data.isGuest);
  const [claiming, setClaiming] = useState(false);

  const handleDownloadPdf = () => {
    downloadAssessmentResultPdf({
      assessmentTitle: data.assessmentTitle,
      completedAt: data.completedAt,
      totalScore: data.totalScore,
      maximumScore: data.maximumScore,
      categoryLabel: data.category.label,
      categoryTitle: data.category.title,
      categoryDescription: data.category.description,
      answers: data.breakdown,
      recommendations: data.recommendations,
    });
  };

  const handleClaim = async () => {
    setClaiming(true);
    try {
      const res = await fetch("/api/assessments/claim", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ attemptId: data.attemptId }),
      });
      if (res.ok) {
        setClaimed(true);
      }
    } finally {
      setClaiming(false);
    }
  };

  const formattedDate = new Date(data.completedAt).toLocaleDateString(
    undefined,
    {
      year: "numeric",
      month: "long",
      day: "numeric",
    }
  );

  return (
    <div className={styles.container}>
      {/* A. Score Overview */}
      <section className={styles.overviewCard} aria-labelledby="result-heading">
        <div className={styles.overviewGrid}>
          <ScoreIndicator
            score={data.totalScore}
            maxScore={data.maximumScore}
          />

          <div className={styles.overviewContent}>
            <div className={styles.topMeta}>
              <span className={styles.categoryBadge}>
                {data.category.label}
              </span>
              <span className={styles.date}>
                <CalendarTodayOutlinedIcon className={styles.dateIcon} />
                <span>{formattedDate}</span>
              </span>
            </div>

            <h1 id="result-heading" className={styles.title}>
              {data.category.title}
            </h1>

            <p className={styles.scoreLine}>
              Total Score:{" "}
              <strong>
                {data.totalScore} / {data.maximumScore}
              </strong>
            </p>

            <p className={styles.description}>{data.category.description}</p>
          </div>
        </div>

        <div className={styles.disclaimer} role="note">
          <InfoOutlinedIcon className={styles.disclaimerIcon} />
          <p>
            These are proposed self-reflection score bands, not clinically
            validated thresholds. This result is not a medical diagnosis.
          </p>
        </div>

        {!claimed && (
          <div className={styles.saveBanner}>
            <div className={styles.saveText}>
              <BookmarkAddedOutlinedIcon className={styles.saveIcon} />
              <span>
                Want to keep track of your wellness reflections over time?
              </span>
            </div>
            {data.canClaim ? (
              <button
                type="button"
                className={styles.saveButton}
                onClick={handleClaim}
                disabled={claiming}
              >
                {claiming ? "Saving..." : "Save Result to My Account"}
              </button>
            ) : (
              <div className={styles.authLinks}>
                <Link
                  href={`/login?redirect=/assessment/${data.assessmentSlug}/result/${data.attemptId}`}
                  className={styles.saveButton}
                >
                  Log in to Save
                </Link>
                <Link
                  href={`/register?redirect=/assessment/${data.assessmentSlug}/result/${data.attemptId}`}
                  className={styles.registerLink}
                >
                  Create Account
                </Link>
              </div>
            )}
          </div>
        )}
      </section>

      {/* D. Result Actions */}
      <div className={styles.actionsBar}>
        <Link
          href={`/assessment/${data.assessmentSlug}`}
          className={styles.secondaryBtn}
        >
          <RefreshIcon className={styles.btnIcon} />
          <span>Retake Assessment</span>
        </Link>

        <button
          type="button"
          className={styles.secondaryBtn}
          onClick={handleDownloadPdf}
        >
          <DownloadOutlinedIcon className={styles.btnIcon} />
          <span>Download Result as PDF</span>
        </button>

        <Link href="/courses" className={styles.primaryBtn}>
          <SchoolOutlinedIcon className={styles.btnIcon} />
          <span>Explore Recommended Courses</span>
        </Link>

        <Link href="/dashboard" className={styles.secondaryBtn}>
          <DashboardOutlinedIcon className={styles.btnIcon} />
          <span>Go to My Dashboard</span>
        </Link>
      </div>

      {/* B. Individual Question Breakdown */}
      <QuestionBreakdown items={data.breakdown} />

      {/* C. Personalized Recommendations */}
      <WellnessRecommendations recommendations={data.recommendations} />
    </div>
  );
}
