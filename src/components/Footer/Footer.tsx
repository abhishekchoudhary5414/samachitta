import Link from "next/link";
import siteContact from "@/data/site-contact.json";
import { Leaf } from "lucide-react";
import styles from "./Footer.module.css";

const EXPLORE = [
  { label: "Home", href: "/" },
  { label: "About", href: "/about" },
  { label: "All Courses", href: "/courses" },
  { label: "Guided Meditations", href: "/meditations" },
  { label: "Free Resources", href: "/free-resources" },
  { label: "Book a Session", href: "/book-session" },
  { label: "Contact", href: "/contact" },
];

const LEGAL = [
  { label: "Privacy Policy", href: "/privacy-policy" },
  { label: "Terms & Conditions", href: "/terms" },
  { label: "Refund Policy", href: "/refund-policy" },
  { label: "Disclaimer", href: "/disclaimer" },
];

const LINK_COLUMNS = [
  { title: "Explore", label: "Explore", links: EXPLORE },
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

export default function Footer({
  categories = [],
}: {
  categories?: Array<{ name: string; slug: string }>;
}) {
  const categoryLinks = categories.map((category) => ({
    label: category.name,
    href: `/courses?category=${encodeURIComponent(category.slug)}`,
  }));

  const linkColumns = [
    { title: "Explore", label: "Explore", links: EXPLORE },
    ...(categoryLinks.length
      ? [{ title: "Course Categories", label: "Course categories", links: categoryLinks }]
      : []),
    { title: "Policies & Legal", label: "Policies and legal", links: LEGAL },
  ];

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
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: "0.6rem",
              marginTop: "1rem",
            }}
            aria-label="Social media links"
          >
            {[
              {
                label: "Facebook",
                href: siteContact.socialLinks.facebook,
                svg: (
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                    <path d="M22 12a10 10 0 1 0-11.56 9.88v-6.99H7.9V12h2.54V9.8c0-2.5 1.49-3.89 3.78-3.89 1.09 0 2.24.2 2.24.2v2.46h-1.26c-1.24 0-1.63.77-1.63 1.56V12h2.78l-.44 2.89h-2.34v6.99A10 10 0 0 0 22 12Z" />
                  </svg>
                ),
              },
              {
                label: "X (Twitter)",
                href: siteContact.socialLinks.twitter,
                svg: (
                  <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                  </svg>
                ),
              },
              {
                label: "Pinterest",
                href: siteContact.socialLinks.pinterest,
                svg: (
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                    <path d="M12 2a10 10 0 0 0-3.64 19.31c-.1-.82-.19-2.08.04-2.98l1.39-5.89s-.35-.71-.35-1.76c0-1.65.96-2.88 2.15-2.88 1.01 0 1.5.76 1.5 1.67 0 1.02-.65 2.54-.99 3.95-.28 1.18.6 2.15 1.77 2.15 2.12 0 3.75-2.24 3.75-5.47 0-2.86-2.06-4.86-5-4.86-3.41 0-5.41 2.56-5.41 5.2 0 1.03.4 2.14.89 2.74.1.12.11.22.08.34l-.33 1.35c-.05.22-.18.27-.41.16-1.52-.71-2.47-2.93-2.47-4.72 0-3.84 2.79-7.37 8.05-7.37 4.23 0 7.51 3.01 7.51 7.04 0 4.2-2.65 7.58-6.33 7.58-1.24 0-2.4-.64-2.8-1.4l-.76 2.9c-.28 1.06-1.02 2.39-1.52 3.2A10 10 0 1 0 12 2Z" />
                  </svg>
                ),
              },
              {
                label: "YouTube",
                href: siteContact.socialLinks.youtube,
                svg: (
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                    <path d="M23.5 6.19a3.02 3.02 0 0 0-2.12-2.14C19.5 3.5 12 3.5 12 3.5s-7.5 0-9.38.55A3.02 3.02 0 0 0 .5 6.19 31.6 31.6 0 0 0 0 12a31.6 31.6 0 0 0 .5 5.81 3.02 3.02 0 0 0 2.12 2.14c1.88.55 9.38.55 9.38.55s7.5 0 9.38-.55a3.02 3.02 0 0 0 2.12-2.14A31.6 31.6 0 0 0 24 12a31.6 31.6 0 0 0-.5-5.81ZM9.55 15.57V8.43L15.82 12l-6.27 3.57Z" />
                  </svg>
                ),
              },
              {
                label: "Instagram",
                href: siteContact.socialLinks.instagram,
                svg: (
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                    <path d="M7.8 2h8.4C19.4 2 22 4.6 22 7.8v8.4a5.8 5.8 0 0 1-5.8 5.8H7.8C4.6 22 2 19.4 2 16.2V7.8A5.8 5.8 0 0 1 7.8 2Zm-.2 2A3.6 3.6 0 0 0 4 7.6v8.8C4 18.39 5.61 20 7.6 20h8.8a3.6 3.6 0 0 0 3.6-3.6V7.6C20 5.61 18.39 4 16.4 4H7.6Zm9.65 1.5a1.25 1.25 0 1 1 0 2.5 1.25 1.25 0 0 1 0-2.5ZM12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10Zm0 2a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z" />
                  </svg>
                ),
              },
            ].map((item) => (
              <a
                key={item.label}
                href={item.href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={item.label}
                title={item.label}
                style={{
                  width: "36px",
                  height: "36px",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  borderRadius: "999px",
                  border: "1px solid var(--border)",
                  color: "var(--text-main)",
                  textDecoration: "none",
                }}
              >
                {item.svg}
              </a>
            ))}
          </div>
        </div>

        {linkColumns.map(({ title, label, links }) => (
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