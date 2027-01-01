"use client";

import { useState } from "react";
import Link from "next/link";
import { Cormorant_Garamond } from "next/font/google";
import { BookOpen, Calendar, Clock, Eye, Flower2, Sparkles, Sun, Users, Wind, type LucideIcon } from "lucide-react";
import HeroBackground from "./HeroBackground";
import MeditationScene from "./MeditationScene";
import styles from "./Hero.module.css";

const display = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["500", "600"],
  style: ["normal", "italic"],
  variable: "--font-hero",
});

interface Step {
  Icon: LucideIcon;
  title: string;
  text: string;
}

const STEPS: readonly Step[] = [
  { Icon: BookOpen, title: "Choose Your Course", text: "Self-paced Lessons" },
  { Icon: Clock, title: "Practice Daily", text: "10–20 Minutes" },
  { Icon: Users, title: "Measure Your Growth", text: "Personal Coaching Sessions" },
];

function HeroSteps() {
  return (
    <ol className={styles.steps} aria-label="How it works">
      {STEPS.map(({ Icon, title, text }) => (
        <li key={title} className={styles.step}>
          <span className={styles.icon}>
            <Icon size={20} strokeWidth={1.5} aria-hidden="true" />
          </span>
          <strong className={styles.stepTitle}>{title}</strong>
          <span className={styles.stepText}>{text}</span>
        </li>
      ))}
    </ol>
  );
}

interface Practice {
  name: string;
  Icon: LucideIcon;
  text: string;
}

const PRACTICES: readonly Practice[] = [
  { name: "Meditate", Icon: Flower2, text: "Guided meditation to quiet a busy mind." },
  { name: "Breathe", Icon: Wind, text: "Simple breathwork you can use between meetings." },
  { name: "Visualize", Icon: Eye, text: "Picture your goals clearly and in detail." },
  { name: "Manifest", Icon: Sun, text: "Turn intentions into small daily actions." },
];

interface PickerProps {
  active: number;
  onSelect: (index: number) => void;
}

function PracticePicker({ active, onSelect }: PickerProps) {
  const { name, text } = PRACTICES[active];

  return (
    <div className={styles.card}>
      <div className={styles.options} data-active={active} role="group" aria-label="Explore our practices">
        <span className={styles.indicator} aria-hidden="true" />
        {PRACTICES.map(({ name, Icon }, i) => (
          <button
            key={name}
            type="button"
            className={styles.option}
            aria-pressed={active === i}
            onClick={() => onSelect(i)}
          >
            <Icon size={20} strokeWidth={1.5} aria-hidden="true" />
            {name}
          </button>
        ))}
      </div>
      <div className={styles.detail} aria-live="polite">
        <p key={name}>{text}</p>
      </div>
      {/* <p className={styles.meta}>10–20 minutes a day, friendly to ET, CT and PT schedules</p> */}
    </div>
  );
}

function HeroVisual() {
  const [active, setActive] = useState(0);

  return (
    <div className={styles.visual}>
      <div className={styles.stage}>
        <svg className={styles.halo} viewBox="-200 -200 400 400" aria-hidden="true">
          <circle r="196" strokeDasharray="2 9" />
          <circle r="174" />
          <circle className={styles.dot} cy="-174" r="6" />
          <circle className={styles.dot} cy="174" r="3" />
        </svg>

        <div className={styles.arch}>
          <MeditationScene practice={PRACTICES[active].name} />
        </div>
      </div>

      <PracticePicker active={active} onSelect={setActive} />
    </div>
  );
}

const WORDS = ["calm", "focus", "clarity", "confidence"];

export default function Hero() {
  return (
    <section className={`${styles.hero} ${display.variable}`} aria-labelledby="hero-title">
      <HeroBackground />

      <div className={`container ${styles.grid}`}>
        <div className={styles.content}>
          <h1 id="hero-title" className={styles.title}>
            <span className={styles.eyebrow}>
              <Sparkles size={16} strokeWidth={1.75} aria-hidden="true" />
              Guided meditation &amp; manifestation courses
            </span>{" "}
            Balance Your Thought. <em>Transform your life.</em>
          </h1>

          <p className={styles.lead}>
            Ease everyday stress, balance your thoughts, build a mindfulness habit that fits real
            life and transform your life through daily action. Online courses and 1-on-1 coaching
            for busy people across the World.
          </p>

          <p className={styles.rotator}>
            Make more room for{" "}
            <span className={styles.srOnly}>calm, focus, clarity and confidence.</span>
            <span className={styles.words} aria-hidden="true">
              {WORDS.map((word) => <span key={word}>{word}</span>)}
            </span>
          </p>

          <div className={styles.actions}>
            <Link href="/courses" className="btnPrimary">
              Book a 1 : 1 Session <Calendar size={18} aria-hidden="true" />
            </Link>
            <Link href="/assessment/mental-wellness" className="btnSecondary">
              <Calendar size={18} aria-hidden="true" /> Wellness Checkup
            </Link>
          </div>

          <HeroSteps />
        </div>

        <HeroVisual />
      </div>
    </section>
  );
}