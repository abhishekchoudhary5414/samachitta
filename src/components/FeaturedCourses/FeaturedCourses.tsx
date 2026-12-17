import Image from "next/image";
import Link from "next/link";
import { ArrowRight, BookOpen, Flower2, Leaf, Sparkles, Sprout } from "lucide-react";
import { getAllCategories, getPublishedCourses } from "@/lib/course-utils";
import styles from "./FeaturedCourses.module.css";

const CARD_ICONS = [Sprout, Flower2, Sparkles];
const LEAF_COUNT = 6;
const FIREFLY_COUNT = 7;

const spread = (count: number) => Array.from({ length: count }, (_, i) => (360 / count) * i);

/* ---------- Sky ---------- */

function Sun() {
  return (
    <svg className={styles.sun} viewBox="-100 -100 200 200" aria-hidden="true" focusable="false">
      <circle className={styles.sunGlow} r="92" />
      <g className={styles.sunRays}>
        {spread(12).map((a) => (
          <line key={a} x1="0" y1="-66" x2="0" y2="-82" transform={`rotate(${a})`} />
        ))}
      </g>
      <circle className={styles.sunCore} r="44" />
    </svg>
  );
}

function Cloud({ className }: { className: string }) {
  return (
    <svg className={`${styles.cloud} ${className}`} viewBox="0 0 200 80" aria-hidden="true" focusable="false">
      <ellipse className={styles.cloudShade} cx="100" cy="68" rx="78" ry="9" />
      <circle cx="62" cy="48" r="24" />
      <circle cx="100" cy="36" r="30" />
      <circle cx="140" cy="48" r="24" />
      <rect x="62" y="48" width="78" height="24" rx="12" />
    </svg>
  );
}

function Mandala() {
  return (
    <svg className={styles.mandala} viewBox="-200 -200 400 400" aria-hidden="true" focusable="false">
      {[52, 108, 190].map((r) => (
        <circle key={r} r={r} />
      ))}
      {spread(12).map((a) => (
        <path key={a} transform={`rotate(${a})`} d="M0-52C26-78 20-104 0-128C-20-104-26-78 0-52Z" />
      ))}
    </svg>
  );
}

/* ---------- Meadow (bottom scene) ---------- */

function Tree({ x }: { x: number }) {
  return (
    <g transform={`translate(${x} 0)`}>
      <rect className={styles.trunk} x="-6" y="196" width="12" height="78" rx="5" />
      <g className={styles.canopy}>
        <circle className={styles.foliageDark} cx="-30" cy="208" r="30" />
        <circle className={styles.foliageDark} cx="30" cy="208" r="30" />
        <circle className={styles.foliageLight} cx="0" cy="184" r="40" />
      </g>
    </g>
  );
}

function Lotus({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <g className={styles.lotus}>
        <path d="M0 0C-16-8-16-24 0-34C16-24 16-8 0 0Z" transform="rotate(-42)" />
        <path d="M0 0C-16-8-16-24 0-34C16-24 16-8 0 0Z" transform="rotate(42)" />
        <path d="M0 0C-16-8-16-24 0-34C16-24 16-8 0 0Z" />
        <circle className={styles.lotusHeart} cy="-6" r="4" />
      </g>
    </g>
  );
}

function Meadow() {
  return (
    <svg className={styles.meadow} viewBox="0 0 1440 320" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">
      <path className={styles.hillFar} d="M0 220C180 150 360 150 540 200S900 250 1100 180S1360 150 1440 190V320H0Z" />
      <path className={styles.hillNear} d="M0 272C220 222 420 244 620 264S1000 272 1200 236S1400 232 1440 252V320H0Z" />

      <Tree x={190} />
      <Tree x={1250} />

      <ellipse className={styles.pond} cx="720" cy="296" rx="330" ry="22" />
      <ellipse className={styles.ripple} cx="720" cy="290" rx="120" ry="12" />
      <ellipse className={`${styles.ripple} ${styles.rippleLate}`} cx="720" cy="290" rx="120" ry="12" />

      <ellipse className={styles.rockDark} cx="720" cy="272" rx="72" ry="18" />
      <ellipse className={styles.rock} cx="720" cy="264" rx="62" ry="14" />

      <g className={styles.aura}>
        <circle cx="720" cy="226" r="46" />
        <circle cx="720" cy="226" r="68" />
        <circle cx="720" cy="226" r="90" />
      </g>

      <g className={styles.monk}>
        <ellipse className={styles.legs} cx="720" cy="256" rx="44" ry="10" />
        <path className={styles.robe} d="M696 256C696 224 704 208 720 208S744 224 744 256Z" />
        <path className={styles.arms} d="M702 234Q720 254 738 234" />
        <circle className={styles.head} cx="720" cy="192" r="13" />
      </g>

      <path className={styles.waveBack} d="M-100 296Q-10 280 80 296T260 296T440 296T620 296T800 296T980 296T1160 296T1340 296T1520 296V320H-100Z" />
      <path className={styles.waveFront} d="M-100 308Q-10 296 80 308T260 308T440 308T620 308T800 308T980 308T1160 308T1340 308T1520 308V320H-100Z" />

      <Lotus x={560} y={302} />
      <Lotus x={880} y={300} />
      <Lotus x={1010} y={308} />
      <Lotus x={430} y={308} />
    </svg>
  );
}

/* ---------- Background (decorative only) ---------- */

function Background() {
  return (
    <div className={styles.scene} aria-hidden="true">
      <Sun />
      <Cloud className={styles.cloudA} />
      <Cloud className={styles.cloudB} />
      <Cloud className={styles.cloudC} />
      <Mandala />

      {Array.from({ length: LEAF_COUNT }, (_, i) =>
        i % 2 ? (
          <Flower2 key={i} className={styles.drift} size={18} />
        ) : (
          <Leaf key={i} className={styles.drift} size={18} />
        ),
      )}
      {Array.from({ length: FIREFLY_COUNT }, (_, i) => (
        <span key={i} className={styles.firefly} />
      ))}

      <Meadow />
    </div>
  );
}

/* ---------- Section ---------- */

export default function FeaturedCourses() {
  const categories = getAllCategories();
  const allCourses = getPublishedCourses();

  return (
    <section className={`section ${styles.section}`}>
      <Background />

      <div className="container">
        <div className="sectionHeader">
          <span className="sectionEyebrow">Online Academy</span>
          <h2 className="sectionTitle">Online Meditation &amp; Manifestation Courses</h2>
          <p className="sectionSubtitle">
            Explore our three core learning paths—self-paced video lessons, guided meditation audio,
            and practical exercises priced in USD.
          </p>
        </div>

        <div className={styles.grid}>
          {categories.map((cat, i) => {
            const count = allCourses.filter((c) => c.category === cat.id).length;
            const Icon = CARD_ICONS[i % CARD_ICONS.length];

            return (
              <article key={cat.id} className={styles.card}>
                <div className={styles.cover}>
                  <Image
                    src={cat.image}
                    alt={cat.name}
                    fill
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                    className={styles.coverImage}
                  />
                  <div className={styles.coverOverlay} />
                  <span className={styles.chip}>
                    <Icon size={20} aria-hidden="true" />
                  </span>
                  <span className={styles.tagline}>{cat.tagline}</span>
                </div>

                <div className={styles.body}>
                  <span className={styles.countBadge}>
                    <BookOpen size={14} aria-hidden="true" />
                    {count} {count === 1 ? "Course" : "Courses"}
                  </span>

                  <h3 className={styles.title}>{cat.name}</h3>
                  <p className={styles.desc}>{cat.description}</p>

                  <Link href={`/courses/${cat.slug}`} className={`btnPrimary ${styles.link}`}>
                    Explore Courses
                    <ArrowRight size={16} className={styles.arrow} aria-hidden="true" />
                  </Link>
                </div>
              </article>
            );
          })}
        </div>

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