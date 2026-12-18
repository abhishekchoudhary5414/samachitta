"use client";

import React, { useEffect, useState } from "react";
import PsychologyOutlinedIcon from "@mui/icons-material/PsychologyOutlined";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import RefreshIcon from "@mui/icons-material/Refresh";
import DownloadOutlinedIcon from "@mui/icons-material/DownloadOutlined";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import TrendingUpIcon from "@mui/icons-material/TrendingUp";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";
import { downloadAssessmentResultPdf } from "@/lib/assessments/pdf";
import { type AssessmentResultData } from "@/components/assessment/AssessmentResult";
import DashboardAssessmentResult from "@/components/dashboard/DashboardAssessmentResult";
import AssessmentRunner, {
  type RunnerOption,
  type RunnerQuestion,
} from "@/components/assessment/AssessmentRunner";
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

export default function MyAssessments({
  loggedInUser,
}: {
  loggedInUser?: { name: string; email: string } | null;
}) {
  const [attempts, setAttempts] = useState<AssessmentHistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [viewResult, setViewResult] = useState<AssessmentResultData | null>(
    null
  );
  const [loadingResultId, setLoadingResultId] = useState<string | null>(null);
  const [retakeData, setRetakeData] = useState<{
    title: string;
    slug: string;
    questions: RunnerQuestion[];
    answerOptions: RunnerOption[];
  } | null>(null);

  const loadHistory = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/assessments/history");
      if (!res.ok) throw new Error("Failed to load history");
      const data = await res.json();
      setAttempts(data.attempts || []);
    } catch {
      setError("Unable to load your wellness assessments.");
    } finally {
      setLoading(false);
    }
  };

  const handleViewResult = async (attemptId: string) => {
    setLoadingResultId(attemptId);
    try {
      const res = await fetch(`/api/assessments/results/${attemptId}`);
      if (res.ok) {
        const data = await res.json();
        setViewResult(data);
      }
    } finally {
      setLoadingResultId(null);
    }
  };

  const handleStartRetake = async (slug = "mental-wellness") => {
    const res = await fetch(`/api/assessments/${slug}`);
    if (res.ok) {
      const data = await res.json();
      setViewResult(null);
      setRetakeData({
        title: data.title,
        slug: data.slug,
        questions: data.questions,
        answerOptions: data.answerOptions,
      });
    }
  };

  const handleDownloadPdf = async (attemptId: string) => {
    setDownloadingId(attemptId);
    try {
      const res = await fetch(`/api/assessments/results/${attemptId}`);
      if (!res.ok) return;
      const data = await res.json();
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
    } finally {
      setDownloadingId(null);
    }
  };

  useEffect(() => {
    loadHistory();
  }, []);

  const latest = attempts[0];
  const previous = attempts[1];
  const scoreDiff =
    latest && previous ? latest.totalScore - previous.totalScore : null;

  if (retakeData) {
    return (
      <section className={styles.section}>
        <button
          type="button"
          onClick={() => setRetakeData(null)}
          className={styles.viewBtn}
        >
          <ArrowBackIcon className={styles.btnIcon} />
          <span>Back to Wellness Assessments</span>
        </button>
        <AssessmentRunner
          title={retakeData.title}
          slug={retakeData.slug}
          questions={retakeData.questions}
          answerOptions={retakeData.answerOptions}
          loggedInUser={loggedInUser}
          onComplete={async (attemptId) => {
            setRetakeData(null);
            await loadHistory();
            await handleViewResult(attemptId);
          }}
        />
      </section>
    );
  }

  if (viewResult) {
    return (
      <section className={styles.section}>
        <button
          type="button"
          onClick={() => setViewResult(null)}
          className={styles.viewBtn}
        >
          <ArrowBackIcon className={styles.btnIcon} />
          <span>Back to Wellness Assessments</span>
        </button>
        <DashboardAssessmentResult
          data={viewResult}
          onRetake={() => handleStartRetake(viewResult.assessmentSlug)}
        />
      </section>
    );
  }

  return (
    <section className={styles.section} aria-labelledby="my-assessments-heading">
      <div className={styles.headerRow}>
        <div className={styles.titleWrap}>
          <PsychologyOutlinedIcon className={styles.headerIcon} />
          <h2 id="my-assessments-heading" className={styles.heading}>
            My Wellness Assessments
          </h2>
        </div>

        <button
          type="button"
          onClick={() => handleStartRetake("mental-wellness")}
          className={styles.retakeLink}
        >
          <RefreshIcon className={styles.linkIcon} />
          <span>Take Assessment</span>
        </button>
      </div>

      {loading && <p className={styles.statusText}>Loading your assessments...</p>}
      {error && <p className={styles.errorText}>{error}</p>}

      {!loading && !error && attempts.length === 0 && (
        <div className={styles.emptyBox}>
          <p>You haven&apos;t completed any wellness assessments yet.</p>
          <button
            type="button"
            onClick={() => handleStartRetake("mental-wellness")}
            className={styles.startLink}
          >
            Start Mental Wellness Assessment
          </button>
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
                    <button
                      type="button"
                      onClick={() => handleViewResult(item.id)}
                      disabled={loadingResultId === item.id}
                      className={styles.viewBtn}
                    >
                      <VisibilityOutlinedIcon className={styles.btnIcon} />
                      <span>
                        {loadingResultId === item.id
                          ? "Loading..."
                          : "View Result"}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDownloadPdf(item.id)}
                      disabled={downloadingId === item.id}
                      className={styles.viewBtn}
                    >
                      <DownloadOutlinedIcon className={styles.btnIcon} />
                      <span>
                        {downloadingId === item.id ? "PDF..." : "PDF"}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleStartRetake(item.assessmentSlug)}
                      className={styles.retakeBtn}
                    >
                      <RefreshIcon className={styles.btnIcon} />
                      <span>Retake</span>
                    </button>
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
