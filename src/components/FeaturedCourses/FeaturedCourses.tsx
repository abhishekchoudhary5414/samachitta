"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Flower2,
  Headphones,
  Leaf,
  PenLine,
  Sparkles,
  Sprout,
  Video,
} from "lucide-react";
import styles from "./FeaturedCourses.module.css";

interface DbCategory {
  id: string;
  name: string;
  slug: string;
  shortDescription: string | null;
  imageUrl: string | null;
  imageAlt: string | null;
  isPublished: boolean;
  isFeatured: boolean;
  _count?: {
    courses: number;
  };
}

const CARD_ICONS = [Sprout, Flower2, Sparkles];

const FEATURES = [
  { Icon: Video, label: "Self-paced video lessons" },
  { Icon: Headphones, label: "Guided meditation audio" },
  { Icon: PenLine, label: "Practical daily exercises" },
];

const COUNTS = { leaves: 6, orbs: 6 };

/* Grass tufts: [x, y, scale] */
const GRASS: [number, number, number][] = [
  [30, 358, 1.2], [140, 360, 1], [310, 358, 1.3], [470, 360, 1], [560, 358, 1.2],
  [790, 360, 1.3], [1240, 360, 1.2], [1340, 358, 1], [1410, 360, 1.3],
];

/* Wildflowers: [x, y, stem height, bloom style] */
const FLOWERS: [number, number, number, "gold" | "pale"][] = [
  [90, 352, 34, "gold"], [230, 354, 28, "pale"], [420, 356, 32, "gold"],
  [640, 354, 26, "pale"], [780, 352, 30, "gold"], [1260, 354, 34, "pale"], [1370, 352, 38, "gold"],
];

/* ---------- Sky ---------- */

function Sun() {
  return (
    <svg className={styles.sun} viewBox="-100 -100 200 200" focusable="false">
      <circle className={styles.sunHalo} r="96" />
      <circle className={styles.sunRing} r="70" />
      <circle className={styles.sunCore} r="44" />
    </svg>
  );
}

function Cloud({ className }: { className: string }) {
  return (
    <svg className={`${styles.cloud} ${className}`} viewBox="0 0 220 90" focusable="false">
      <path d="M36 72C14 72 8 48 30 44C30 22 64 16 78 36C92 14 132 18 138 42C168 34 194 52 182 72Z" />
    </svg>
  );
}

function Birds({ className }: { className: string }) {
  return (
    <svg className={`${styles.birds} ${className}`} viewBox="0 0 90 40" focusable="false">
      <path className={styles.wing} d="M2 14Q10 4 18 12Q26 4 34 14" />
      <path className={styles.wing} d="M42 28Q50 18 58 26Q66 18 74 28" />
      <path className={styles.wing} d="M56 8Q62 2 68 7Q74 2 80 8" />
    </svg>
  );
}

function Butterfly({ className }: { className: string }) {
  return (
    <svg className={`${styles.butterfly} ${className}`} viewBox="0 0 24 20" focusable="false">
      <g className={styles.flap}>
        <path className={styles.wingLeft} d="M12 10C6 0 0 2 2 9C3 14 9 14 12 10Z" />
        <path className={styles.wingRight} d="M12 10C18 0 24 2 22 9C21 14 15 14 12 10Z" />
      </g>
      <path className={styles.thorax} d="M12 6V15" />
    </svg>
  );
}

/* ---------- Meadow pieces ---------- */

function Tree({ x, y, scale }: { x: number; y: number; scale: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <path
        className={styles.trunk}
        d="M-11 0C-9-30-14-58-28-84C-12-72-3-58 0-44C3-60 12-76 30-90C20-64 15-32 12 0Z"
      />
      <g className={styles.canopy}>
        <circle className={styles.leafDark} cx="-52" cy="-112" r="44" />
        <circle className={styles.leafDark} cx="52" cy="-112" r="44" />
        <circle className={styles.leafDark} cx="0" cy="-146" r="54" />
        <circle className={styles.leafMid} cx="-64" cy="-138" r="32" />
        <circle className={styles.leafMid} cx="62" cy="-136" r="34" />
        <circle className={styles.leafMid} cx="0" cy="-184" r="38" />
        <circle className={styles.leafLight} cx="-22" cy="-168" r="24" />
        <circle className={styles.leafLight} cx="32" cy="-158" r="20" />
      </g>
    </g>
  );
}

function Grass({ x, y, scale }: { x: number; y: number; scale: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <g className={styles.blades}>
        <path d="M0 0C-2-14-8-24-16-32C-6-24-2-12 3 0Z" />
        <path d="M0 0C0-18 4-32 13-42C8-28 8-12 7 0Z" />
        <path d="M0 0C-5-10-13-14-22-16C-11-10-5-6 0 0Z" />
        <path d="M0 0C4-8 12-12 20-12C12-6 6-4 3 0Z" />
      </g>
    </g>
  );
}

function Wildflower({ x, y, height, tone }: { x: number; y: number; height: number; tone: "gold" | "pale" }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <g className={styles.stemSway}>
        <line className={styles.stem} x1="0" y1="0" x2="0" y2={-height} />
        <circle className={tone === "gold" ? styles.bloomGold : styles.bloomPale} cy={-height} r="6" />
        <circle className={styles.bloomHeart} cy={-height} r="2.4" />
      </g>
    </g>
  );
}

function Lotus({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <g className={styles.lotus}>
        <path d="M0 0C-16-8-16-24 0-34C16-24 16-8 0 0Z" transform="rotate(-44)" />
        <path d="M0 0C-16-8-16-24 0-34C16-24 16-8 0 0Z" transform="rotate(44)" />
        <path d="M0 0C-16-8-16-24 0-34C16-24 16-8 0 0Z" />
        <circle className={styles.lotusHeart} cy="-8" r="4" />
      </g>
    </g>
  );
}

/* ---------- Animals ---------- */

/* A deer resting calmly under the tree, facing right. */
function Deer({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <g className={styles.deer}>
        <ellipse className={styles.deerShade} cx="-26" cy="-6" rx="16" ry="9" />
        <ellipse className={styles.fur} cx="0" cy="-16" rx="42" ry="17" />
        <ellipse className={styles.fur} cx="30" cy="-4" rx="16" ry="6" />
        <circle className={styles.spot} cx="-14" cy="-24" r="2.2" />
        <circle className={styles.spot} cx="-2" cy="-28" r="2" />
        <circle className={styles.spot} cx="10" cy="-24" r="2.2" />
        <circle className={styles.spot} cx="-24" cy="-16" r="1.8" />
        <circle className={styles.spot} cx="-43" cy="-20" r="4.5" />
        <g className={styles.deerHead}>
          <path className={styles.fur} d="M24-24C32-40 36-56 40-66L52-62C50-48 48-34 44-20Z" />
          <ellipse className={styles.fur} cx="50" cy="-68" rx="12" ry="8" transform="rotate(-15 50 -68)" />
          <ellipse className={styles.snout} cx="60" cy="-64" rx="6" ry="5" />
          <circle className={styles.nose} cx="65" cy="-65" r="1.8" />
          <circle className={styles.nose} cx="52" cy="-71" r="1.6" />
          <path className={styles.fur} d="M44-74L34-86L50-78Z" />
          <path className={styles.antler} d="M46-76L43-92L37-99M43-92L49-100M51-76L55-91L61-96M55-91L53-99" />
        </g>
      </g>
    </g>
  );
}

/* A swan floating on the pond. */
function Swan({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <g className={styles.swan}>
        <path className={styles.swanBody} d="M-20 2L-28-6L-16-4C-12-12 12-12 22-4C18 4-12 6-20 2Z" />
        <path className={styles.swanNeck} d="M16-6C26-14 26-26 18-32" />
        <circle className={styles.swanHead} cx="17" cy="-33" r="4.5" />
        <path className={styles.beak} d="M21-33L29-31L21-29Z" />
        <circle className={styles.nose} cx="18.5" cy="-34" r="1" />
      </g>
    </g>
  );
}

/* A rabbit sitting in the grass. */
function Rabbit({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <g className={styles.rabbit}>
        <circle className={styles.tailPuff} cx="-9" cy="-8" r="3.5" />
        <ellipse className={styles.coat} cx="0" cy="-9" rx="10" ry="8" />
        <circle className={styles.coat} cx="8" cy="-20" r="6" />
        <ellipse className={`${styles.coat} ${styles.ear}`} cx="6" cy="-32" rx="2.4" ry="7.5" />
        <ellipse className={`${styles.coat} ${styles.ear}`} cx="11" cy="-31" rx="2.4" ry="7.5" />
        <circle className={styles.nose} cx="10" cy="-21" r="1.1" />
        <circle className={styles.snout} cx="13.5" cy="-18.5" r="1.4" />
      </g>
    </g>
  );
}

function Meadow() {
  return (
    <svg className={styles.meadow} viewBox="0 0 1440 360" preserveAspectRatio="xMidYMax slice" focusable="false">
      {/* distant hills with faded trees */}
      <path
        className={styles.hillFar}
        d="M0 232C180 192 360 202 560 228S960 252 1180 208S1380 192 1440 202V360H0Z"
      />
      <g className={styles.distant}>
        <Tree x={90} y={226} scale={0.4} />
        <Tree x={170} y={220} scale={0.32} />
        <Tree x={1290} y={206} scale={0.4} />
        <Tree x={1380} y={204} scale={0.34} />
      </g>

      <path className={styles.hillMid} d="M0 272C220 238 440 252 680 272S1100 282 1440 252V360H0Z" />
      <path className={styles.hillNear} d="M0 314C260 292 480 312 700 324S1160 320 1440 298V360H0Z" />

      <Tree x={200} y={294} scale={0.8} />
      <Tree x={1290} y={290} scale={0.85} />

      {/* river */}
      <path
        className={styles.river}
        d="M800 360C840 338 920 326 1000 316S1130 296 1190 270L1230 276C1170 308 1070 330 990 346S900 356 900 360Z"
      />
      <path className={styles.flow} d="M830 352C900 334 1010 322 1100 296" />
      <Lotus x={940} y={344} />
      <Lotus x={1040} y={322} />

      {/* small pond */}
      <ellipse className={styles.river} cx="330" cy="340" rx="150" ry="14" />
      <ellipse className={styles.ripple} cx="330" cy="340" rx="90" ry="8" />
      <ellipse className={`${styles.ripple} ${styles.rippleLate}`} cx="330" cy="340" rx="90" ry="8" />
      <Lotus x={270} y={344} />
      <Lotus x={400} y={340} />
      <Swan x={335} y={340} />

      {/* the big tree and the resting deer */}
      <Tree x={600} y={320} scale={1} />

      <g className={styles.aura}>
        <circle className={styles.auraGlow} cx="705" cy="280" r="62" />
        <circle cx="705" cy="280" r="52" />
        <circle cx="705" cy="280" r="78" />
        <circle cx="705" cy="280" r="104" />
      </g>

      <ellipse className={styles.mound} cx="700" cy="322" rx="76" ry="14" />
      <Deer x={700} y={322} />

      {/* foreground */}
      <g className={styles.grass}>
        {GRASS.map(([x, y, s]) => (
          <Grass key={x} x={x} y={y} scale={s} />
        ))}
      </g>
      <Rabbit x={520} y={358} />
      {FLOWERS.map(([x, y, h, tone]) => (
        <Wildflower key={x} x={x} y={y} height={h} tone={tone} />
      ))}
    </svg>
  );
}

/* ---------- Background (decorative only) ---------- */

function Background() {
  return (
    <div className={styles.scene} aria-hidden="true">
      <div className={styles.sky}>
        <div className={styles.beams} />
        <Sun />
      </div>

      <Cloud className={styles.cloudA} />
      <Cloud className={styles.cloudB} />
      <Cloud className={styles.cloudC} />
      <Birds className={styles.birdsA} />
      <Birds className={styles.birdsB} />

      <div className={styles.orbs}>
        {Array.from({ length: COUNTS.orbs }, (_, i) => (
          <span key={i} />
        ))}
      </div>

      <div className={styles.leaves}>
        {Array.from({ length: COUNTS.leaves }, (_, i) => (
          <Leaf key={i} size={18} />
        ))}
      </div>

      <Butterfly className={styles.butterflyA} />
      <Butterfly className={styles.butterflyB} />

      <Meadow />
    </div>
  );
}

/* ---------- Section ---------- */

export default function FeaturedCourses() {
  const [categories, setCategories] = useState<DbCategory[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetch("/api/admin/categories")
      .then((res) => (res.ok ? res.json() : { categories: [] }))
      .then((data) => {
        if (!active) return;
        const list: DbCategory[] = Array.isArray(data.categories) ? data.categories : [];
        setCategories(list.filter((c) => c.isPublished));
      })
      .catch(() => {
        if (active) setCategories([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <section className={`section ${styles.section}`}>
      <Background />

      <div className="container">
        <div className="sectionHeader">
        <span className="sectionEyebrow">Your Journey to Inner Wellness</span>

<h2 className="sectionTitle">
  Meditation, Mindfulness &amp; Manifestation
</h2>

<p className="sectionSubtitle">
  Discover guided meditation, mindfulness practices and manifestation
  techniques to reduce stress, enhance self-awareness, improve sleep
  and cultivate a balanced, peaceful and fulfilling life.
</p>
        </div>

        <ul className={styles.features}>
          {FEATURES.map(({ Icon, label }) => (
            <li key={label} className={styles.feature}>
              <Icon size={18} aria-hidden="true" />
              {label}
            </li>
          ))}
        </ul>

        {loading ? (
          <div className={styles.grid} aria-busy="true" aria-label="Loading course categories">
            {[0, 1, 2].map((n) => (
              <div key={n} className={`${styles.card} ${styles.skeletonCard}`}>
                <div className={styles.skeletonImg} />
                <div className={styles.body}>
                  <div className={`${styles.skeletonLine} ${styles.skeletonShort}`} />
                  <div className={`${styles.skeletonLine} ${styles.skeletonTitle}`} />
                  <div className={styles.skeletonLine} />
                  <div className={`${styles.skeletonLine} ${styles.skeletonMedium}`} />
                  <div className={styles.skeletonBtn} />
                </div>
              </div>
            ))}
          </div>
        ) : categories.length === 0 ? (
          <div className={styles.emptyState}>
            <p>No course categories published yet. Check back soon.</p>
          </div>
        ) : (
          <div className={styles.grid}>
            {categories.map((cat, i) => {
              const count = cat._count?.courses ?? 0;
              const Icon = CARD_ICONS[i % CARD_ICONS.length];

              return (
                <article key={cat.id} className={styles.card}>
                  <div className={styles.cover}>
                    {cat.imageUrl ? (
                      <img
                        src={cat.imageUrl}
                        alt={cat.imageAlt || cat.name}
                        className={styles.coverImage}
                      />
                    ) : (
                      <div className={styles.coverFallback}>
                        <Icon size={36} aria-hidden="true" />
                      </div>
                    )}
                    <span className={styles.index}>{String(i + 1).padStart(2, "0")}</span>
                  </div>

                  <div className={styles.body}>
                    <span className={styles.chip}>
                      <Icon size={22} aria-hidden="true" />
                    </span>

                    <span className={styles.tagline}>
                      {cat.isFeatured ? "Featured Path" : "Learning Path"}
                    </span>
                    <h3 className={styles.title}>{cat.name}</h3>
                    <p className={styles.desc}>
                      {cat.shortDescription || "Explore guided practices and structured lessons."}
                    </p>

                    <span className={styles.countBadge}>
                      <BookOpen size={14} aria-hidden="true" />
                      {count} {count === 1 ? "Course" : "Courses"}
                    </span>

                    <Link
                      href={`/courses?category=${cat.slug}`}
                      className={`btnPrimary ${styles.link}`}
                    >
                      Explore Courses
                      <ArrowRight size={16} className={styles.arrow} aria-hidden="true" />
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        <div className={styles.footerCta}>
          <Link href="/courses" className="btnSecondary">
            Browse All Courses
            <ArrowRight size={17} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}