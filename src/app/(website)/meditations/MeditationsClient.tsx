"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Clock,
  Flower2,
  Headphones,
  Heart,
  Leaf,
  Moon,
  Pause,
  Play,
  Search,
  Sparkles,
  Sunrise,
  Target,
  Wind,
  X,
  type LucideIcon,
} from "lucide-react";
import styles from "./meditations.module.css";

interface MeditationItem {
  id: string;
  title: string;
  slug: string;
  category: string;
  description: string;
  durationMinutes: number;
  audioUrl: string;
}

const ALL = "ALL";

const CATEGORY_ICONS: [RegExp, LucideIcon][] = [
  [/sleep|night|rest|dream/i, Moon],
  [/stress|anxi|calm|breath|relax/i, Wind],
  [/focus|clarity|work|study/i, Target],
  [/heal|love|kind|gratitude|compassion/i, Heart],
  [/morning|energy|wake|manifest/i, Sunrise],
  [/mind|aware|body/i, Flower2],
];

const getIcon = (category: string): LucideIcon =>
  CATEGORY_ICONS.find(([re]) => re.test(category))?.[1] ?? Leaf;

const cx = (...names: (string | false | undefined)[]) =>
  names.filter(Boolean).join(" ");

const PETALS = Array.from({ length: 8 }, (_, i) => i * 45);
const ORB_TAIL = [0, 1, 2];
const LEAVES = [0, 1, 2, 3];
const FIREFLIES = [0, 1, 2, 3, 4, 5, 6, 7];
const WAVE_PATH =
  "M0 395Q150 380 300 395T600 395T900 395T1200 395T1500 395T1800 395T2100 395T2400 395V420H0Z";

function Equalizer() {
  return (
    <span className={styles.eq} aria-hidden="true">
      <span />
      <span />
      <span />
    </span>
  );
}

/* Hero background: soft abstract shapes, no figures */
function HeroBackdrop() {
  return (
    <div className={styles.heroBackdrop} aria-hidden="true">
      <svg
        viewBox="0 0 1440 600"
        preserveAspectRatio="xMidYMid slice"
        focusable="false"
      >
        <defs>
          <g id="med-cloud">
            <rect className={styles.cloud} x="-70" y="-14" width="140" height="28" rx="14" />
            <rect className={styles.cloud} x="-36" y="-32" width="72" height="28" rx="14" />
          </g>
        </defs>

        <circle className={styles.blobWarm} cx="1180" cy="150" r="260" />
        <circle className={styles.blobGreen} cx="180" cy="470" r="220" />
        <circle className={styles.sunGlow} cx="760" cy="70" r="120" />

        <g transform="translate(0 110)">
          <use href="#med-cloud" className={cx(styles.drift, styles.driftA)} />
        </g>
        <g transform="translate(0 220) scale(.7)">
          <use href="#med-cloud" className={cx(styles.drift, styles.driftB)} />
        </g>

        <g className={styles.orbs}>
          <circle cx="120" cy="140" r="10" />
          <circle cx="330" cy="300" r="6" />
          <circle cx="560" cy="120" r="8" />
          <circle cx="900" cy="260" r="12" />
          {ORB_TAIL.map((i) => (
            <circle key={i} cx={1000 + i * 150} cy={430 - i * 40} r={5 + i * 2} />
          ))}
        </g>

        <path
          className={styles.swellBack}
          d="M0 600V490Q380 410 760 480T1440 450V600Z"
        />
        <path
          className={styles.swellFront}
          d="M0 600V530Q360 460 720 520T1440 500V600Z"
        />
      </svg>

      <div className={styles.leaves}>
        {LEAVES.map((i) => (
          <Leaf key={i} className={styles.leaf} aria-hidden="true" />
        ))}
      </div>
    </div>
  );
}

/* Interactive breathing mandala */
function BreathOrb() {
  const [paused, setPaused] = useState(false);

  return (
    <div className={cx(styles.orbWrap, paused && styles.orbPaused)}>
      <button
        type="button"
        onClick={() => setPaused((p) => !p)}
        aria-pressed={paused}
        aria-label={paused ? "Resume breathing guide" : "Pause breathing guide"}
        className={styles.orb}
      >
        <svg viewBox="-160 -160 320 320" focusable="false" aria-hidden="true">
          <circle className={styles.ring} r="130" />
          <circle className={cx(styles.ring, styles.ringLate)} r="130" />
          <g className={styles.petals}>
            {PETALS.map((angle, i) => (
              <ellipse
                key={angle}
                className={i % 2 ? styles.petalAlt : styles.petal}
                cy="-80"
                rx="26"
                ry="60"
                transform={`rotate(${angle})`}
              />
            ))}
          </g>
          <g className={styles.core}>
            <circle className={styles.coreOuter} r="62" />
            <circle className={styles.coreInner} r="34" />
          </g>
        </svg>
      </button>

      <span className={styles.orbLabel} aria-hidden="true">
        <span className={styles.inhale}>Breathe in</span>
        <span className={styles.exhale}>Breathe out</span>
      </span>
      <span className={styles.orbHint}>
        <Wind size={14} aria-hidden="true" />
        Tap the circle to {paused ? "resume" : "pause"}
      </span>
    </div>
  );
}

/* Bottom background: mountains, lake, floating stones, lotus, fireflies */
function FooterScene() {
  return (
    <div className={styles.footerScene} aria-hidden="true">
      <svg viewBox="0 0 1200 420" focusable="false">
        <defs>
          <path id="med-pine" className={styles.pine} d="M0 -64L18 -34H9L24 -8H-24L-9 -34H-18Z" />
          <path id="med-bird" className={styles.bird} d="M0 0Q8 -9 16 0Q24 -9 32 0" />
          <g id="med-lotus">
            <ellipse className={styles.pad} cy="4" rx="28" ry="7" />
            <ellipse className={styles.petal} cy="-10" rx="6" ry="14" transform="rotate(-48)" />
            <ellipse className={styles.petal} cy="-10" rx="6" ry="14" transform="rotate(48)" />
            <ellipse className={styles.petal} cy="-11" rx="6" ry="15" transform="rotate(-24)" />
            <ellipse className={styles.petal} cy="-11" rx="6" ry="15" transform="rotate(24)" />
            <ellipse className={styles.petal} cy="-12" rx="6" ry="16" />
            <circle className={styles.stamen} cy="-6" r="3" />
          </g>
        </defs>

        <circle className={styles.sunGlow} cx="600" cy="150" r="115" />
        <circle className={styles.sun} cx="600" cy="150" r="66" />

        <path
          className={styles.mountainBack}
          d="M0 300V230L130 150L250 235L380 120L520 240L640 170L780 245L920 135L1060 230L1200 170V300Z"
        />
        <path
          className={styles.mountainFront}
          d="M0 300V260L170 200L320 265L480 215L620 270L800 205L960 265L1100 220L1200 255V300Z"
        />

        <g transform="translate(0 110)">
          <use href="#med-bird" className={cx(styles.drift, styles.driftC)} />
        </g>
        <g transform="translate(0 70) scale(.7)">
          <use href="#med-bird" className={cx(styles.drift, styles.driftD)} />
        </g>

        <use href="#med-pine" x="36" y="304" />
        <g transform="translate(86 304) scale(.75)">
          <use href="#med-pine" />
        </g>
        <use href="#med-pine" x="1114" y="304" />
        <g transform="translate(1164 304) scale(.75)">
          <use href="#med-pine" />
        </g>

        <rect className={styles.lake} x="0" y="298" width="1200" height="122" />
        <rect className={styles.lakeDeep} x="0" y="350" width="1200" height="70" />

        <ellipse className={styles.shimmer} cx="600" cy="322" rx="64" ry="3" />
        <ellipse className={cx(styles.shimmer, styles.shimmerLate)} cx="600" cy="338" rx="46" ry="3" />
        <ellipse className={styles.shimmer} cx="600" cy="354" rx="30" ry="3" />

        <ellipse className={styles.ripple} cx="600" cy="334" rx="70" ry="9" />
        <ellipse className={cx(styles.ripple, styles.rippleLate)} cx="600" cy="334" rx="70" ry="9" />

        <g>
          <ellipse className={cx(styles.stone, styles.stoneA)} cx="600" cy="326" rx="46" ry="14" />
          <ellipse className={cx(styles.stoneDark, styles.stoneB)} cx="600" cy="302" rx="34" ry="12" />
          <ellipse className={cx(styles.stone, styles.stoneC)} cx="600" cy="282" rx="24" ry="10" />
          <ellipse className={cx(styles.stoneDark, styles.stoneD)} cx="600" cy="266" rx="13" ry="7" />
        </g>

        <g transform="translate(250 336)">
          <use href="#med-lotus" className={cx(styles.bob, styles.bobA)} />
        </g>
        <g transform="translate(390 362) scale(.8)">
          <use href="#med-lotus" className={cx(styles.bob, styles.bobB)} />
        </g>
        <g transform="translate(830 346) scale(1.1)">
          <use href="#med-lotus" className={cx(styles.bob, styles.bobB)} />
        </g>
        <g transform="translate(960 370) scale(.85)">
          <use href="#med-lotus" className={cx(styles.bob, styles.bobA)} />
        </g>
        <g transform="translate(130 372) scale(.7)">
          <use href="#med-lotus" className={cx(styles.bob, styles.bobA)} />
        </g>
        <g transform="translate(1080 342) scale(.8)">
          <use href="#med-lotus" className={cx(styles.bob, styles.bobB)} />
        </g>

        <g className={styles.fireflies}>
          {FIREFLIES.map((i) => (
            <circle key={i} cx={90 + i * 145} cy={250 - (i % 3) * 30} r="2.5" />
          ))}
        </g>

        <g className={styles.waveBack}>
          <path d={WAVE_PATH} />
        </g>
        <g className={styles.waveFront}>
          <path d={WAVE_PATH} transform="translate(0 12)" />
        </g>
      </svg>
    </div>
  );
}

export default function MeditationsClient({
  meditations,
}: {
  meditations: MeditationItem[];
}) {
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState(ALL);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    const audio = new Audio();
    audio.preload = "none";
    audioRef.current = audio;

    const onTime = () =>
      setProgress(
        audio.duration ? (audio.currentTime / audio.duration) * 100 : 0
      );
    const onPlay = () => setIsPlaying(true);
    const onPause = () => setIsPlaying(false);
    const onEnded = () => {
      setIsPlaying(false);
      setProgress(0);
    };

    audio.addEventListener("timeupdate", onTime);
    audio.addEventListener("play", onPlay);
    audio.addEventListener("pause", onPause);
    audio.addEventListener("ended", onEnded);

    return () => {
      audio.pause();
      audio.removeEventListener("timeupdate", onTime);
      audio.removeEventListener("play", onPlay);
      audio.removeEventListener("pause", onPause);
      audio.removeEventListener("ended", onEnded);
      audioRef.current = null;
    };
  }, []);

  const counts = useMemo(() => {
    const map: Record<string, number> = {};
    meditations.forEach((m) => {
      map[m.category] = (map[m.category] ?? 0) + 1;
    });
    return map;
  }, [meditations]);

  const categories = useMemo(() => [ALL, ...Object.keys(counts)], [counts]);

  const totalMinutes = useMemo(
    () => meditations.reduce((sum, m) => sum + m.durationMinutes, 0),
    [meditations]
  );

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return meditations.filter(
      (m) =>
        (selectedCategory === ALL || m.category === selectedCategory) &&
        (!query ||
          m.title.toLowerCase().includes(query) ||
          m.description.toLowerCase().includes(query))
    );
  }, [meditations, search, selectedCategory]);

  const activeItem = meditations.find((m) => m.id === activeId) ?? null;
  const ActiveIcon = activeItem ? getIcon(activeItem.category) : Leaf;

  const togglePlay = (item: MeditationItem) => {
    const audio = audioRef.current;
    if (!audio) return;

    if (activeId === item.id) {
      if (audio.paused) {
        audio.play().catch(() => setIsPlaying(false));
      } else {
        audio.pause();
      }
      return;
    }

    audio.src = item.audioUrl;
    setActiveId(item.id);
    setProgress(0);
    audio.play().catch(() => setIsPlaying(false));
  };

  const playRandom = () => {
    const pool = filtered.length ? filtered : meditations;
    if (!pool.length) return;
    const pick = pool[Math.floor(Math.random() * pool.length)];
    if (pick.id === activeId && isPlaying) return;
    togglePlay(pick);
  };

  const seek = (value: number) => {
    const audio = audioRef.current;
    if (audio && Number.isFinite(audio.duration)) {
      audio.currentTime = (value / 100) * audio.duration;
      setProgress(value);
    }
  };

  const stop = () => {
    audioRef.current?.pause();
    setActiveId(null);
    setProgress(0);
  };

  const resetFilters = () => {
    setSearch("");
    setSelectedCategory(ALL);
  };

  return (
    <div className={styles.page}>
      <section className={styles.hero}>
        <HeroBackdrop />
        <div className={cx("container", styles.heroInner)}>
          <div className={styles.heroText}>
            <span className="sectionEyebrow">Audio Sanctuary</span>
            <h1 className={styles.title}>Guided Meditations</h1>
            <p className={styles.subtitle}>
              Press play anytime you need grounding, clarity, or a quiet reset.
            </p>

            <div className={styles.stats}>
              <span className={styles.stat}>
                <Headphones size={16} aria-hidden="true" />
                {meditations.length} guided sessions
              </span>
              <span className={styles.stat}>
                <Clock size={16} aria-hidden="true" />
                {totalMinutes} minutes of calm
              </span>
            </div>

            <button
              type="button"
              onClick={playRandom}
              disabled={!meditations.length}
              className={cx("btnPrimary", styles.surprise)}
            >
              <Sparkles size={18} aria-hidden="true" />
              Surprise me
            </button>
          </div>

          <BreathOrb />
        </div>
      </section>

      <section className={styles.listSection}>
        <div className={cx("container", styles.layout)}>
          <aside className={styles.sidebar}>
            <div className={styles.searchWrap}>
              <Search size={18} className={styles.searchIcon} aria-hidden="true" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by title or theme"
                aria-label="Search meditations"
                className={styles.searchInput}
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  aria-label="Clear search"
                  className={styles.clear}
                >
                  <X size={16} aria-hidden="true" />
                </button>
              )}
            </div>

            <div className={styles.cats} role="group" aria-label="Filter by category">
              {categories.map((cat) => {
                const Icon = cat === ALL ? Leaf : getIcon(cat);
                const selected = selectedCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    aria-pressed={selected}
                    className={cx(styles.catBtn, selected && styles.catBtnActive)}
                  >
                    <Icon size={16} aria-hidden="true" />
                    <span className={styles.catName}>
                      {cat === ALL ? "All Categories" : cat}
                    </span>
                    <span className={styles.count}>
                      {cat === ALL ? meditations.length : counts[cat]}
                    </span>
                  </button>
                );
              })}
            </div>
          </aside>

          <div className={styles.results}>
            <p className={styles.meta} aria-live="polite">
              {filtered.length} {filtered.length === 1 ? "meditation" : "meditations"}
            </p>

            {filtered.length ? (
              <div className={styles.list}>
                {filtered.map((item) => {
                  const Icon = getIcon(item.category);
                  const isActive = activeId === item.id;
                  const isActivePlaying = isActive && isPlaying;
                  return (
                    <article
                      key={item.id}
                      className={cx(styles.row, isActive && styles.rowActive)}
                    >
                      <button
                        type="button"
                        onClick={() => togglePlay(item)}
                        aria-label={`${isActivePlaying ? "Pause" : "Play"} ${item.title}`}
                        className={cx(
                          styles.playCircle,
                          isActivePlaying && styles.playCirclePlaying
                        )}
                      >
                        {isActivePlaying ? (
                          <Pause size={22} aria-hidden="true" />
                        ) : (
                          <Play size={22} aria-hidden="true" />
                        )}
                      </button>

                      <div className={styles.rowBody}>
                        <div className={styles.rowMeta}>
                          <span className={styles.cat}>
                            <Icon size={13} aria-hidden="true" />
                            {item.category}
                          </span>
                          <span className={styles.dur}>
                            <Clock size={14} aria-hidden="true" />
                            {item.durationMinutes} min
                          </span>
                          {isActivePlaying && <Equalizer />}
                        </div>
                        <h2 className={styles.rowTitle}>{item.title}</h2>
                        <p className={styles.rowDesc}>{item.description}</p>
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : (
              <div className={styles.empty}>
                <span className={styles.emptyIcon}>
                  <Search size={24} aria-hidden="true" />
                </span>
                <h2 className={styles.rowTitle}>No meditations found</h2>
                <p className={styles.rowDesc}>
                  Try a different word or choose another category.
                </p>
                <button
                  type="button"
                  onClick={resetFilters}
                  className={cx("btnSecondary", styles.emptyBtn)}
                >
                  Reset filters
                </button>
              </div>
            )}
          </div>
        </div>
      </section>

      <FooterScene />

      {activeItem && (
        <div className={styles.player} role="region" aria-label="Now playing">
          <span className={styles.playerBadge}>
            {isPlaying ? (
              <Equalizer />
            ) : (
              <ActiveIcon size={20} aria-hidden="true" />
            )}
          </span>

          <div className={styles.playerInfo}>
            <p className={styles.playerTitle}>{activeItem.title}</p>
            <div className={styles.seekWrap}>
              <progress
                className={styles.progress}
                value={progress}
                max={100}
                aria-hidden="true"
              />
              <input
                type="range"
                min={0}
                max={100}
                step={0.1}
                value={progress}
                onChange={(e) => seek(Number(e.target.value))}
                aria-label="Seek"
                className={styles.seek}
              />
            </div>
          </div>

          <button
            type="button"
            onClick={() => togglePlay(activeItem)}
            aria-label={isPlaying ? "Pause" : "Play"}
            className={cx(styles.iconBtn, styles.iconBtnPrimary)}
          >
            {isPlaying ? (
              <Pause size={18} aria-hidden="true" />
            ) : (
              <Play size={18} aria-hidden="true" />
            )}
          </button>
          <button
            type="button"
            onClick={stop}
            aria-label="Close player"
            className={styles.iconBtn}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}