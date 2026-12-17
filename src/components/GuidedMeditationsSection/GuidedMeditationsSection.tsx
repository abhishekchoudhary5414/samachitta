"use client";

import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, Clock, Headphones, Pause, Play } from "lucide-react";
import styles from "./GuidedMeditationsSection.module.css";

export interface MeditationItem {
  id: string;
  title: string;
  slug: string;
  category: string;
  description: string;
  durationMinutes: number;
  audioUrl: string;
}

interface GuidedMeditationsSectionProps {
  meditations: MeditationItem[];
}

const ALL = "All";

/* ---------- Scene data ---------- */
const CLOUD = "M0 44Q-2 22 22 22Q28 0 54 6Q74 -8 92 12Q122 8 124 44Z";
const STAR = "M0 -7L2 -2L7 0L2 2L0 7L-2 2L-7 0L-2 -2Z";
const PETALS = [-62, -32, 0, 32, 62] as const;
const RINGS = [0, 1, 2] as const;
const SKY_CLOUDS = [
  { x: 120, y: 90, s: 0.9 },
  { x: 640, y: 40, s: 0.7 },
  { x: 900, y: 150, s: 0.8 },
] as const;
const LEAF_X = [260, 700, 1020] as const;
const SPARKLES = [
  [420, 110],
  [820, 70],
  [1000, 220],
  [560, 230],
] as const;
const LOTUSES = [
  { x: 250, y: 150, s: 0.9 },
  { x: 560, y: 160, s: 0.75 },
  { x: 880, y: 152, s: 0.85 },
  { x: 1190, y: 158, s: 0.8 },
] as const;
const REEDS = [
  { x: 90, s: 1.1 },
  { x: 400, s: 0.8 },
  { x: 1040, s: 0.9 },
  { x: 1350, s: 1.1 },
] as const;

/** Seamless wave: 4 periods wide so the layer can slide by exactly two. */
const wave = (base: number, amp: number) =>
  `M0 ${base}Q180 ${base - amp} 360 ${base}` +
  Array.from({ length: 7 }, (_, i) => `T${720 + i * 360} ${base}`).join("") +
  "V200H0Z";

const WAVE_BACK = wave(112, 40);
const WAVE_MID = wave(136, 36);
const WAVE_FRONT = wave(164, 30);

/** Background: sun with sound rings, clouds, falling leaves and sparkles. */
function Sky() {
  return (
    <svg className={styles.sky} viewBox="0 0 1440 400" preserveAspectRatio="xMidYMin slice" aria-hidden="true" focusable="false">
      <circle className={styles.sunGlow} cx="1180" cy="100" r="150" />
      {RINGS.map((i) => (
        <circle key={i} className={styles.ring} cx="1180" cy="100" r="60" />
      ))}
      <circle className={styles.sunCore} cx="1180" cy="100" r="44" />

      <g className={styles.clouds}>
        {SKY_CLOUDS.map(({ x, y, s }) => (
          <g key={x} transform={`translate(${x} ${y}) scale(${s})`}>
            <path className={styles.cloud} d={CLOUD} />
          </g>
        ))}
      </g>

      <g className={styles.leaves}>
        {LEAF_X.map((x) => (
          <g key={x} transform={`translate(${x} 20)`}>
            <path className={styles.leaf} d="M0 0C10 -10 24 -4 26 12C12 16 2 12 0 0Z" />
          </g>
        ))}
      </g>

      <g className={styles.sparkles}>
        {SPARKLES.map(([x, y]) => (
          <g key={x} transform={`translate(${x} ${y})`}>
            <path className={styles.sparkle} d={STAR} />
          </g>
        ))}
      </g>
    </svg>
  );
}

/** Bottom: flowing water with floating lotuses and swaying reeds. */
function Shore() {
  return (
    <svg className={styles.shore} viewBox="0 0 1440 200" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">
      <path className={styles.waveBack} d={WAVE_BACK} />
      <path className={styles.waveMid} d={WAVE_MID} />

      {REEDS.map(({ x, s }) => (
        <g key={x} transform={`translate(${x} 175) scale(${s})`}>
          <g className={styles.reed}>
            <path className={styles.stem} d="M0 0Q-8 -60 -2 -120" />
            <path className={styles.stem} d="M14 0Q22 -50 16 -96" />
            <path className={styles.cattail} d="M-2 -122V-92" />
            <path className={styles.cattail} d="M16 -98V-72" />
          </g>
        </g>
      ))}

      {LOTUSES.map(({ x, y, s }) => (
        <g key={x} transform={`translate(${x} ${y}) scale(${s})`}>
          <g className={styles.lotus}>
            <ellipse className={styles.pad} cx="0" cy="3" rx="32" ry="7" />
            {PETALS.map((a) => (
              <path key={a} className={styles.petal} transform={`rotate(${a})`} d="M0 0C-9 -10 -9 -26 0 -38C9 -26 9 -10 0 0Z" />
            ))}
            <circle className={styles.lotusCore} cx="0" cy="-8" r="4" />
          </g>
        </g>
      ))}

      <path className={styles.waveFront} d={WAVE_FRONT} />
    </svg>
  );
}

interface CardProps {
  item: MeditationItem;
  isPlaying: boolean;
  progress: number;
  onToggle: (item: MeditationItem) => void;
}

const MeditationCard = memo(function MeditationCard({ item, isPlaying, progress, onToggle }: CardProps) {
  return (
    <article className={`${styles.card} ${isPlaying ? styles.cardActive : ""}`}>
      <div className={styles.topRow}>
        <span className={styles.category}>{item.category}</span>
        {isPlaying ? (
          <span className={styles.eq} aria-hidden="true">
            <i />
            <i />
            <i />
            <i />
          </span>
        ) : (
          <span className={styles.duration}>
            <Clock size={14} aria-hidden="true" />
            {item.durationMinutes} min
          </span>
        )}
      </div>

      <h3 className={styles.title}>{item.title}</h3>
      <p className={styles.desc}>{item.description}</p>

      <progress
        className={styles.progress}
        value={progress}
        max={100}
        aria-label={`Preview progress for ${item.title}`}
        aria-hidden={!isPlaying}
        data-visible={isPlaying}
      />

      <button
        type="button"
        className={styles.playBtn}
        aria-pressed={isPlaying}
        aria-label={`${isPlaying ? "Pause" : "Play"} preview: ${item.title}`}
        onClick={() => onToggle(item)}
      >
        {isPlaying ? <Pause size={16} aria-hidden="true" /> : <Play size={16} aria-hidden="true" />}
        {isPlaying ? "Pause Preview" : "Play Preview"}
      </button>
    </article>
  );
});

export default function GuidedMeditationsSection({ meditations }: GuidedMeditationsSectionProps) {
  const [filter, setFilter] = useState(ALL);
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const categories = useMemo(() => [ALL, ...new Set(meditations.map((m) => m.category))], [meditations]);
  const visible = useMemo(
    () => (filter === ALL ? meditations : meditations.filter((m) => m.category === filter)),
    [meditations, filter],
  );

  const stop = useCallback(() => {
    audioRef.current?.pause();
    audioRef.current = null;
    setPlayingId(null);
    setProgress(0);
  }, []);

  // Stop playback when leaving the page.
  useEffect(() => () => audioRef.current?.pause(), []);

  const togglePlay = useCallback(
    (item: MeditationItem) => {
      if (playingId === item.id) {
        stop();
        return;
      }

      audioRef.current?.pause();
      const audio = new Audio(item.audioUrl);
      audioRef.current = audio;
      const isCurrent = () => audioRef.current === audio;

      audio.addEventListener("timeupdate", () => {
        if (isCurrent() && audio.duration) setProgress((audio.currentTime / audio.duration) * 100);
      });
      audio.addEventListener("ended", () => isCurrent() && stop());
      audio.addEventListener("error", () => isCurrent() && stop());

      setProgress(0);
      setPlayingId(item.id);
      audio.play().catch(() => isCurrent() && stop());
    },
    [playingId, stop],
  );

  return (
    <section className={`section sectionLight ${styles.section}`} aria-labelledby="guided-meditations-heading">
      <Sky />

      <div className={`container ${styles.inner}`}>
        <div className="sectionHeader">
          <span className="sectionEyebrow">Audio Sanctuary</span>
          <h2 id="guided-meditations-heading" className="sectionTitle">
            Guided Meditations
          </h2>
          <p className="sectionSubtitle">
            Listen to calming audio previews designed for morning intention, mindfulness, and restful
            evening calm.
          </p>
        </div>

        {categories.length > 2 && (
          <div className={styles.filters} role="group" aria-label="Filter meditations by category">
            {categories.map((category) => (
              <button
                key={category}
                type="button"
                className={styles.chip}
                aria-pressed={filter === category}
                onClick={() => setFilter(category)}
              >
                {category}
              </button>
            ))}
          </div>
        )}

        <div key={filter} className={styles.grid}>
          {visible.map((item) => (
            <MeditationCard
              key={item.id}
              item={item}
              isPlaying={playingId === item.id}
              progress={playingId === item.id ? progress : 0}
              onToggle={togglePlay}
            />
          ))}
        </div>

        <div className={styles.ctaWrap}>
          <Link href="/meditations" className="btnPrimary">
            <Headphones size={18} aria-hidden="true" />
            Explore All Meditations
            <ArrowRight size={17} aria-hidden="true" />
          </Link>
        </div>
      </div>

      <div className={styles.spacer} aria-hidden="true" />
      <Shore />
    </section>
  );
}