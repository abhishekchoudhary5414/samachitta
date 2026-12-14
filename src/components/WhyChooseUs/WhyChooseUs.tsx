"use client";

import { useState } from "react";
import {
  Compass,
  Smile,
  Laptop,
  Feather,
  HeartHandshake,
  Clock,
  type LucideIcon,
} from "lucide-react";
import styles from "./WhyChooseUs.module.css";

type Reason = {
  icon: LucideIcon;
  title: string;
  description: string;
};

const reasons: Reason[] = [
  {
    icon: Compass,
    title: "Personalized Guidance",
    description:
      "Course pathways and coaching that adapt to your goals, your experience level, and your pace.",
  },
  {
    icon: Smile,
    title: "Beginner-Friendly Programs",
    description:
      "Clear, judgment-free lessons that help anyone start meditating with confidence. No experience needed.",
  },
  {
    icon: Laptop,
    title: "Flexible Online Learning",
    description:
      "Stream video lessons and guided audio on your phone, tablet, or laptop, anytime, anywhere in the U.S.",
  },
  {
    icon: Feather,
    title: "Practical Meditation Techniques",
    description:
      "Breathwork and mindfulness tools you can use between meetings, on your commute, or before bed.",
  },
  {
    icon: HeartHandshake,
    title: "Supportive Environment",
    description:
      "A calm, encouraging space for authentic growth and manifestation practice, never pressure.",
  },
  {
    icon: Clock,
    title: "Self-Paced Courses",
    description:
      "Revisit any lesson as often as you like with lifetime access to the programs you enroll in.",
  },
];

const PETAL_ANGLE = 360 / reasons.length;

export default function WhyChooseUs() {
  const [active, setActive] = useState(0);
  const ActiveIcon = reasons[active].icon;

  return (
    <section
      className={`section sectionLight ${styles.section}`}
      aria-labelledby="why-choose-us-heading"
    >
      <div className={`container ${styles.layout}`}>
        <div className={styles.intro}>
          <span className="sectionEyebrow">Why Samachitta</span>
          <h2 id="why-choose-us-heading" className={styles.heading}>
            Meditation and Manifestation Courses Built Around Your Real Life
          </h2>
          <p className={styles.lead}>
            Learn online meditation, mindfulness, and manifestation practices
            that fit your schedule, ease everyday stress, and grow into a
            routine you will actually keep.
          </p>

          <div className={styles.art} aria-hidden="true">
            <svg
              className={styles.mandala}
              viewBox="0 0 240 240"
              focusable="false"
            >
              <circle cx="120" cy="120" r="116" className={styles.ring} />
              <circle cx="120" cy="120" r="88" className={styles.ringInner} />
              {reasons.map((reason, i) => (
                <g
                  key={reason.title}
                  transform={`rotate(${i * PETAL_ANGLE} 120 120)`}
                >
                  <ellipse
                    cx="120"
                    cy="66"
                    rx="26"
                    ry="46"
                    className={`${styles.petal} ${i === active ? styles.petalActive : ""}`}
                  />
                  <circle
                    cx="120"
                    cy="12"
                    r="4"
                    className={`${styles.dot} ${i === active ? styles.dotActive : ""}`}
                  />
                </g>
              ))}
            </svg>
            <div className={styles.core}>
              <ActiveIcon key={active} className={styles.coreIcon} />
            </div>
          </div>
        </div>

        <ul className={styles.list}>
          {reasons.map(({ icon: Icon, title, description }, i) => {
            const isActive = i === active;
            return (
              <li
                key={title}
                className={styles.item}
                data-active={isActive}
                onMouseEnter={() => setActive(i)}
              >
                <span className={styles.icon}>
                  <Icon size={22} aria-hidden="true" />
                </span>
                <h3 className={styles.title}>
                  <button
                    type="button"
                    className={styles.trigger}
                    aria-pressed={isActive}
                    onClick={() => setActive(i)}
                    onFocus={() => setActive(i)}
                  >
                    {title}
                  </button>
                </h3>
                <p className={styles.desc}>{description}</p>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}