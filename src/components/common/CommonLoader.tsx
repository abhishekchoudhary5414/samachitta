"use client";

import { useId, useRef, useState } from "react";
import type { CSSProperties, PointerEvent } from "react";
import { Flower2 } from "lucide-react";
import styles from "./CommonLoader.module.css";

interface CommonLoaderProps {
  label?: string;
  compact?: boolean;
}

interface Ripple {
  id: number;
  x: number;
  y: number;
}

const MOTES = [120, 340, 560, 800, 1020, 1250];
const WAVE =
  "M0 16 Q90 0 180 16 T360 16 T540 16 T720 16 T900 16 T1080 16 T1260 16 T1440 16 T1620 16 T1800 16 T1980 16 T2160 16 T2340 16 T2520 16 T2700 16 T2880 16 V120 H0 Z";

const OUTER_PETALS = Array.from({ length: 8 }, (_, i) => i * 45);
const INNER_PETALS = Array.from({ length: 8 }, (_, i) => i * 45 + 22.5);
const SPARKLES = Array.from({ length: 8 }, (_, i) => {
  const a = (i * 45 * Math.PI) / 180;
  return { x: 100 + 96 * Math.cos(a), y: 100 + 96 * Math.sin(a), delay: i * 0.45 };
});

const PETAL = "M100 100 C79 72 80 36 100 12 C120 36 121 72 100 100 Z";
const PETAL_SMALL = "M100 100 C86 80 87 56 100 36 C113 56 114 80 100 100 Z";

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
  const rootRef = useRef<HTMLDivElement>(null);
  const nextId = useRef(0);
  const [hold, setHold] = useState(false);
  const [ripples, setRipples] = useState<Ripple[]>([]);
  const uid = useId().replace(/:/g, "");
  const outerId = `outer-${uid}`;
  const innerId = `inner-${uid}`;

  const handleMove = (e: PointerEvent<HTMLDivElement>) => {
    const el = rootRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    el.style.setProperty("--px", String(((e.clientX - r.left) / r.width - 0.5) * 2));
    el.style.setProperty("--py", String(((e.clientY - r.top) / r.height - 0.5) * 2));
  };

  const handleDown = (e: PointerEvent<HTMLDivElement>) => {
    const el = rootRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const id = nextId.current++;
    const x = ((e.clientX - r.left) / r.width) * 100;
    const y = ((e.clientY - r.top) / r.height) * 100;
    setRipples((list) => [...list.slice(-5), { id, x, y }]);
    setHold(true);
  };

  const release = () => setHold(false);

  return (
    <div
      ref={rootRef}
      className={`${styles.loader} ${compact ? styles.compact : styles.fullscreen}`}
      data-hold={hold}
      role="status"
      aria-live="polite"
      aria-label={label}
      onPointerMove={handleMove}
      onPointerDown={handleDown}
      onPointerUp={release}
      onPointerLeave={release}
      onPointerCancel={release}
    >
      <SceneTop />
      <SceneBottom />

      <div className={styles.ripples} aria-hidden="true">
        {ripples.map((r) => (
          <span
            key={r.id}
            className={styles.ripple}
            style={{ left: `${r.x}%`, top: `${r.y}%` } as CSSProperties}
            onAnimationEnd={() => setRipples((list) => list.filter((x) => x.id !== r.id))}
          />
        ))}
      </div>

      <div className={styles.content}>
        <div className={styles.lotusWrap} aria-hidden="true">
          <span className={styles.glow} />
          <svg className={styles.lotus} viewBox="0 0 200 200" focusable="false">
            <defs>
              <linearGradient id={outerId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" style={{ stopColor: "var(--accent)" }} />
                <stop offset="100%" style={{ stopColor: "var(--primary)" }} />
              </linearGradient>
              <linearGradient id={innerId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" style={{ stopColor: "var(--background)" }} />
                <stop offset="100%" style={{ stopColor: "var(--accent)" }} />
              </linearGradient>
            </defs>

            <g className={styles.orbit}>
              {SPARKLES.map((s, i) => (
                <path
                  key={i}
                  className={styles.sparkle}
                  d="M0 -6 L2.2 0 L0 6 L-2.2 0 Z"
                  transform={`translate(${s.x.toFixed(2)} ${s.y.toFixed(2)})`}
                  style={{ animationDelay: `${s.delay}s` }}
                />
              ))}
            </g>

            <g className={styles.layerOuter}>
              {OUTER_PETALS.map((deg) => (
                <path
                  key={deg}
                  className={styles.petalOuter}
                  d={PETAL}
                  fill={`url(#${outerId})`}
                  transform={`rotate(${deg} 100 100)`}
                />
              ))}
            </g>
            <g className={styles.layerInner}>
              {INNER_PETALS.map((deg) => (
                <path
                  key={deg}
                  className={styles.petalInner}
                  d={PETAL_SMALL}
                  fill={`url(#${innerId})`}
                  transform={`rotate(${deg} 100 100)`}
                />
              ))}
            </g>

            <rect className={styles.seed} x="91" y="91" width="18" height="18" rx="5" transform="rotate(45 100 100)" />
          </svg>
          <Flower2 className={styles.icon} size={20} strokeWidth={1.8} />
        </div>

        <div className={styles.caption}>
          <p className={styles.label}>{label}</p>
          <p className={styles.hint} aria-hidden="true">
            <span className={styles.inhale}>Breathe in</span>
            <span className={styles.exhale}>Breathe out</span>
          </p>
          <span className={styles.bar} aria-hidden="true"><span className={styles.barFill} /></span>
          <p className={styles.tip} aria-hidden="true">Tap or hold to make the lotus bloom</p>
        </div>
      </div>
    </div>
  );
}