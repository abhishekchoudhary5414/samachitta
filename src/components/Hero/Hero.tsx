"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Cormorant_Garamond } from "next/font/google";
import { ArrowRight, BookOpen, Calendar, Clock, Eye, Flower2, Sparkles, Sun, Users, Wind, type LucideIcon } from "lucide-react";
import MeditatingMan from "./MeditatingMan";
import styles from "./Hero.module.css";

const display = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["500", "600"],
  style: ["normal", "italic"],
  variable: "--font-hero",
});

const PETALS = [-72, -36, 0, 36, 72];
const WAVES = [0, 18, 36];

function HeroBackdrop() {
  return (
    <div className={styles.backdrop} aria-hidden="true">
      <svg className={styles.lotus} viewBox="-200 -200 400 400">
        {[110, 150, 190].map((r) => <circle key={r} r={r} />)}
        {PETALS.map((angle) => (
          <path key={angle} transform={`rotate(${angle} 0 60)`} d="M0 60C-45 15-35-55 0-100C35-55 45 15 0 60Z" />
        ))}
      </svg>

      <svg className={styles.waves} viewBox="0 0 1440 160" preserveAspectRatio="none">
        {WAVES.map((y) => (
          <path key={y} transform={`translate(0 ${y})`} d="M0 70C240 0 480 130 720 70S1200 0 1440 70" />
        ))}
      </svg>
    </div>
  );
}

interface Step {
  Icon: LucideIcon;
  title: string;
  text: string;
}

const STEPS: readonly Step[] = [
  { Icon: BookOpen, title: "Choose your course", text: "Self-paced lessons" },
  { Icon: Clock, title: "Practice daily", text: "10–20 minutes" },
  { Icon: Users, title: "Get support", text: "Live 1-on-1 coaching" },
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

function PracticePicker() {
  const [active, setActive] = useState(0);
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
            onClick={() => setActive(i)}
          >
            <Icon size={20} strokeWidth={1.5} aria-hidden="true" />
            {name}
          </button>
        ))}
      </div>
      <div className={styles.detail} aria-live="polite">
        <p key={name}>{text}</p>
      </div>
      <p className={styles.meta}>10–20 minutes a day, friendly to ET, CT and PT schedules</p>
    </div>
  );
}

function HeroVisual() {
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
          <Image
            src="/images/hero-buddha.jpg"
            alt="Woman meditating on a mossy rock beside a misty mountain lake at sunrise"
            fill
            loading="eager"
            fetchPriority="high"
            sizes="(max-width: 639px) 230vw, 1100px"
          />
        </div>

        <div className={styles.medallion}>
          <MeditatingMan className={styles.man} />
        </div>
      </div>

      <PracticePicker />
    </div>
  );
}

const WORDS = ["calm", "focus", "clarity", "confidence"];

export default function Hero() {
  return (
    <section className={`${styles.hero} ${display.variable}`} aria-labelledby="hero-title">
      <HeroBackdrop />

      <div className={`container ${styles.grid}`}>
        <div className={styles.content}>
          <h1 id="hero-title" className={styles.title}>
            <span className={styles.eyebrow}>
              <Sparkles size={16} strokeWidth={1.75} aria-hidden="true" />
              Guided meditation &amp; manifestation courses
            </span>{" "}
            Calm your mind. <em>Transform your life.</em>
          </h1>

          <p className={styles.lead}>
            Ease everyday stress, build a mindfulness habit that fits real life and turn your
            intentions into daily action. Online courses and 1-on-1 coaching for busy people
            across the US.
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
              Start your practice <ArrowRight size={18} aria-hidden="true" />
            </Link>
            <Link href="/book-session" className="btnSecondary">
              <Calendar size={18} aria-hidden="true" /> Book a 1-on-1 session
            </Link>
          </div>

          <HeroSteps />
        </div>

        <HeroVisual />
      </div>
    </section>
  );
}