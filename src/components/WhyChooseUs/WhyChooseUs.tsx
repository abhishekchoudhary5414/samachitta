"use client";

import { useId, useState, type CSSProperties } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  Clock,
  Compass,
  Feather,
  HeartHandshake,
  Laptop,
  Smile,
  type LucideIcon,
} from "lucide-react";
import styles from "./WhyChooseUs.module.css";

type Reason = {
  icon: LucideIcon;
  title: string;
  description: string;
  points: readonly string[];
};

const reasons: readonly Reason[] = [
  {
    icon: Compass,
    title: "Personalized Guidance",
    description:
      "Course pathways and coaching that adapt to your goals, your experience level, and your pace.",
    points: ["Goal-based pathways", "Coaching that adapts to you", "Progress at your own pace"],
  },
  {
    icon: Smile,
    title: "Beginner-Friendly Programs",
    description:
      "Clear, judgment-free lessons that help anyone start meditating with confidence. No experience needed.",
    points: ["No experience needed", "Judgment-free lessons", "Simple first steps"],
  },
  {
    icon: Laptop,
    title: "Flexible Online Learning",
    description:
      "Stream video lessons and guided audio on your phone, tablet, or laptop, anytime, anywhere in the U.S.",
    points: ["Video and guided audio", "Phone, tablet or laptop", "Anywhere in the U.S."],
  },
  {
    icon: Feather,
    title: "Practical Meditation Techniques",
    description:
      "Breathwork and mindfulness tools you can use between meetings, on your commute, or before bed.",
    points: ["Breathwork tools", "Mindfulness in minutes", "Use them anywhere"],
  },
  {
    icon: HeartHandshake,
    title: "Supportive Environment",
    description:
      "A calm, encouraging space for authentic growth and manifestation practice, never pressure.",
    points: ["Calm, encouraging space", "Authentic growth", "Never any pressure"],
  },
  {
    icon: Clock,
    title: "Self-Paced Courses",
    description:
      "Revisit any lesson as often as you like with lifetime access to the programs you enroll in.",
    points: ["Revisit lessons anytime", "Lifetime access to your programs", "Learn on your schedule"],
  },
];

const COUNT = reasons.length;
const STEP = 360 / COUNT;
const pad = (n: number) => String(n).padStart(2, "0");
const BEADS = Array.from({ length: 24 }, (_, i) => i * 15);

export default function WhyChooseUs() {
  const [active, setActive] = useState(0);
  const [angle, setAngle] = useState(0); // cumulative, so the beam always takes the short way round
  const uid = useId();
  const ActiveIcon = reasons[active].icon;

  const select = (i: number) => {
    setActive(i);
    setAngle((a) => {
      const current = ((Math.round(a / STEP) % COUNT) + COUNT) % COUNT;
      let diff = i - current;
      if (diff > COUNT / 2) diff -= COUNT;
      if (diff < -COUNT / 2) diff += COUNT;
      return a + diff * STEP;
    });
  };

  return (
    <section className={`section ${styles.section}`} aria-labelledby="why-choose-us-heading">
      <div className="container">
        <div className={styles.header}>
          <span className="sectionEyebrow">Why Samachitta</span>
          <h2 id="why-choose-us-heading" className={styles.heading}>
            Meditation and Manifestation Courses Built Around Your Real Life
          </h2>
          <p className={styles.lead}>
            Learn online meditation, mindfulness, and manifestation practices that fit your schedule,
            ease everyday stress, and grow into a routine you will actually keep.
          </p>
        </div>

        <div className={styles.layout}>
          <div className={styles.stage}>
            <div className={styles.orbit} aria-hidden="true">
              <svg className={styles.art} viewBox="0 0 240 240" focusable="false">
                <g className={styles.spinSlow}>
                  <circle cx="120" cy="120" r="116" className={styles.ring} />
                </g>
                <g className={styles.spinReverse}>
                  {BEADS.map((a) => (
                    <circle key={a} className={styles.bead} transform={`rotate(${a} 120 120)`} cx="120" cy="10" r="1.8" />
                  ))}
                </g>
                <circle cx="120" cy="120" r="88" className={styles.ringInner} />

                {reasons.map((reason, i) => (
                  <g key={reason.title} transform={`rotate(${i * STEP} 120 120)`}>
                    <ellipse
                      cx="120"
                      cy="62"
                      rx="20"
                      ry="34"
                      className={`${styles.petal} ${i === active ? styles.petalActive : ""}`}
                    />
                  </g>
                ))}

                <g className={styles.beam} style={{ rotate: `${angle}deg` }}>
                  <line x1="120" y1="74" x2="120" y2="32" />
                </g>

                {[[30, 62], [212, 84], [38, 196], [204, 204]].map(([x, y], i) => (
                  <circle key={x} className={styles.spark} style={{ animationDelay: `${i * -1}s` }} cx={x} cy={y} r="2" />
                ))}
              </svg>

              <div className={styles.core}>
                <span className={styles.coreRing} />
                <ActiveIcon key={active} className={styles.coreIcon} strokeWidth={1.5} />
              </div>

              {reasons.map(({ icon: Icon, title }, i) => (
                <span key={title} className={styles.slot} style={{ "--i": i } as CSSProperties}>
                  <button
                    type="button"
                    tabIndex={-1}
                    aria-hidden="true"
                    className={styles.node}
                    data-active={i === active}
                    onClick={() => select(i)}
                    onMouseEnter={() => select(i)}
                  >
                    <Icon className={styles.nodeIcon} strokeWidth={1.6} />
                  </button>
                </span>
              ))}
            </div>

            <div className={styles.controls}>
              <button
                type="button"
                className={styles.arrow}
                aria-label="Previous reason"
                onClick={() => select((active + COUNT - 1) % COUNT)}
              >
                <ChevronLeft size={20} aria-hidden="true" />
              </button>
              <p className={styles.counter} aria-live="polite">
                <span className={styles.counterNum}>{pad(active + 1)}</span>
                <span className={styles.counterTotal}> / {pad(COUNT)}</span>
                <span className={styles.counterTitle}>{reasons[active].title}</span>
              </p>
              <button
                type="button"
                className={styles.arrow}
                aria-label="Next reason"
                onClick={() => select((active + 1) % COUNT)}
              >
                <ChevronRight size={20} aria-hidden="true" />
              </button>
            </div>
          </div>

          <ul className={styles.list}>
            {reasons.map(({ icon: Icon, title, description, points }, i) => {
              const isActive = i === active;
              const tabId = `${uid}-tab-${i}`;
              const panelId = `${uid}-panel-${i}`;
              return (
                <li key={title} className={styles.item} data-active={isActive}>
                  <h3 className={styles.itemHeading}>
                    <button
                      id={tabId}
                      type="button"
                      className={styles.trigger}
                      aria-expanded={isActive}
                      aria-controls={panelId}
                      onClick={() => select(i)}
                    >
                      <span className={styles.icon}>
                        <Icon size={22} aria-hidden="true" />
                      </span>
                      <span className={styles.title}>{title}</span>
                      <span className={styles.num} aria-hidden="true">{pad(i + 1)}</span>
                      <ChevronDown className={styles.chev} size={20} aria-hidden="true" />
                    </button>
                  </h3>
                  <div
                    id={panelId}
                    role="region"
                    aria-labelledby={tabId}
                    aria-hidden={!isActive}
                    className={styles.panel}
                  >
                    <div className={styles.panelClip}>
                      <div className={styles.panelBody}>
                        <p className={styles.desc}>{description}</p>
                        <ul className={styles.points}>
                          {points.map((point) => (
                            <li key={point}>
                              <CircleCheck size={16} aria-hidden="true" />
                              {point}
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>

        <div className={styles.cta}>
          <div>
            <p className={styles.ctaTitle}>Ready to start a practice that fits your life?</p>
            <p className={styles.ctaText}>Choose a self-paced course or book a 1-on-1 session.</p>
          </div>
          <div className={styles.ctaActions}>
            <Link href="/courses" className={`btnPrimary ${styles.ctaButton}`}>
              Explore Courses
              <ArrowRight size={18} aria-hidden="true" />
            </Link>
            <Link href="/book-session" className={`btnSecondary ${styles.ctaButton}`}>
              Book a Session
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}