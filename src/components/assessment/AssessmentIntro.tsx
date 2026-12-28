"use client";

import React from "react";
import SpaOutlinedIcon from "@mui/icons-material/SpaOutlined";
import QuizOutlinedIcon from "@mui/icons-material/QuizOutlined";
import AccessTimeOutlinedIcon from "@mui/icons-material/AccessTimeOutlined";
import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircle";
import BoltOutlinedIcon from "@mui/icons-material/BoltOutlined";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import { normalizePhoneNumber } from "@/lib/phone";
import styles from "./AssessmentIntro.module.css";

export interface ParticipantInfo {
  name: string;
  email: string;
  phone: string;
  marketingConsent: boolean;
}

interface AssessmentIntroProps {
  title: string;
  totalQuestions: number;
  initialParticipant?: ParticipantInfo;
  skipParticipantForm?: boolean;
  onStart: (participant: ParticipantInfo) => void;
}

export default function AssessmentIntro({
  title,
  totalQuestions,
  initialParticipant,
  skipParticipantForm = false,
  onStart,
}: AssessmentIntroProps) {
  const [name, setName] = React.useState(initialParticipant?.name || "");
  const [email, setEmail] = React.useState(initialParticipant?.email || "");
  const [phone, setPhone] = React.useState(initialParticipant?.phone || "");
  const [marketingConsent, setMarketingConsent] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2) {
      setError("Please enter your full name.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError("Please enter a valid email address.");
      return;
    }
    const normalizedPhone = normalizePhoneNumber(phone);
    if (!normalizedPhone) {
      setError("Please enter a valid phone number.");
      return;
    }
    setError(null);
    onStart({
      name: name.trim(),
      email: email.trim(),
      phone: normalizedPhone,
      marketingConsent,
    });
  };
  return (
    <section className={styles.wrapper} aria-labelledby="assessment-intro-heading">
      <div className={styles.card}>
        <div className={styles.badge}>
          <SpaOutlinedIcon className={styles.badgeIcon} />
          <span>Self-Reflection Tool</span>
        </div>

        <h1 id="assessment-intro-heading" className={styles.heading}>
          {title}
        </h1>

        <p className={styles.subheading}>
          Take a moment to understand your emotional well-being, thoughts, and
          overall mental wellness.
        </p>

        <div className={styles.descriptionBox}>
          <p className={styles.description}>
            This assessment consists of {totalQuestions} carefully designed
            questions covering different aspects of everyday mental and emotional
            well-being.
          </p>
          <p className={styles.description}>
            There are no right or wrong answers. Select the response that best
            describes how you have generally felt during the past two weeks.
          </p>
        </div>

        <div className={styles.metaGrid}>
          <div className={styles.metaItem}>
            <QuizOutlinedIcon className={styles.metaIcon} />
            <div>
              <span className={styles.metaValue}>{totalQuestions} Questions</span>
              <span className={styles.metaLabel}>Step-by-step</span>
            </div>
          </div>

          <div className={styles.metaItem}>
            <AccessTimeOutlinedIcon className={styles.metaIcon} />
            <div>
              <span className={styles.metaValue}>Approximately 3–5 Minutes</span>
              <span className={styles.metaLabel}>At your own pace</span>
            </div>
          </div>

          <div className={styles.metaItem}>
            <CheckCircleOutlineIcon className={styles.metaIcon} />
            <div>
              <span className={styles.metaValue}>4 Answer Options</span>
              <span className={styles.metaLabel}>Simple scale</span>
            </div>
          </div>

          <div className={styles.metaItem}>
            <BoltOutlinedIcon className={styles.metaIcon} />
            <div>
              <span className={styles.metaValue}>Instant Results</span>
              <span className={styles.metaLabel}>Personalized insights</span>
            </div>
          </div>
        </div>

        <div className={styles.disclaimer} role="note">
          <InfoOutlinedIcon className={styles.disclaimerIcon} />
          <p>
            This is a self-reflection tool designed to help you understand your
            general well-being. It is not a clinical diagnosis or a substitute
            for professional mental health assessment.
          </p>
        </div>

        {skipParticipantForm ? (
          <div className={styles.participantForm}>
            <label className={styles.consentField}>
              <input
                type="checkbox"
                checked={marketingConsent}
                onChange={(event) => setMarketingConsent(event.target.checked)}
              />
              <span>
                I agree to receive occasional SamaChitta wellbeing and course updates by email.
              </span>
            </label>
            <div className={styles.actions}>
              <button
                type="button"
                className={styles.startButton}
                onClick={() =>
                  onStart({
                    name: initialParticipant?.name || "",
                    email: initialParticipant?.email || "",
                    phone: "",
                    marketingConsent,
                  })
                }
              >
                <span>Start Assessment</span>
                <ArrowForwardIcon className={styles.buttonIcon} />
              </button>
            </div>
          </div>
        ) : (
        <form onSubmit={handleSubmit} className={styles.participantForm}>
          <div className={styles.formGrid}>
            <div className={styles.field}>
              <label htmlFor="participant-name" className={styles.label}>
                Full Name
              </label>
              <input
                id="participant-name"
                type="text"
                placeholder="Enter your name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className={styles.input}
              />
            </div>

            <div className={styles.field}>
              <label htmlFor="participant-email" className={styles.label}>
                Email Address
              </label>
              <input
                id="participant-email"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className={styles.input}
              />
            </div>

            <div className={styles.field}>
              <label htmlFor="participant-phone" className={styles.label}>
                Phone Number
              </label>
              <input
                id="participant-phone"
                type="tel"
                placeholder="+1 (555) 000-0000"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                required
                className={styles.input}
              />
            </div>
          </div>

          <label className={styles.consentField}>
            <input
              type="checkbox"
              checked={marketingConsent}
              onChange={(event) => setMarketingConsent(event.target.checked)}
            />
            <span>
              I agree to receive occasional SamaChitta wellbeing and course updates by email.
            </span>
          </label>

          {error && (
            <p className={styles.errorText} role="alert">
              {error}
            </p>
          )}

          <div className={styles.actions}>
            <button type="submit" className={styles.startButton}>
              <span>Start Assessment</span>
              <ArrowForwardIcon className={styles.buttonIcon} />
            </button>
          </div>
        </form>
        )}
      </div>
    </section>
  );
}
