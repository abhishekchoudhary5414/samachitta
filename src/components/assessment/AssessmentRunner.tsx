"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Leaf } from "lucide-react";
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

type Stage = "intro" | "questions" | "confirm";

/* ---------- Scene data ---------- */
const range = (n: number) => Array.from({ length: n }, (_, i) => i);

/* Terrain is tiled far beyond the view so it always spans 100% of the width. */
const TILES = range(10).map((i) => (i - 4) * 720);
const RAYS = range(12).map((i) => i * 30);
const TERRACES = [216, 240, 262] as const;
const PETALS = [-70, -46, -22, 0, 22, 46, 70] as const;
const PADS = [
  [610, 298],
  [830, 300],
  [680, 306],
  [780, 292],
] as const;
const FIREFLIES = [
  [200, 220],
  [520, 210],
  [640, 262],
  [810, 250],
  [900, 214],
  [1180, 240],
] as const;
const TREES = [
  { x: 420, y: 238, s: 1 },
  { x: 130, y: 238, s: 0.75 },
  { x: 1330, y: 240, s: 0.8 },
] as const;

/* Prayer flags hang along a quadratic curve between two poles. */
const FLAG_CURVE = [
  [960, 146],
  [1045, 176],
  [1130, 152],
] as const;
const FLAGS = range(9).map((i) => {
  const t = (i + 1) / 10;
  const u = 1 - t;
  const point = (k: 0 | 1) =>
    Math.round((u * u * FLAG_CURVE[0][k] + 2 * u * t * FLAG_CURVE[1][k] + t * t * FLAG_CURVE[2][k]) * 10) / 10;
  return { x: point(0), y: point(1) };
});

const CLOUD = "M-46 8Q-54 -4 -38 -6Q-36 -22 -16 -20Q-2 -34 18 -22Q40 -24 42 -6Q58 -4 50 8Z";

/** A tree whose canopy grows as the person moves through the assessment. */
function Tree({ x, y, s }: { x: number; y: number; s: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path className={styles.trunk} d="M-9 0Q-6 -30 -14 -52L-4 -44Q-2 -62 -6 -80L8 -52Q12 -40 22 -54L10 -28Q8 -12 11 0Z" />
      <g className={styles.canopy}>
        <ellipse className={styles.leafDark} cx="0" cy="-100" rx="46" ry="34" />
        <ellipse className={styles.leafLight} cx="-34" cy="-80" rx="28" ry="22" />
        <ellipse className={styles.leafLight} cx="34" cy="-82" rx="28" ry="22" />
        <ellipse className={styles.leafDark} cx="0" cy="-70" rx="40" ry="24" />
      </g>
    </g>
  );
}

/** Full-width sky: clouds and birds cross the section, leaves and petals drift down. */
function Sky() {
  return (
    <div className={styles.sky} aria-hidden="true">
      <div className={styles.clouds}>
        {range(3).map((i) => (
          <svg key={i} className={styles.cloud} viewBox="0 0 120 50" focusable="false">
            <g transform="translate(60 30)">
              <path className={styles.cloudShade} d={CLOUD} transform="translate(0 4)" />
              <path className={styles.cloudBody} d={CLOUD} />
            </g>
          </svg>
        ))}
      </div>
      <div className={styles.birds}>
        {range(3).map((i) => (
          <svg key={i} className={styles.bird} viewBox="0 0 30 14" focusable="false">
            <path className={styles.wing} d="M2 8Q8 0 15 8Q22 0 28 8" />
          </svg>
        ))}
      </div>
      <div className={styles.leaves}>
        {range(8).map((i) => (
          <svg key={i} className={styles.leaf} viewBox="0 0 24 24" focusable="false">
            <path className={styles.leafShape} d="M2 22C2 10 10 2 22 2C22 14 14 22 2 22Z" />
            <path className={styles.leafVein} d="M4 20L16 8" />
          </svg>
        ))}
      </div>
    </div>
  );
}

/**
 * Bottom: a sunrise over terraced hills that spans 100% of the width. The sun rises, the trees
 * grow and the lotus blooms as the person answers more questions (driven by data-bloom on the shell).
 */
function Scene() {
  return (
    <svg className={styles.scene} viewBox="360 0 720 320" preserveAspectRatio="xMidYMax meet" aria-hidden="true" focusable="false">
      {TILES.map((t) => (
        <path key={`far-${t}`} className={styles.mountainFar} transform={`translate(${t} 0)`} d="M0 320V140L110 80L200 120L300 60L420 126L520 90L620 122L720 140V320Z" />
      ))}

      <g transform="translate(720 170)">
        <g className={styles.sun}>
          <circle className={styles.sunGlow} cx="0" cy="0" r="92" />
          <g className={styles.rays}>
            {RAYS.map((a) => (
              <line key={a} className={styles.ray} x1="0" y1="-52" x2="0" y2="-110" transform={`rotate(${a})`} />
            ))}
          </g>
          <circle className={styles.sunCore} cx="0" cy="0" r="34" />
        </g>
      </g>

      {TILES.map((t) => (
        <path key={`mid-${t}`} className={styles.mountainMid} transform={`translate(${t + 360} 0)`} d="M0 320V176L100 146L210 172L330 130L450 174L580 150L720 176V320Z" />
      ))}
      {TERRACES.map((y, i) =>
        TILES.map((t) => (
          <path key={`terrace-${i}-${t}`} className={styles[`terrace${i}`]} transform={`translate(${t} 0)`} d={`M0 ${y}Q180 ${y - 14} 360 ${y}T720 ${y}V320H0Z`} />
        )),
      )}

      {TREES.map(({ x, y, s }) => (
        <Tree key={x} x={x} y={y} s={s} />
      ))}

      {/* Prayer flags */}
      <path className={styles.pole} d="M960 240V140M1130 240V148" />
      <path className={styles.string} d="M960 146Q1045 176 1130 152" />
      <g className={styles.flags}>
        {FLAGS.map(({ x, y }, i) => (
          <g key={x} transform={`translate(${x} ${y})`}>
            <rect className={`${styles.flag} ${styles[`flag${i % 5}`]}`} x="-7" y="0" width="14" height="16" rx="1.5" />
          </g>
        ))}
      </g>

      {/* Pond and lotus */}
      <ellipse className={styles.pondBase} cx="720" cy="296" rx="244" ry="28" />
      <ellipse className={styles.pond} cx="720" cy="296" rx="240" ry="26" />
      <ellipse className={styles.pondDeep} cx="720" cy="299" rx="180" ry="16" />
      <g className={styles.ripples}>
        {range(3).map((i) => (
          <ellipse key={i} cx="720" cy="298" rx="90" ry="10" />
        ))}
      </g>
      {PADS.map(([x, y]) => (
        <ellipse key={x} className={styles.pad} cx={x} cy={y} rx="16" ry="4" />
      ))}
      <g transform="translate(720 300)">
        <g className={styles.lotus}>
          <g className={styles.petals}>
            {PETALS.map((a) => (
              <path key={a} className={styles.petal} transform={`rotate(${a})`} d="M0 0C-12 -12 -12 -34 0 -52C12 -34 12 -12 0 0Z" />
            ))}
          </g>
          <circle className={styles.lotusCore} cx="0" cy="-10" r="6" />
        </g>
      </g>

      <g className={styles.fireflies}>
        {FIREFLIES.map(([x, y]) => (
          <circle key={x} className={styles.firefly} cx={x} cy={y} r="3" />
        ))}
      </g>
    </svg>
  );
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
  const shellRef = useRef<HTMLElement>(null);
  const [stage, setStage] = useState<Stage>("intro");
  const [participant, setParticipant] = useState<ParticipantInfo>({
    name: loggedInUser?.name || "",
    email: loggedInUser?.email || "",
    phone: "",
    marketingConsent: false,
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

  /* 0 = intro, 1-4 = answering, 5 = confirm. Drives the sunrise, trees and lotus in CSS. */
  const bloom =
    stage === "intro" ? 0 : stage === "confirm" ? 5 : 1 + Math.floor((answeredCount / questions.length) * 4);

  /* Bring the top of the runner back into view after a step change on small screens. */
  const revealTop = () => {
    const el = shellRef.current;
    if (el && el.getBoundingClientRect().top < 0) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const handleSelectAnswer = (label: string) => {
    setAnswers((prev) => ({ ...prev, [currentQuestion.id]: label }));
  };

  const handlePrevious = () => {
    if (currentIndex > 0) {
      setCurrentIndex((prev) => prev - 1);
      revealTop();
    }
  };

  const handleNext = () => {
    if (!selectedAnswer) return;
    if (isLastQuestion) {
      setStage("confirm");
    } else {
      setCurrentIndex((prev) => prev + 1);
    }
    revealTop();
  };

  const handleSubmit = async () => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    setError(null);

    try {
      const res = await fetch("/api/assessments/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          assessmentSlug: slug,
          participantName: participant.name,
          participantEmail: participant.email,
          participantPhone: participant.phone,
          marketingConsent: participant.marketingConsent,
          answers: questions.map((q) => ({
            questionId: q.id,
            selectedAnswer: answers[q.id] || "",
          })),
        }),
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

  return (
    <section ref={shellRef} className={styles.shell} data-bloom={bloom} aria-label={`${title} assessment`}>
      <Sky />

      <div key={stage} className={styles.stage}>
        {stage === "intro" && (
          <AssessmentIntro
            title={title}
            totalQuestions={questions.length}
            initialParticipant={participant}
            skipParticipantForm={Boolean(loggedInUser)}
            onStart={(info) => {
              setParticipant(info);
              setStage("questions");
              revealTop();
            }}
          />
        )}

        {stage === "questions" && (
          <>
            <AssessmentHeader title={title} currentStep={currentIndex + 1} totalSteps={questions.length} />
            <AssessmentProgress currentStep={currentIndex + 1} totalSteps={questions.length} />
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
            <p className={styles.hint}>
              <Leaf size={16} aria-hidden="true" />
              There are no right or wrong answers. Choose what feels true today.
            </p>
          </>
        )}

        {stage === "confirm" && (
          <AssessmentConfirmation
            totalQuestions={questions.length}
            answeredCount={answeredCount}
            isSubmitting={isSubmitting}
            error={error}
            onBack={() => {
              setStage("questions");
              revealTop();
            }}
            onConfirmSubmit={handleSubmit}
          />
        )}
      </div>

      <Scene />
    </section>
  );
}