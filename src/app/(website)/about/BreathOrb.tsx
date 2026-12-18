"use client";

import { useEffect, useState } from "react";
import { Flower2, Pause, Play } from "lucide-react";
import styles from "./About.module.css";

const PHASES = ["Breathe in", "Hold", "Breathe out", "Hold"] as const;
const PHASE_MS = 4000;

/** A box-breathing guide: 4 seconds in, hold, out, hold. Tap to start or pause. */
export default function BreathOrb() {
  const [running, setRunning] = useState(false);
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => setStep((s) => (s + 1) % PHASES.length), PHASE_MS);
    return () => clearInterval(id);
  }, [running]);

  const toggle = () => {
    setStep(0);
    setRunning((r) => !r);
  };

  return (
    <div className={styles.orbWrap} data-phase={running ? step : "idle"}>
      <div className={styles.orb}>
        <span className={styles.orbHalo} aria-hidden="true" />
        <span className={styles.orbRing} aria-hidden="true" />
        <span className={styles.orbCore}><Flower2 size={56} strokeWidth={1.25} aria-hidden="true" /></span>
      </div>
      <p className={styles.phase} aria-live="polite">{running ? PHASES[step] : "Try a minute of calm"}</p>
      <div className={styles.dots} aria-hidden="true">
        {PHASES.map((phase, i) => (
          <span key={phase + i} className={`${styles.dot} ${running && i === step ? styles.dotOn : ""}`} />
        ))}
      </div>
      <button type="button" className={styles.orbBtn} onClick={toggle} aria-pressed={running}>
        {running ? <Pause size={18} aria-hidden="true" /> : <Play size={18} aria-hidden="true" />}
        {running ? "Pause" : "Start breathing"}
      </button>
    </div>
  );
}