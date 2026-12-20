import Link from "next/link";
import {
  Camera,
  Leaf,
  ThumbsUp,
  Video,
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
  { label: "Free Resources", href: "/free-resources" },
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
  { label: "Disclaimer", href: "/disclaimer" },
];

const LINK_COLUMNS = [
  { title: "Explore", label: "Explore", links: EXPLORE },
  { title: "Course Categories", label: "Course categories", links: CATEGORIES },
  { title: "Policies & Legal", label: "Policies and legal", links: LEGAL },
];

/* Repeating wave path. Shifting it by one `len` loops seamlessly. */
const wave = (y: number, amp: number, len = 240, count = 24) =>
  `M0 ${y} q${len / 4} ${-amp} ${len / 2} 0` +
  ` t${len / 2} 0`.repeat(count - 1) +
  ` V240 H0 Z`;

const WAVE_BACK = wave(152, 10);
const WAVE_FRONT = wave(178, 8);

const FIREFLIES = [
  { id: "f1", cx: 560, cy: 100, r: 2.5 },
  { id: "f2", cx: 880, cy: 84, r: 2.5 },
  { id: "f3", cx: 1040, cy: 116, r: 2 },
  { id: "f4", cx: 380, cy: 118, r: 2 },
];

const LOTUSES = [
  { id: "l1", x: 470, y: 178, scale: 1.1 },
  { id: "l2", x: 960, y: 190, scale: 0.9 },
  { id: "l3", x: 1060, y: 214, scale: 0.7 },
  { id: "l4", x: 600, y: 214, scale: 1.2 },
  { id: "l5", x: 750, y: 166, scale: 0.9 },
];

const PINES = [
  { id: "p1", x: 70, y: 196, scale: 1.1, delay: 0 },
  { id: "p2", x: 150, y: 206, scale: 0.8, delay: 1 },
  { id: "p3", x: 1320, y: 192, scale: 1, delay: 2 },
  { id: "p4", x: 1390, y: 202, scale: 0.75, delay: 3 },
];

function Pine({ x, y, scale, delay }: { x: number; y: number; scale: number; delay: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <g className={`${styles.sway} ${styles[`delay${delay}`] ?? ""}`}>
        <rect className={styles.trunk} x="-4" y="4" width="8" height="16" rx="2" />
        <polygon className={styles.pineDark} points="0,-62 20,-24 -20,-24" />
        <polygon className={styles.pineLight} points="0,-44 26,-4 -26,-4" />
        <polygon className={styles.pineDark} points="0,-26 32,12 -32,12" />
      </g>
    </g>
  );
}

function Lotus({ x, y, scale }: { x: number; y: number; scale: number }) {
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

/* One background scene pinned to the bottom of the footer. */
function BottomScene() {
  return (
    <div className={styles.scene} aria-hidden="true">
      <svg
        className={styles.sceneSvg}
        viewBox="0 0 1440 240"
        preserveAspectRatio="xMidYMax slice"
        focusable="false"
      >
        {/* Sky */}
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

        {/* Mountains */}
        <path
          className={styles.mountainFar}
          d="M0 150 L160 80 L300 140 L450 60 L640 150 L800 90 L980 160 L1180 100 L1320 150 L1440 110 V240 H0 Z"
        />

        {/* Water */}
        <rect className={styles.water} x="0" y="148" width="1440" height="92" />
        <path className={`${styles.waveBack} ${styles.waveSlow}`} d={WAVE_BACK} />
        <path className={`${styles.waveFront} ${styles.waveFast}`} d={WAVE_FRONT} />

        {LOTUSES.map(({ id, x, y, scale }) => (
          <Lotus key={id} x={x} y={y} scale={scale} />
        ))}

        {FIREFLIES.map(({ id, cx, cy, r }) => (
          <circle
            key={id}
            className={`${styles.firefly} ${styles[id] ?? ""}`}
            cx={cx}
            cy={cy}
            r={r}
          />
        ))}

        {/* Shores + pines */}
        <path className={styles.land} d="M0 240 V170 Q120 150 230 180 Q290 198 330 240 Z" />
        <path className={styles.land} d="M1440 240 V166 Q1330 146 1230 178 Q1170 196 1130 240 Z" />
        {PINES.map(({ id, ...pine }) => (
          <Pine key={id} {...pine} />
        ))}
      </svg>
    </div>
  );
}

export default function Footer() {
  return (
    <footer className={styles.footer}>
      <BottomScene />

      <div className={`container ${styles.grid}`}>
        <div className={styles.brandCol}>
          <Link href="/" className={styles.logo}>
            <span className={styles.logoMark}>
              <img src="/logo/logo.svg" alt="SamaChitta" style={{ width: "100%", height: "100%", objectFit: "contain" }} />
            </span>
            <span className={styles.logoText}>SamaChitta</span>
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

        {LINK_COLUMNS.map(({ title, label, links }) => (
          <nav key={title} aria-label={label}>
            <h3 className={styles.colTitle}>{title}</h3>
            <ul className={styles.linkList}>
              {links.map(({ label: text, href }) => (
                <li key={href}>
                  <Link href={href}>{text}</Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>

      <div className={styles.disclaimerWrap}>
        <div className="container">
          <p className={styles.disclaimer}>
            <strong>Wellness Disclaimer:</strong> All meditation programs,
            manifestation courses, and coaching sessions offered on SamaChitta
            are educational and personal wellness offerings. They are not
            intended to diagnose, treat, cure, or prevent any medical or mental
            health condition, and are not a substitute for professional medical
            or psychological care.
          </p>
        </div>
      </div>

      <div className={styles.bottomBar}>
        <div className={`container ${styles.bottomInner}`}>
          <p>&copy; {new Date().getFullYear()} SamaChitta. All rights reserved.</p>
          <p>
            <a href="mailto:contact@samachitta.com">contact@samachitta.com</a>
          </p>
          <p>Prices in USD ($) &bull; United States</p>
        </div>
      </div>
    </footer>
  );
}