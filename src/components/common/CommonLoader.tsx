"use client";

import { useState } from "react";
import styles from "./CommonLoader.module.css";

interface CommonLoaderProps {
  label?: string;
  compact?: boolean;
}

const MOTES = [120, 340, 560, 800, 1020, 1250];
const ORBITS = [0, 1, 2];
const WAVE =
  "M0 16 Q90 0 180 16 T360 16 T540 16 T720 16 T900 16 T1080 16 T1260 16 T1440 16 T1620 16 T1800 16 T1980 16 T2160 16 T2340 16 T2520 16 T2700 16 T2880 16 V120 H0 Z";

function SceneTop() {
  return (
    <svg className={styles.sceneTop} viewBox="0 0 1440 260" preserveAspectRatio="xMidYMin slice" aria-hidden="true" focusable="false">
      <circle className={styles.sunGlow} cx="1120" cy="70" r="170" />
      <circle className={styles.sunCore} cx="1120" cy="70" r="34" />
      <ellipse className={`${styles.mist} ${styles.mistA}`} cx="360" cy="120" rx="320" ry="20" />
      <ellipse className={`${styles.mist} ${styles.mistB}`} cx="900" cy="190" rx="380" ry="16" />
    </svg>
  );
}

/* Full-width, never cropped */
function SceneBottom() {
  return (
    <svg className={styles.sceneBottom} viewBox="0 0 1440 240" aria-hidden="true" focusable="false">
      {MOTES.map((x, i) => (
        <circle key={x} className={styles.mote} cx={x} cy="200" r="3" data-i={i} />
      ))}
      <path className={styles.hillFar} d="M0 130 Q180 40 460 120 T980 100 T1440 120 V240 H0 Z" />
      <path className={styles.hillMid} d="M0 160 Q240 90 560 150 T1100 140 T1440 150 V240 H0 Z" />
      <path className={styles.hillNear} d="M0 190 Q300 140 700 180 T1440 175 V240 H0 Z" />
      <g className={styles.waveBack}><path className={styles.waveDeep} transform="translate(0 196)" d={WAVE} /></g>
      <g className={styles.waveFront}><path className={styles.waveFoam} transform="translate(0 214)" d={WAVE} /></g>
    </svg>
  );
}

export default function CommonLoader({ label = "Loading…", compact = false }: CommonLoaderProps) {
  const [hold, setHold] = useState(false);
  const [burst, setBurst] = useState(0);

  const press = () => {
    setHold(true);
    setBurst((n) => n + 1);
  };
  const release = () => setHold(false);

  return (
    <div
      className={`${styles.loader} ${compact ? styles.compact : styles.fullscreen}`}
      data-hold={hold}
      role="status"
      aria-live="polite"
      aria-label={label}
      onPointerDown={press}
      onPointerUp={release}
      onPointerLeave={release}
      onPointerCancel={release}
    >
      <SceneTop />
      <SceneBottom />

      <div className={styles.content}>
        <div className={styles.stage} aria-hidden="true">
          <span className={styles.glow} />
          {burst > 0 && <span key={burst} className={styles.burst} />}
          <div className={styles.logoBreath}>
            <div className={styles.logoSpin}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className={styles.logo} src="/logo/loader.svg" alt="" draggable={false} />
            </div>
          </div>
        </div>

        <div className={styles.caption}>
          <p className={styles.label}>{label}</p>
          <p className={styles.hint} aria-hidden="true">
            <span className={styles.inhale}>Breathe in</span>
            <span className={styles.exhale}>Breathe out</span>
          </p>
          <span className={styles.bar} aria-hidden="true"><span className={styles.barFill} /></span>
          <p className={styles.tip} aria-hidden="true">Tap or hold the logo to spin it faster</p>
        </div>
      </div>
    </div>
  );
}