"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, Camera, ExternalLink, Sprout, Play, Video, X } from "lucide-react";
import styles from "./SocialMediaSection.module.css";

/* ===== Types & helpers ===== */

export type SocialPlatform = "youtube" | "instagram";

export interface PublicPost {
  id: string;
  platform: SocialPlatform;
  title: string;
  description: string | null;
  postUrl: string;
  postType: string;
  embedUrl: string | null;
  thumbnailUrl: string | null;
}

export interface PublicSettings {
  youtubeChannelUrl: string | null;
  instagramProfileUrl: string | null;
  sectionHeading: string;
  sectionDescription: string;
  isSectionEnabled: boolean;
}

export type SocialEvent = "play" | "outbound";

/** Fire-and-forget analytics call. Never blocks or throws. */
export function trackSocialEvent(postId: string, eventType: SocialEvent, pagePath: string) {
  fetch("/api/social-media", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ postId, eventType, pagePath }),
  }).catch(() => {});
}

/** Adds autoplay to an embed URL, whether or not it already has a query string. */
export function withAutoplay(embedUrl: string) {
  return `${embedUrl}${embedUrl.includes("?") ? "&" : "?"}autoplay=1`;
}

/* ===== SVG scenes ===== */

/* ---------- helpers (module-level so they are computed once) ---------- */

const SUN = { x: 1190, y: 120 };

const RAYS = Array.from({ length: 14 }, (_, i) => {
  const a = (i / 14) * Math.PI * 2;
  const r1 = 74;
  const r2 = i % 2 === 0 ? 118 : 100;
  return {
    x1: +(SUN.x + Math.cos(a) * r1).toFixed(1),
    y1: +(SUN.y + Math.sin(a) * r1).toFixed(1),
    x2: +(SUN.x + Math.cos(a) * r2).toFixed(1),
    y2: +(SUN.y + Math.sin(a) * r2).toFixed(1),
  };
});

/** Sine-like wave strip, twice the viewBox width so it can scroll seamlessly. */
function wavePath(y: number, amp: number, len: number) {
  const segments = Math.ceil(2880 / (len / 2));
  return `M0 ${y} q ${len / 4} ${-amp} ${len / 2} 0${` t ${len / 2} 0`.repeat(segments - 1)} V360 H0 Z`;
}

const WAVE_BACK = wavePath(284, 7, 240);
const WAVE_FRONT = wavePath(318, 9, 320);

/** Deterministic grass blades so server and client markup match. */
function blades(start: number, count: number, step: number, tall: number) {
  return Array.from({ length: count }, (_, i) => {
    const x = start + i * step;
    const h = tall + ((i * 37) % 28);
    const lean = ((i * 53) % 17) - 8;
    return {
      d: `M${x} 360 Q${x + lean * 0.4} ${360 - h * 0.55} ${x + lean} ${360 - h} Q${x + 7 + lean * 0.2} ${360 - h * 0.5} ${x + 8} 360 Z`,
      tone: i % 3,
    };
  });
}

const GRASS_LEFT = blades(-6, 22, 9, 34);
const GRASS_RIGHT = blades(1234, 22, 10, 34);

/* ---------- small building blocks ---------- */

function Cloud({ x, y, scale, variant }: { x: number; y: number; scale: number; variant: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <g className={`${styles.cloud} ${variant}`}>
        <ellipse className={styles.cloudShade} cx="0" cy="14" rx="96" ry="18" />
        <ellipse className={styles.cloudBody} cx="-34" cy="0" rx="40" ry="24" />
        <ellipse className={styles.cloudBody} cx="8" cy="-14" rx="42" ry="30" />
        <ellipse className={styles.cloudBody} cx="50" cy="2" rx="38" ry="22" />
        <ellipse className={styles.cloudBody} cx="0" cy="8" rx="84" ry="16" />
      </g>
    </g>
  );
}

function Leaf({ x, y, scale }: { x: number; y: number; scale: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <g className={styles.leaf}>
        <path className={styles.leafBody} d="M0 0 C8 -12 22 -12 30 0 C22 12 8 12 0 0 Z" />
        <path className={styles.leafVein} d="M2 0 H27" />
      </g>
    </g>
  );
}

function Bird({ x, y, scale, variant }: { x: number; y: number; scale: number; variant: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <g className={`${styles.bird} ${variant}`}>
        <path className={styles.birdWing} d="M0 0 Q10 -10 20 0 Q30 -10 40 0" />
      </g>
    </g>
  );
}

const f = (n: number) => +n.toFixed(1);

const CANOPY: [number, number, number][] = [
  [-50, -122, 32],
  [-22, -152, 38],
  [24, -156, 38],
  [54, -124, 32],
  [0, -124, 42],
  [-32, -100, 28],
  [34, -100, 28],
  [0, -178, 28],
];

/** Peacock train: alternating long/short feathers fanned over 168 degrees. */
const FAN = Array.from({ length: 15 }, (_, i) => {
  const L = i % 2 === 0 ? 136 : 118;
  return {
    angle: -84 + i * 12,
    eyeY: f(-L * 0.84),
    d: `M0 0 C-9 ${f(-L * 0.3)} -12 ${f(-L * 0.72)} 0 ${-L} C12 ${f(-L * 0.72)} 9 ${f(-L * 0.3)} 0 0 Z`,
    shaft: `M0 0 V${-L}`,
  };
});

function Tree({ x, y, scale, variant = "" }: { x: number; y: number; scale: number; variant?: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <path className={styles.trunk} d="M-18 4 C-10 -24 -8 -58 -6 -98 L6 -98 C8 -58 10 -24 20 4 Z" />
      <path className={styles.trunkShade} d="M2 -98 L6 -98 C8 -58 10 -24 20 4 L8 4 C6 -30 4 -62 2 -98 Z" />
      <path className={styles.branch} d="M-3 -72 C-26 -84 -40 -98 -52 -120" />
      <path className={styles.branch} d="M3 -80 C26 -92 40 -106 52 -124" />
      <path className={styles.branch} d="M0 -98 C0 -112 -2 -124 -2 -140" />
      <g className={`${styles.canopy} ${variant}`}>
        {CANOPY.map(([cx, cy, r], i) => (
          <circle key={`d${i}`} className={styles.leafDark} cx={cx} cy={cy} r={r} />
        ))}
        {CANOPY.map(([cx, cy, r], i) => (
          <circle key={`m${i}`} className={styles.leafMid} cx={cx - 6} cy={cy - 8} r={f(r * 0.68)} />
        ))}
        {CANOPY.map(([cx, cy, r], i) => (
          <circle key={`l${i}`} className={styles.leafLight} cx={cx - 12} cy={cy - 15} r={f(r * 0.32)} />
        ))}
      </g>
    </g>
  );
}

function Deer({ x, y, scale }: { x: number; y: number; scale: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      {/* far legs */}
      <path className={styles.deerDark} d="M-18 -44 L-16 -20 L-18 -2 L-13 -2 L-9 -22 L-4 -44 Z" />
      <path className={styles.deerDark} d="M24 -44 L26 -20 L24 -2 L29 -2 L32 -22 L36 -44 Z" />
      {/* near legs */}
      <path className={styles.deerBody} d="M-28 -44 L-26 -20 L-28 -2 L-23 -2 L-19 -22 L-14 -44 Z" />
      <path className={styles.deerBody} d="M14 -44 L16 -20 L14 -2 L19 -2 L22 -22 L26 -44 Z" />
      {/* body */}
      <ellipse className={styles.deerBody} cx="0" cy="-50" rx="34" ry="16" />
      <ellipse className={styles.deerBelly} cx="0" cy="-42" rx="28" ry="8" />
      <ellipse className={styles.deerRump} cx="-30" cy="-52" rx="6" ry="8" />
      {/* neck */}
      <path className={styles.deerBody} d="M18 -60 C26 -76 34 -90 40 -100 L52 -94 C46 -82 40 -66 32 -50 Z" />
      {/* head + antlers */}
      <g className={styles.headNod}>
        <path className={styles.antler} d="M48 -110 C44 -128 40 -140 44 -154 M44 -134 C52 -140 56 -146 58 -156 M44 -144 C36 -146 30 -150 28 -158" />
        <path className={styles.antler} d="M54 -110 C56 -126 60 -138 68 -150 M58 -132 C66 -132 72 -136 76 -144" />
        <ellipse className={styles.deerBody} cx="52" cy="-102" rx="13" ry="8" transform="rotate(25 52 -102)" />
        <ellipse className={styles.deerBody} cx="63" cy="-97" rx="6" ry="5" />
        <circle className={styles.deerNose} cx="67" cy="-96" r="2.4" />
        <circle className={styles.eye} cx="55" cy="-105" r="1.8" />
        <g className={styles.earFlick}>
          <path className={styles.deerBody} d="M44 -108 L36 -124 L51 -113 Z" />
          <path className={styles.earInner} d="M44 -110 L40 -119 L48 -113 Z" />
        </g>
      </g>
    </g>
  );
}

function Rabbit({ x, y, scale }: { x: number; y: number; scale: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <g className={styles.hop}>
        <circle className={styles.rabbitTail} cx="-22" cy="-16" r="6" />
        <ellipse className={styles.rabbitBody} cx="0" cy="-16" rx="20" ry="13" />
        <circle className={styles.rabbitHaunch} cx="-8" cy="-14" r="12" />
        <ellipse className={styles.rabbitHaunch} cx="-12" cy="-2" rx="11" ry="3.5" />
        <ellipse className={styles.rabbitBody} cx="14" cy="-3" rx="6" ry="3" />
        <circle className={styles.rabbitBody} cx="20" cy="-26" r="10" />
        <g className={styles.earTwitch}>
          <ellipse className={styles.rabbitBody} cx="18" cy="-46" rx="3.6" ry="12" transform="rotate(-8 18 -46)" />
          <ellipse className={styles.rabbitBody} cx="25" cy="-45" rx="3.4" ry="11" transform="rotate(12 25 -45)" />
          <ellipse className={styles.earInner} cx="18" cy="-46" rx="1.6" ry="8" transform="rotate(-8 18 -46)" />
        </g>
        <circle className={styles.eye} cx="23" cy="-28" r="1.8" />
        <circle className={styles.rabbitNose} cx="29" cy="-25" r="1.8" />
      </g>
    </g>
  );
}

function Heron({ x, y, scale }: { x: number; y: number; scale: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${-scale} ${scale})`}>
      <path className={styles.heronLeg} d="M-2 -50 L-2 0 M6 -48 L8 0" />
      <path className={styles.heronBody} d="M-26 -70 C-20 -92 14 -94 30 -78 C34 -66 20 -52 -4 -50 C-18 -52 -28 -60 -26 -70 Z" />
      <path className={styles.heronBody} d="M-26 -70 L-46 -62 L-28 -62 Z" />
      <path className={styles.heronWing} d="M-18 -76 C-4 -86 14 -84 24 -76 C10 -66 -6 -62 -18 -76 Z" />
      <g className={styles.neckSway}>
        <path className={styles.heronNeck} d="M24 -80 C40 -96 24 -112 34 -128" />
        <ellipse className={styles.heronHead} cx="38" cy="-132" rx="8" ry="5" />
        <path className={styles.heronStripe} d="M34 -136 C26 -140 20 -138 14 -134" />
        <path className={styles.heronBeak} d="M45 -133 L74 -126 L45 -128 Z" />
        <circle className={styles.eye} cx="40" cy="-133" r="1.4" />
      </g>
    </g>
  );
}

function Fish({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <g className={styles.fishJump}>
        <path className={styles.fishBody} d="M0 0 C8 -8 20 -8 28 0 C20 8 8 8 0 0 Z" />
        <path className={styles.fishTail} d="M28 0 L38 -7 L36 0 L38 7 Z" />
        <circle className={styles.eye} cx="6" cy="-1" r="1.3" />
      </g>
      <ellipse className={styles.splash} cx="56" cy="2" rx="22" ry="4" />
    </g>
  );
}

function Butterfly({ x, y, variant = "" }: { x: number; y: number; variant?: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <g className={`${styles.butterfly} ${variant}`}>
        <g className={styles.wingL}>
          <path className={styles.wingFill} d="M0 0 C-12 -14 -22 -10 -16 0 C-22 8 -10 12 0 0 Z" />
          <circle className={styles.wingSpot} cx="-12" cy="-3" r="2" />
        </g>
        <g className={styles.wingR}>
          <path className={styles.wingFill} d="M0 0 C12 -14 22 -10 16 0 C22 8 10 12 0 0 Z" />
          <circle className={styles.wingSpot} cx="12" cy="-3" r="2" />
        </g>
        <path className={styles.butterflyBody} d="M0 -5 V6" />
      </g>
    </g>
  );
}

function Peacock({ x, y, scale }: { x: number; y: number; scale: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <g transform="translate(-4 -54)">
        <g className={styles.fan}>
          {FAN.map((p, i) => (
            <g key={i} transform={`rotate(${p.angle})`}>
              <path className={styles.peaFeather} d={p.d} />
              <path className={styles.peaShaft} d={p.shaft} />
              <ellipse className={styles.peaEyeGold} cx="0" cy={p.eyeY} rx="9.5" ry="13" />
              <ellipse className={styles.peaEyeTeal} cx="0" cy={p.eyeY} rx="6" ry="8.6" />
              <ellipse className={styles.peaEyeBlue} cx="0" cy={p.eyeY - 1} rx="2.8" ry="4.4" />
            </g>
          ))}
        </g>
      </g>

      <path className={styles.peaLeg} d="M-4 -34 L-6 0 M-6 0 L-12 2 M-6 0 L0 2 M6 -34 L10 0 M10 0 L4 2 M10 0 L16 2" />
      <ellipse className={styles.peaBody} cx="0" cy="-50" rx="30" ry="18" />
      <path className={styles.peaWing} d="M-20 -56 C-4 -68 18 -64 26 -52 C10 -44 -10 -44 -20 -56 Z" />
      <ellipse className={styles.peaNeck} cx="24" cy="-58" rx="12" ry="14" />
      <path className={styles.peaNeck} d="M20 -62 C30 -78 34 -92 36 -104 L44 -102 C44 -88 42 -72 34 -56 Z" />
      <circle className={styles.peaNeck} cx="41" cy="-106" r="6" />
      <ellipse className={styles.peaFace} cx="43" cy="-106" rx="3" ry="2" />
      <path className={styles.peaBeak} d="M46 -106 L55 -104 L46 -102 Z" />
      <circle className={styles.peaEye} cx="43" cy="-107" r="1.1" />
      <path className={styles.peaCrest} d="M38 -111 L33 -124 M40 -112 L39 -127 M42 -111 L45 -124" />
      <circle className={styles.peaCrestTip} cx="33" cy="-125" r="2.2" />
      <circle className={styles.peaCrestTip} cx="39" cy="-128" r="2.2" />
      <circle className={styles.peaCrestTip} cx="45" cy="-125" r="2.2" />
    </g>
  );
}

/* ---------- exported scenes ---------- */

/** Sun, drifting clouds, birds and falling leaves. Sits behind the section header. */
export function SkyScene() {
  return (
    <svg
      data-ambient-motion
      className={styles.sky}
      viewBox="0 0 1440 420"
      preserveAspectRatio="xMaxYMin slice"
      aria-hidden="true"
      focusable="false"
      suppressHydrationWarning
    >
      <defs>
        <radialGradient id="nb-sun-glow">
          <stop offset="0" className={styles.stopSun} />
          <stop offset="1" className={styles.stopSunFade} />
        </radialGradient>
      </defs>

      <g>
        <circle cx={SUN.x} cy={SUN.y} r="190" fill="url(#nb-sun-glow)" className={styles.sunHalo} />
        <g className={styles.rays}>
          {RAYS.map((r, i) => (
            <line key={i} className={styles.ray} {...r} />
          ))}
        </g>
        <circle className={styles.sunCore} cx={SUN.x} cy={SUN.y} r="52" />
      </g>

      <Cloud x={980} y={70} scale={0.9} variant={styles.driftA} />
      <Cloud x={340} y={130} scale={1.1} variant={styles.driftB} />
      <Cloud x={720} y={230} scale={0.7} variant={styles.driftC} />
      <Cloud x={90} y={40} scale={0.6} variant={styles.driftC} />

      <g>
        <Bird x={860} y={150} scale={0.9} variant={styles.flyA} />
        <Bird x={910} y={176} scale={0.6} variant={styles.flyB} />
        <Bird x={820} y={190} scale={0.5} variant={styles.flyC} />
      </g>

      <g className={styles.leaves}>
        <Leaf x={120} y={-20} scale={0.9} />
        <Leaf x={420} y={-30} scale={0.7} />
        <Leaf x={700} y={-10} scale={1} />
        <Leaf x={1000} y={-40} scale={0.8} />
        <Leaf x={1300} y={-20} scale={0.7} />
        <Leaf x={260} y={-60} scale={0.6} />
      </g>
    </svg>
  );
}

/** Mountains, lake and shore with broadleaf trees, a stag, rabbit, heron, leaping fish, butterflies and a peacock. */
export function LandscapeScene() {
  return (
    <svg
      className={styles.landscape}
      viewBox="0 0 1440 360"
      preserveAspectRatio="xMidYMax slice"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id="nb-lake" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" className={styles.stopWater} />
          <stop offset="1" className={styles.stopDeep} />
        </linearGradient>
      </defs>

      {/* distant mountains */}
      <path
        className={styles.mountainFar}
        d="M0 230 L110 150 L200 205 L340 80 L470 200 L590 140 L720 220 L870 110 L1010 205 L1130 150 L1270 215 L1360 160 L1440 215 V360 H0 Z"
      />
      <path
        className={styles.snow}
        d="M340 80 L312 122 L330 114 L342 130 L356 112 L372 122 Z M870 110 L846 146 L862 140 L874 152 L888 138 L902 146 Z"
      />
      <path
        className={styles.mountainNear}
        d="M0 250 L90 190 L190 240 L310 160 L430 245 L560 200 L690 255 L1000 245 L1130 185 L1260 250 L1360 205 L1440 245 V360 H0 Z"
      />

      <g className={styles.mist}>
        <ellipse className={styles.mistBody} cx="260" cy="238" rx="260" ry="16" />
        <ellipse className={styles.mistBody} cx="1120" cy="232" rx="300" ry="14" />
      </g>

      <path
        className={styles.hill}
        d="M0 252 C160 214 330 222 500 246 C680 270 820 226 1010 218 C1200 210 1330 240 1440 226 V360 H0 Z"
      />

      {/* lake */}
      <rect className={styles.lake} x="0" y="262" width="1440" height="98" fill="url(#nb-lake)" />
      <g className={styles.shimmer}>
        <path className={styles.shimmerLine} d="M520 278 H600 M640 286 H700 M780 280 H860 M960 290 H1040 M1060 282 H1110" />
      </g>
      <g className={styles.waveBack}>
        <path className={styles.waveFill} d={WAVE_BACK} />
      </g>

      {/* water life */}
      <g transform="translate(870 304)">
        <ellipse className={styles.ripple} cx="0" cy="0" rx="26" ry="4" />
        <ellipse className={`${styles.ripple} ${styles.rippleB}`} cx="0" cy="0" rx="26" ry="4" />
      </g>
      <Heron x={870} y={304} scale={0.85} />
      <Fish x={560} y={306} />

      <g className={styles.waveFront}>
        <path className={styles.waveFillFront} d={WAVE_FRONT} />
      </g>

      {/* shores */}
      <path className={styles.bank} d="M0 252 C110 252 210 268 280 292 C320 306 322 328 270 360 H0 Z" />
      <path className={styles.bankEdge} d="M0 252 C110 252 210 268 280 292 C320 306 322 328 270 360" />
      <path className={styles.bank} d="M1440 252 C1330 252 1236 268 1170 292 C1130 306 1128 328 1180 360 H1440 Z" />
      <path className={styles.bankEdge} d="M1440 252 C1330 252 1236 268 1170 292 C1130 306 1128 328 1180 360" />

      {/* broadleaf trees */}
      <Tree x={40} y={300} scale={1.25} />
      <Tree x={128} y={294} scale={0.85} variant={styles.swayB} />
      <Tree x={1410} y={300} scale={1.2} variant={styles.swayB} />
      <Tree x={1345} y={294} scale={0.8} />

      {/* land animals */}
      <Deer x={255} y={306} scale={0.75} />
      <Rabbit x={205} y={328} scale={0.8} />
      <Peacock x={1215} y={308} scale={0.7} />

      {/* butterflies */}
      <Butterfly x={470} y={226} />
      <Butterfly x={1000} y={236} variant={styles.flutterB} />
      <Butterfly x={330} y={250} variant={styles.flutterC} />

      {/* foreground grass */}
      <g className={styles.grass}>
        {GRASS_LEFT.map((b, i) => (
          <g key={`l${i}`} className={styles.blade}>
            <path className={[styles.grassA, styles.grassB, styles.grassC][b.tone]} d={b.d} />
          </g>
        ))}
        {GRASS_RIGHT.map((b, i) => (
          <g key={`r${i}`} className={styles.blade}>
            <path className={[styles.grassA, styles.grassB, styles.grassC][b.tone]} d={b.d} />
          </g>
        ))}
      </g>
    </svg>
  );
}

/* ===== Cards, grid & video modal ===== */

/* ---------- Card ---------- */

function PostCard({
  post,
  pagePath,
  onPlay,
}: {
  post: PublicPost;
  pagePath: string;
  onPlay: (post: PublicPost) => void;
}) {
  const isVideo = post.platform === "youtube";
  const FallbackIcon = isVideo ? Video : Camera;

  const play = () => {
    trackSocialEvent(post.id, "play", pagePath);
    onPlay(post);
  };

  return (
    <article className={styles.card}>
      <div className={styles.thumbWrap}>
        {post.thumbnailUrl ? (
          <img
            src={post.thumbnailUrl}
            alt=""
            width={640}
            height={360}
            loading="lazy"
            decoding="async"
            className={styles.thumb}
          />
        ) : (
          <span className={styles.thumbFallback} aria-hidden="true">
            <FallbackIcon size={40} />
          </span>
        )}

        <span className={styles.badge}>
          {isVideo ? (
            <>
              <Video size={13} /> YouTube
            </>
          ) : (
            <>
              <Camera size={13} /> {post.postType === "reel" ? "Reel" : "Post"}
            </>
          )}
        </span>

        {isVideo && (
          <button type="button" className={styles.playBtn} aria-label={`Play ${post.title}`} onClick={play}>
            <span className={styles.playRing}>
              <Play size={26} />
            </span>
          </button>
        )}
      </div>

      <div className={styles.body}>
        <h3 className={styles.title}>{post.title}</h3>
        {post.description && <p className={styles.cardDesc}>{post.description}</p>}

        {isVideo ? (
          <button type="button" className="btnSecondary" onClick={play}>
            <Play size={15} /> Watch video
          </button>
        ) : (
          <a
            href={post.postUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btnSecondary"
            onClick={() => trackSocialEvent(post.id, "outbound", pagePath)}
          >
            View on Instagram <ExternalLink size={14} />
          </a>
        )}
      </div>
    </article>
  );
}

/* ---------- Grid (with optional loading skeletons) ---------- */

export function PostGrid({
  posts,
  pagePath,
  onPlay,
}: {
  posts: PublicPost[];
  pagePath: string;
  onPlay: (post: PublicPost) => void;
}) {
  return (
    <div className={styles.grid}>
      {posts.map((post) => (
        <PostCard key={post.id} post={post} pagePath={pagePath} onPlay={onPlay} />
      ))}
    </div>
  );
}

export function PostGridSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className={styles.grid} aria-hidden="true">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className={styles.skeleton} />
      ))}
    </div>
  );
}

/* ---------- Video modal ---------- */

export function VideoModal({ post, onClose }: { post: PublicPost | null; onClose: () => void }) {
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!post) return;

    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    const previousOverflow = document.body.style.overflow;

    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", onKey);
    closeRef.current?.focus();

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKey);
    };
  }, [post, onClose]);

  if (!post?.embedUrl) return null;

  return (
    <div className={styles.modalBackdrop} role="dialog" aria-modal="true" aria-label={post.title} onClick={onClose}>
      <div className={styles.modalBox} onClick={(e) => e.stopPropagation()}>
        <div className={styles.modalHeader}>
          <strong className={styles.modalTitle}>{post.title}</strong>
          <button ref={closeRef} type="button" onClick={onClose} aria-label="Close video" className={styles.closeBtn}>
            <X size={18} />
          </button>
        </div>
        <div className={styles.iframeWrap}>
          <iframe
            src={withAutoplay(post.embedUrl)}
            title={post.title}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            className={styles.iframe}
          />
        </div>
      </div>
    </div>
  );
}

/* ===== Home section ===== */

type Filter = "all" | "youtube" | "instagram";

export default function SocialMediaSection({
  initialData,
}: {
  initialData?: {
    youtubePosts: PublicPost[];
    instagramPosts: PublicPost[];
    settings: PublicSettings;
  };
}) {
  const [youtubePosts, setYoutubePosts] = useState<PublicPost[]>(initialData?.youtubePosts ?? []);
  const [instagramPosts, setInstagramPosts] = useState<PublicPost[]>(initialData?.instagramPosts ?? []);
  const [settings, setSettings] = useState<PublicSettings | null>(initialData?.settings ?? null);
  const [activeVideo, setActiveVideo] = useState<PublicPost | null>(null);
  const [filter, setFilter] = useState<Filter>("all");

  useEffect(() => {
    if (initialData) return;
    const controller = new AbortController();
    fetch("/api/social-media", { signal: controller.signal, cache: "no-store" })
      .then((response) => {
        if (!response.ok) throw new Error(`Social media request failed: ${response.status}`);
        return response.json();
      })
      .then((data) => {
        setYoutubePosts(data.youtubePosts ?? []);
        setInstagramPosts(data.instagramPosts ?? []);
        setSettings(data.settings ?? null);
      })
      .catch((error: unknown) => {
        if (error instanceof Error && error.name !== "AbortError") {
          console.error("Social media request failed", error);
        }
      });
    return () => controller.abort();
  }, [initialData]);

  const closeVideo = useCallback(() => setActiveVideo(null), []);

  const hasYoutube = youtubePosts.length > 0;
  const hasInstagram = instagramPosts.length > 0;

  if (!settings?.isSectionEnabled || (!hasYoutube && !hasInstagram)) return null;

  const showYoutube = hasYoutube && filter !== "instagram";
  const showInstagram = hasInstagram && filter !== "youtube";
  const tabs: { id: Filter; label: string }[] = [
    { id: "all", label: "All" },
    { id: "youtube", label: "YouTube" },
    { id: "instagram", label: "Instagram" },
  ];

  return (
    <section className={styles.section} aria-labelledby="social-media-heading">
      <SkyScene />

      <div className={`container ${styles.content}`}>
        <div className={styles.header}>
          <span className={styles.ornament} aria-hidden="true">
            <Sprout size={24} />
          </span>
          <h2 id="social-media-heading" className={styles.heading}>
            {settings.sectionHeading}
          </h2>
          <p className={styles.desc}>{settings.sectionDescription}</p>
        </div>

        {hasYoutube && hasInstagram && (
          <div className={styles.tabs} role="group" aria-label="Filter by platform">
            {tabs.map((t) => (
              <button
                key={t.id}
                type="button"
                aria-pressed={filter === t.id}
                className={`${styles.tab} ${filter === t.id ? styles.tabActive : ""}`}
                onClick={() => setFilter(t.id)}
              >
                {t.id === "youtube" && <Video size={15} />}
                {t.id === "instagram" && <Camera size={15} />}
                {t.label}
              </button>
            ))}
          </div>
        )}

        {showYoutube && (
          <div className={styles.group}>
            <div className={styles.groupHead}>
              <h3 className={styles.groupTitle}>
                <Video size={20} /> YouTube videos
              </h3>
              <Link href="/youtube" className="btnSecondary">
                View all <ArrowRight size={15} />
              </Link>
            </div>
            <PostGrid posts={youtubePosts} pagePath="/" onPlay={setActiveVideo} />
          </div>
        )}

        {showInstagram && (
          <div className={styles.group}>
            <div className={styles.groupHead}>
              <h3 className={styles.groupTitle}>
                <Camera size={20} /> Instagram posts
              </h3>
              <Link href="/instagram" className="btnSecondary">
                View all <ArrowRight size={15} />
              </Link>
            </div>
            <PostGrid posts={instagramPosts} pagePath="/" onPlay={setActiveVideo} />
          </div>
        )}

        {(settings.youtubeChannelUrl || settings.instagramProfileUrl) && (
          <div className={styles.ctaRow}>
            {settings.youtubeChannelUrl && (
              <a href={settings.youtubeChannelUrl} target="_blank" rel="noopener noreferrer" className="btnPrimary">
                <Video size={16} /> Subscribe on YouTube
              </a>
            )}
            {settings.instagramProfileUrl && (
              <a href={settings.instagramProfileUrl} target="_blank" rel="noopener noreferrer" className="btnSecondary">
                <Camera size={16} /> Follow on Instagram
              </a>
            )}
          </div>
        )}
      </div>

      <LandscapeScene />
      <VideoModal post={activeVideo} onClose={closeVideo} />
    </section>
  );
}