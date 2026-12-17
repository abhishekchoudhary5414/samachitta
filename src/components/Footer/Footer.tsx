"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Leaf,
  Mail,
  MapPin,
  Camera,
  Video,
  ThumbsUp,
  Wind,
  ArrowUp,
  type LucideIcon,
} from "lucide-react";
import styles from "./Footer.module.css";

const SOCIALS: Array<{ label: string; href: string; Icon: LucideIcon }> = [
  { label: "Instagram", href: "https://instagram.com", Icon: Camera },
  { label: "YouTube", href: "https://youtube.com", Icon: Video },
  { label: "Facebook", href: "https://facebook.com", Icon: ThumbsUp },
];

const EXPLORE = [
  { label: "Home", href: "/" },
  { label: "About", href: "/about" },
  { label: "All Courses", href: "/courses" },
  { label: "Guided Meditations", href: "/meditations" },
  { label: "Book a Session", href: "/book-session" },
  { label: "Contact", href: "/contact" },
];

const CATEGORIES = [
  { label: "Meditation & Mindfulness", href: "/courses/meditation-mindfulness" },
  { label: "Manifestation & Abundance", href: "/courses/manifestation-abundance" },
  { label: "Personal Growth & Self-Love", href: "/courses/personal-growth" },
  { label: "Breathwork for Calm & Focus", href: "/courses/breathwork-calm-focus" },
  { label: "Manifestation Mastery (Live)", href: "/courses/manifestation-mastery" },
];

const LEGAL = [
  { label: "Privacy Policy", href: "/privacy-policy" },
  { label: "Terms & Conditions", href: "/terms" },
  { label: "Refund Policy", href: "/refund-policy" },
];

/* Repeating wave path. Shifting it by one `len` loops seamlessly. */
const wave = (y: number, amp: number, len = 240, count = 24) =>
  `M0 ${y} q${len / 4} ${-amp} ${len / 2} 0` +
  ` t${len / 2} 0`.repeat(count - 1) +
  ` V240 H0 Z`;

const WAVE_BACK = wave(150, 10);
const WAVE_FRONT = wave(176, 8);

function Pine({
  x,
  y,
  scale = 1,
  delay = 0,
}: {
  x: number;
  y: number;
  scale?: number;
  delay?: number;
}) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <g className={`${styles.sway} ${styles[`delay${delay}`]}`}>
        <rect className={styles.trunk} x="-4" y="4" width="8" height="16" rx="2" />
        <polygon className={styles.pineDark} points="0,-62 20,-24 -20,-24" />
        <polygon className={styles.pineLight} points="0,-44 26,-4 -26,-4" />
        <polygon className={styles.pineDark} points="0,-26 32,12 -32,12" />
      </g>
    </g>
  );
}

function Lotus({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <g className={styles.bob}>
        <ellipse className={styles.pad} cx="0" cy="4" rx="24" ry="5" />
        <ellipse className={styles.petal} cx="-9" cy="-6" rx="6" ry="14" transform="rotate(-32 -9 4)" />
        <ellipse className={styles.petal} cx="9" cy="-6" rx="6" ry="14" transform="rotate(32 9 4)" />
        <ellipse className={styles.petal} cx="0" cy="-9" rx="6" ry="16" />
        <circle className={styles.lotusCore} cx="0" cy="-2" r="3" />
      </g>
    </g>
  );
}

function SkyScene() {
  return (
    <svg
      className={styles.sceneSvg}
      viewBox="0 0 1440 240"
      preserveAspectRatio="xMidYMax slice"
      aria-hidden="true"
      focusable="false"
    >
      <circle className={styles.sunGlow} cx="1130" cy="104" r="92" />
      <circle className={styles.sun} cx="1130" cy="104" r="46" />

      <g transform="translate(180 46)">
        <g className={styles.cloudSlow}>
          <circle className={styles.cloud} cx="22" cy="34" r="20" />
          <circle className={styles.cloud} cx="58" cy="22" r="26" />
          <circle className={styles.cloud} cx="96" cy="34" r="20" />
          <rect className={styles.cloud} x="22" y="34" width="74" height="20" rx="10" />
        </g>
      </g>
      <g transform="translate(700 24)">
        <g className={styles.cloudFast}>
          <circle className={styles.cloudShade} cx="18" cy="28" r="16" />
          <circle className={styles.cloudShade} cx="46" cy="18" r="21" />
          <circle className={styles.cloudShade} cx="76" cy="28" r="16" />
          <rect className={styles.cloudShade} x="18" y="28" width="58" height="16" rx="8" />
        </g>
      </g>

      <g className={styles.birds}>
        <path d="M420 70 q8 -9 16 0 q8 -9 16 0" />
        <path d="M468 88 q6 -7 12 0 q6 -7 12 0" />
      </g>

      <path
        className={styles.mountainFar}
        d="M0 240 V150 L160 80 L300 140 L450 60 L640 150 L800 90 L980 160 L1180 100 L1320 150 L1440 110 V240 Z"
      />
      <path
        className={styles.hillMid}
        d="M0 240 V170 Q180 110 360 160 T720 150 T1080 165 T1440 140 V240 Z"
      />
      <path
        className={styles.hillFront}
        d="M0 240 V200 Q240 160 480 195 T960 190 T1440 185 V240 Z"
      />

      <Pine x={90} y={206} scale={1.1} />
      <Pine x={160} y={214} scale={0.8} delay={1} />
      <Pine x={1290} y={200} scale={1} delay={2} />
      <Pine x={1360} y={210} scale={0.75} delay={3} />
    </svg>
  );
}

function WaterScene({ breathing }: { breathing: boolean }) {
  return (
    <div className={`${styles.waterScene} ${breathing ? styles.breathing : ""}`}>
      <svg
        className={styles.sceneSvg}
        viewBox="0 0 1440 240"
        preserveAspectRatio="xMidYMax slice"
        aria-hidden="true"
        focusable="false"
      >
        <path
          className={styles.mountainFar}
          d="M0 150 L200 96 L360 140 L560 80 L760 144 L960 92 L1160 142 L1320 104 L1440 140 V160 H0 Z"
        />

        <rect className={styles.water} x="0" y="146" width="1440" height="94" />
        <path className={`${styles.waveBack} ${styles.waveSlow}`} d={WAVE_BACK} />
        <path className={`${styles.waveFront} ${styles.waveFast}`} d={WAVE_FRONT} />


        <Lotus x={470} y={176} scale={1.1} />
        <Lotus x={990} y={184} scale={0.9} />
        <Lotus x={1150} y={170} scale={0.7} />
        <Lotus x={100} y={200} scale={1.2} />
        <Lotus x={750} y={150} scale={0.9} />


        <circle className={`${styles.firefly} ${styles.f1}`} cx="560" cy="100" r="2.5" />
        <circle className={`${styles.firefly} ${styles.f2}`} cx="880" cy="84" r="2.5" />
        <circle className={`${styles.firefly} ${styles.f3}`} cx="1040" cy="116" r="2" />
        <circle className={`${styles.firefly} ${styles.f4}`} cx="380" cy="118" r="2" />
      </svg>
    </div>
  );
}

export default function Footer() {
  const [breathing, setBreathing] = useState(false);

  const scrollToTop = () => window.scrollTo({ top: 0, behavior: "smooth" });

  return (
    <footer className={styles.footer}>
      <div className={styles.skyScene}>
        <SkyScene />
      </div>

      <div className={`container ${styles.grid}`}>
        <div className={styles.brandCol}>
          <Link href="/" className={styles.logo}>
            <span className={styles.logoMark}>
              <Leaf size={18} aria-hidden="true" />
            </span>
            <span className={styles.logoText}>Samachitta</span>
          </Link>
          <p className={styles.brandDesc}>
            Guiding individuals across the United States toward deeper calm,
            mindful presence, and intentional living through online courses,
            guided meditations, and 1-on-1 coaching.
          </p>
          <div className={styles.socials}>
            {SOCIALS.map(({ label, href, Icon }) => (
              <a
                key={label}
                href={href}
                target="_blank"
                rel="noreferrer"
                aria-label={label}
                className={styles.socialLink}
              >
                <Icon size={18} aria-hidden="true" />
              </a>
            ))}
          </div>
        </div>

        <nav aria-label="Explore">
          <h3 className={styles.colTitle}>Explore</h3>
          <ul className={styles.linkList}>
            {EXPLORE.map(({ label, href }) => (
              <li key={href}>
                <Link href={href}>{label}</Link>
              </li>
            ))}
          </ul>
        </nav>

        <nav aria-label="Course categories">
          <h3 className={styles.colTitle}>Course Categories</h3>
          <ul className={styles.linkList}>
            {CATEGORIES.map(({ label, href }) => (
              <li key={href}>
                <Link href={href}>{label}</Link>
              </li>
            ))}
          </ul>
        </nav>

        <div>
          <h3 className={styles.colTitle}>Contact &amp; Legal</h3>
          <ul className={styles.contactList}>
            <li>
              <span className={styles.contactIcon}>
                <Mail size={16} aria-hidden="true" />
              </span>
              <a href="mailto:hello@serenapath.com">hello@serenapath.com</a>
            </li>
            <li>
              <span className={styles.contactIcon}>
                <MapPin size={16} aria-hidden="true" />
              </span>
              <span>Serving Clients Nationwide (USA)</span>
            </li>
          </ul>
          <div className={styles.legalLinks}>
            {LEGAL.map(({ label, href }) => (
              <Link key={href} href={href}>
                {label}
              </Link>
            ))}
          </div>
        </div>
      </div>

      <div className={styles.disclaimerWrap}>
        <div className="container">
          <p className={styles.disclaimer}>
            <strong>Wellness Disclaimer:</strong> All meditation programs,
            manifestation courses, and coaching sessions offered on Samachitta
            are educational and personal wellness offerings. They are not
            intended to diagnose, treat, cure, or prevent any medical or mental
            health condition, and are not a substitute for professional medical
            or psychological care.
          </p>
        </div>
      </div>

      <div className={styles.bottomBar}>
        <div className={`container ${styles.bottomInner}`}>
          <p>&copy; {new Date().getFullYear()} Samachitta. All rights reserved.</p>
          <div className={styles.actions}>

            <button
              type="button"
              className={styles.topBtn}
              aria-label="Back to top"
              onClick={scrollToTop}
            >
              <ArrowUp size={16} aria-hidden="true" />
            </button>
          </div>
          <p>Prices in USD ($) &bull; United States</p>
        </div>
      </div>

      <WaterScene breathing={breathing} />
    </footer>
  );
}