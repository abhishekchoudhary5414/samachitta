"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import AssessmentIntro, { type ParticipantInfo } from "./AssessmentIntro";
import AssessmentHeader from "./AssessmentHeader";
import AssessmentProgress from "./AssessmentProgress";
import QuestionCard from "./QuestionCard";
import AssessmentNavigation from "./AssessmentNavigation";
import AssessmentConfirmation from "./AssessmentConfirmation";
import styles from "./AssessmentRunner.module.css";

export interface RunnerQuestion {
  id: string;
  questionOrder: number;
  category: string;
  questionText: string;
}

export interface RunnerOption {
  label: string;
  score: number;
}

interface AssessmentRunnerProps {
  title: string;
  slug: string;
  questions: RunnerQuestion[];
  answerOptions: RunnerOption[];
  loggedInUser?: { name: string; email: string } | null;
  onComplete?: (attemptId: string) => void;
}

export default function AssessmentRunner({
  title,
  slug,
  questions,
  answerOptions,
  loggedInUser,
  onComplete,
}: AssessmentRunnerProps) {
  const router = useRouter();
  const [stage, setStage] = useState<"intro" | "questions" | "confirm">("intro");
  const [participant, setParticipant] = useState<ParticipantInfo>({
    name: loggedInUser?.name || "",
    email: loggedInUser?.email || "",
    phone: "",
  });
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (questions.length === 0) {
    return (
      <div className={styles.emptyState}>
        <p>This assessment currently has no active questions.</p>
      </div>
    );
  }

  const currentQuestion = questions[currentIndex];
  const selectedAnswer = answers[currentQuestion.id];
  const isLastQuestion = currentIndex === questions.length - 1;
  const answeredCount = Object.keys(answers).length;

  const handleSelectAnswer = (label: string) => {
    setAnswers((prev) => ({
      ...prev,
      [currentQuestion.id]: label,
    }));
  };

  const handlePrevious = () => {
    if (currentIndex > 0) {
      setCurrentIndex((prev) => prev - 1);
    }
  };

  const handleNext = () => {
    if (!selectedAnswer) return;
    if (isLastQuestion) {
      setStage("confirm");
    } else {
      setCurrentIndex((prev) => prev + 1);
    }
  };

  const handleSubmit = async () => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    setError(null);

    try {
      const payload = {
        assessmentSlug: slug,
        participantName: participant.name,
        participantEmail: participant.email,
        participantPhone: participant.phone,
        answers: questions.map((q) => ({
          questionId: q.id,
          selectedAnswer: answers[q.id] || "",
        })),
      };

      const res = await fetch("/api/assessments/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to submit assessment. Please try again.");
        setIsSubmitting(false);
        return;
      }

      if (onComplete) {
        onComplete(data.attemptId);
      } else {
        router.push(`/assessment/${slug}/result/${data.attemptId}`);
      }
    } catch {
      setError("Network error while submitting. Please try again.");
      setIsSubmitting(false);
    }
  };

  if (stage === "intro") {
    return (
      <AssessmentIntro
        title={title}
        totalQuestions={questions.length}
        initialParticipant={participant}
        skipParticipantForm={Boolean(loggedInUser)}
        onStart={(info) => {
          setParticipant(info);
          setStage("questions");
        }}
      />
    );
  }

  return (
    <div className={styles.wrapper}>
      {stage === "questions" ? (
        <>
          <AssessmentHeader
            title={title}
            currentStep={currentIndex + 1}
            totalSteps={questions.length}
          />
          <AssessmentProgress
            currentStep={currentIndex + 1}
            totalSteps={questions.length}
          />
          <QuestionCard
            questionNumber={currentIndex + 1}
            category={currentQuestion.category}
            questionText={currentQuestion.questionText}
            options={answerOptions}
            selectedAnswer={selectedAnswer}
            onSelectAnswer={handleSelectAnswer}
          />
          <AssessmentNavigation
            canGoPrevious={currentIndex > 0}
            canGoNext={Boolean(selectedAnswer)}
            isLastQuestion={isLastQuestion}
            onPrevious={handlePrevious}
            onNext={handleNext}
          />
        </>
      ) : (
        <AssessmentConfirmation
          totalQuestions={questions.length}
          answeredCount={answeredCount}
          isSubmitting={isSubmitting}
          error={error}
          onBack={() => setStage("questions")}
          onConfirmSubmit={handleSubmit}
        />
      )}
    </div>
  );
}
