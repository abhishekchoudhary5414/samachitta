"use client";

import React from "react";
import CalendarTodayOutlinedIcon from "@mui/icons-material/CalendarTodayOutlined";
import RefreshIcon from "@mui/icons-material/Refresh";
import DownloadOutlinedIcon from "@mui/icons-material/DownloadOutlined";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";
import ScoreIndicator from "@/components/assessment/ScoreIndicator";
import QuestionBreakdown from "@/components/assessment/QuestionBreakdown";
import WellnessRecommendations from "@/components/assessment/WellnessRecommendations";
import type { AssessmentResultData } from "@/components/assessment/AssessmentResult";
import { downloadAssessmentResultPdf } from "@/lib/assessments/pdf";
import styles from "./DashboardAssessmentResult.module.css";

interface DashboardAssessmentResultProps {
  data: AssessmentResultData;
  onRetake: () => void;
}

export default function DashboardAssessmentResult({
  data,
  onRetake,
}: DashboardAssessmentResultProps) {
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

  const formattedDate = new Date(data.completedAt).toLocaleDateString(
    undefined,
    {
      year: "numeric",
      month: "long",
      day: "numeric",
    }
  );

  return (
    <div className={styles.wrapper}>
      <div className={styles.overviewCard}>
        <div className={styles.overviewTop}>
          <ScoreIndicator
            score={data.totalScore}
            maxScore={data.maximumScore}
          />

          <div className={styles.overviewBody}>
            <div className={styles.metaRow}>
              <span className={styles.badge}>{data.category.label}</span>
              <span className={styles.date}>
                <CalendarTodayOutlinedIcon fontSize="inherit" />
                <span>{formattedDate}</span>
              </span>
            </div>

            <h3 className={styles.title}>{data.category.title}</h3>
            <p className={styles.scoreLine}>
              Total Score:{" "}
              <strong>
                {data.totalScore} / {data.maximumScore}
              </strong>
            </p>
            <p className={styles.description}>{data.category.description}</p>

            <div className={styles.actions}>
              <button
                type="button"
                onClick={onRetake}
                className={styles.primaryBtn}
              >
                <RefreshIcon fontSize="small" />
                <span>Retake Assessment</span>
              </button>
              <button
                type="button"
                onClick={handleDownloadPdf}
                className={styles.secondaryBtn}
              >
                <DownloadOutlinedIcon fontSize="small" />
                <span>Download PDF</span>
              </button>
            </div>
          </div>
        </div>

        <div className={styles.disclaimer} role="note">
          <InfoOutlinedIcon className={styles.disclaimerIcon} />
          <p>
            These are proposed self-reflection score bands, not clinically
            validated thresholds. This result is not a medical diagnosis.
          </p>
        </div>
      </div>

      <QuestionBreakdown items={data.breakdown} />
      <WellnessRecommendations recommendations={data.recommendations} />
    </div>
  );
}
