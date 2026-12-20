import { Flower2 } from "lucide-react";
import styles from "./CommonLoader.module.css";

interface CommonLoaderProps {
  label?: string;
  compact?: boolean;
}

const MOTES = [120, 340, 560, 800, 1020, 1250];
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

function SceneBottom() {
  return (
    <svg className={styles.sceneBottom} viewBox="0 0 1440 240" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">
      {MOTES.map((x, i) => (
        <circle key={x} className={styles.mote} cx={x} cy="200" r="3" data-i={i} />
      ))}
      <path className={styles.hillFar} d="M-100 130 Q180 40 460 120 T980 100 T1540 120 V240 H-100 Z" />
      <path className={styles.hillMid} d="M-100 160 Q240 90 560 150 T1100 140 T1540 150 V240 H-100 Z" />
      <path className={styles.hillNear} d="M-100 190 Q300 140 700 180 T1540 175 V240 H-100 Z" />
      <g className={styles.waveBack}><path className={styles.waveDeep} transform="translate(0 196)" d={WAVE} /></g>
      <g className={styles.waveFront}><path className={styles.waveFoam} transform="translate(0 214)" d={WAVE} /></g>
    </svg>
  );
}

export default function CommonLoader({ label = "Loading…", compact = false }: CommonLoaderProps) {
  return (
    <div
      className={`${styles.loader} ${compact ? styles.compact : styles.fullscreen}`}
      role="status"
      aria-live="polite"
      aria-label={label}
    >
      <SceneTop />
      <SceneBottom />

      <div className={styles.content}>
        <div className={styles.orb} aria-hidden="true">
          <span className={styles.halo} />
          <svg className={styles.dial} viewBox="0 0 120 120" focusable="false">
            <circle className={styles.track} cx="60" cy="60" r="52" />
            <g className={styles.spin}>
              <circle className={styles.arc} cx="60" cy="60" r="52" pathLength={100} />
              <circle className={styles.dot} cx="60" cy="8" r="4" />
            </g>
          </svg>
          <span className={styles.breathe}><Flower2 className={styles.icon} size={30} strokeWidth={1.6} /></span>
        </div>

        <p className={styles.label}>{label}</p>
        <p className={styles.hint} aria-hidden="true">
          <span className={styles.inhale}>Breathe in</span>
          <span className={styles.exhale}>Breathe out</span>
        </p>
      </div>
    </div>
  );
}