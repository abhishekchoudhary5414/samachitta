"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type DragEvent, type FormEvent } from "react";
import {
  AlertCircle, Camera, Check, ChevronDown, ChevronLeft, ChevronRight, ChevronUp, ExternalLink, Eye, EyeOff,
  GripVertical, Home, Layers, LayoutGrid, MousePointerClick, Pencil, Plus, Search, Settings, Sprout, Star,
  Trash2, Video, X, type LucideIcon,
} from "lucide-react";
import ConfirmModal from "@/components/ConfirmModal/ConfirmModal";
import { parseInstagramUrl, parseYouTubeUrl } from "@/lib/social/parser";
import styles from "./AdminSocialMedia.module.css";

/* Nature backdrop ---------------------------------------------------------- */
const cx = (...names: Array<string | undefined | false>) => names.filter(Boolean).join(" ");
const delay = (i: number) => styles[`d${i % 6}`];

/* Static scene data (deterministic, so server and client markup always match) */
const RAYS = Array.from({ length: 12 }, (_, i) => i * 30);
const BIRDS: Array<[number, number]> = [[0, 0], [-24, 11], [-26, -12]];
const TUFTS: Array<[number, number]> = [
  [20, 300], [70, 302], [150, 312], [230, 326], [290, 342], [340, 360],
  [1420, 300], [1370, 302], [1290, 312], [1210, 326], [1150, 342], [1100, 360],
];
const FIREFLIES: Array<[number, number]> = [
  [300, 300], [430, 262], [560, 330], [640, 244], [790, 330], [880, 280], [1010, 312], [1150, 252],
];
const SHIMMERS: Array<[number, number]> = [
  [420, 340], [560, 358], [640, 376], [880, 350], [1000, 372], [500, 406], [900, 412],
];
const LOTUSES: Array<[number, number, number]> = [
  [470, 372, 1], [560, 414, 0.85], [380, 408, 0.8], [890, 384, 0.95], [985, 420, 1.1], [1080, 398, 0.75],
];
const PETAL_ANGLES = [-56, 56, -28, 28, 0];
const SPOTS: Array<[number, number]> = [[-22, -8], [-6, -14], [8, -6], [22, -14], [-32, 2], [2, 2], [28, 0]];

/* Small building blocks ---------------------------------------------------- */
function Cloud({ x, y, scale, speed }: { x: number; y: number; scale: number; speed?: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <g className={cx(styles.drift, speed)}>
        <ellipse cx="0" cy="13" rx="72" ry="7" className={styles.cloudShade} />
        <path
          className={styles.cloud}
          d="M-70 12 C-76 -6 -52 -14 -40 -6 C-36 -26 -6 -34 8 -18 C20 -32 52 -26 54 -6 C72 -10 84 6 70 12Z"
        />
      </g>
    </g>
  );
}

function Flock({ y, scale, d }: { y: number; scale: number; d: number }) {
  return (
    <g transform={`translate(0 ${y})`}>
      <g className={cx(styles.fly, delay(d))}>
        {BIRDS.map(([bx, by], i) => (
          <g key={i} transform={`translate(${bx} ${by}) scale(${scale})`}>
            <path className={cx(styles.bird, styles.flap)} d="M-13 0 Q-6 -10 0 0 Q6 -10 13 0" />
          </g>
        ))}
      </g>
    </g>
  );
}

function Pine({ x, y, scale }: { x: number; y: number; scale: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <path className={styles.trunk} d="M-4 0 L4 0 L4 14 L-4 14Z" />
      <g className={styles.swayPine}>
        <path
          className={styles.pine}
          d="M0 -112 L22 -72 L10 -72 L30 -36 L14 -36 L38 0 L-38 0 L-14 -36 L-30 -36 L-10 -72 L-22 -72Z"
        />
      </g>
    </g>
  );
}

function Tree({ x, y, scale }: { x: number; y: number; scale: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <path className={styles.trunk} d="M-11 0 C-8 -30 -12 -60 -6 -92 L6 -92 C12 -60 8 -30 11 0Z" />
      <path className={styles.branch} d="M0 -62 C14 -78 26 -86 40 -98" />
      <path className={styles.branch} d="M0 -54 C-12 -70 -24 -78 -38 -88" />
      <g className={styles.swayTree}>
        <circle cx="0" cy="-132" r="58" className={styles.leafDark} />
        <circle cx="-44" cy="-104" r="40" className={styles.leafDark} />
        <circle cx="44" cy="-106" r="42" className={styles.leafDark} />
        <circle cx="-6" cy="-140" r="46" className={styles.leafMid} />
        <circle cx="-40" cy="-108" r="32" className={styles.leafMid} />
        <circle cx="40" cy="-110" r="34" className={styles.leafMid} />
        <circle cx="16" cy="-152" r="24" className={styles.leafHi} />
      </g>
    </g>
  );
}

function Butterfly({ x, y, d }: { x: number; y: number; d: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <g className={cx(styles.float, delay(d))}>
        <g className={styles.flutter}>
          <ellipse cx="-7" cy="-4" rx="8" ry="6" className={styles.wingA} />
          <ellipse cx="7" cy="-4" rx="8" ry="6" className={styles.wingA} />
          <ellipse cx="-5" cy="5" rx="5.5" ry="4" className={styles.wingB} />
          <ellipse cx="5" cy="5" rx="5.5" ry="4" className={styles.wingB} />
          <path d="M0 -7 L0 8" className={styles.bodyLine} />
        </g>
      </g>
    </g>
  );
}

function Lotus({ x, y, scale }: { x: number; y: number; scale: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <ellipse cx="0" cy="3" rx="32" ry="7" className={styles.pad} />
      <g className={styles.bob}>
        {PETAL_ANGLES.map((angle) => (
          <ellipse key={angle} cx="0" cy="-13" rx="7" ry="15" transform={`rotate(${angle})`} className={styles.petal} />
        ))}
        <circle cx="0" cy="-6" r="4" className={styles.pistil} />
      </g>
    </g>
  );
}

function Grass({ x, y, d }: { x: number; y: number; d: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path
        className={cx(styles.grass, delay(d))}
        d="M0 0 C-2 -12 -6 -18 -9 -26 M0 0 C0 -14 1 -22 3 -32 M0 0 C3 -12 7 -18 11 -24"
      />
    </g>
  );
}

function Meditator() {
  return (
    <g transform="translate(715 366)">
      <circle cx="0" cy="-52" r="76" className={cx(styles.aura, styles.halo)} />
      <circle cx="0" cy="-52" r="92" className={styles.auraRing} />
      <g className={styles.breathe}>
        <path className={styles.robeLeg} d="M-50 -2 C-54 -16 -22 -26 0 -20 C22 -26 54 -16 50 -2 C36 9 -36 9 -50 -2Z" />
        <path className={styles.fold} d="M-24 -8 C-8 -2 8 -2 24 -8" />
        <path className={styles.robe} d="M-17 -18 C-21 -48 -15 -68 -6 -72 L6 -72 C15 -68 21 -48 17 -18Z" />
        <path className={styles.arm} d="M-15 -64 C-33 -50 -38 -32 -33 -20" />
        <path className={styles.arm} d="M15 -64 C33 -50 38 -32 33 -20" />
        <circle cx="-33" cy="-19" r="4.6" className={styles.skin} />
        <circle cx="33" cy="-19" r="4.6" className={styles.skin} />
        <path className={styles.skin} d="M-4 -72 L4 -72 L3 -79 L-3 -79Z" />
        <circle cx="0" cy="-88" r="11" className={styles.skin} />
        <path className={styles.ink} d="M-11 -89 C-12 -103 12 -103 11 -89 C7 -96 -7 -96 -11 -89Z" />
        <circle cx="0" cy="-103" r="5.5" className={styles.ink} />
        <path className={styles.face} d="M-6 -87 q2 2 4 0 M2 -87 q2 2 4 0 M-2 -80 q2 1.4 4 0" />
      </g>
    </g>
  );
}

function Deer() {
  return (
    <g transform="translate(290 278)">
      {[-22, 24].map((lx) => (
        <g key={lx}>
          <path className={styles.deerFar} d={`M${lx - 4} 10 L${lx + 4} 10 L${lx + 2} 58 L${lx - 2} 58Z`} />
          <path className={styles.ink} d={`M${lx - 2} 58 L${lx + 2} 58 L${lx + 3} 62 L${lx - 3} 62Z`} />
        </g>
      ))}
      <path
        className={styles.deerBody}
        d="M-46 -4 C-46 -22 -20 -26 4 -24 C28 -24 44 -18 46 -4 C46 12 30 22 4 22 C-22 22 -46 14 -46 -4Z"
      />
      <path className={styles.skin} d="M-30 14 C-10 25 20 25 36 14 C22 21 -12 23 -30 14Z" />
      <path className={styles.skin} d="M-46 -8 L-57 -17 L-50 2Z" />
      {SPOTS.map(([sx, sy]) => (
        <circle key={`${sx}${sy}`} cx={sx} cy={sy} r="2" className={styles.deerSpot} />
      ))}
      {[-34, 36].map((lx) => (
        <g key={lx}>
          <path className={styles.deerBody} d={`M${lx - 4} 10 L${lx + 4} 10 L${lx + 2} 58 L${lx - 2} 58Z`} />
          <path className={styles.ink} d={`M${lx - 2} 58 L${lx + 2} 58 L${lx + 3} 62 L${lx - 3} 62Z`} />
        </g>
      ))}
      <g className={styles.headBob}>
        <path className={styles.deerBody} d="M24 -18 C46 -20 62 -2 74 24 L60 32 C50 14 38 6 20 8Z" />
        <path className={styles.deerBody} d="M64 24 L56 10 L72 20Z" />
        <ellipse cx="82" cy="38" rx="17" ry="8" transform="rotate(32 82 38)" className={styles.deerBody} />
        <circle cx="95" cy="46" r="4" className={styles.ink} />
        <circle cx="82" cy="34" r="1.7" className={styles.ink} />
      </g>
    </g>
  );
}

function Hare() {
  return (
    <g transform="translate(1150 342) scale(-1 1)">
      <circle cx="-18" cy="-10" r="5" className={styles.foam} />
      <ellipse cx="0" cy="-11" rx="19" ry="12" className={styles.hare} />
      <ellipse cx="-8" cy="-9" rx="11" ry="10" className={styles.hareShade} />
      <ellipse cx="6" cy="-4" rx="10" ry="5" className={styles.foam} />
      <ellipse cx="14" cy="-1" rx="6" ry="2.5" className={styles.rockShade} />
      <circle cx="18" cy="-22" r="9" className={styles.hare} />
      <g className={styles.earTwitch}>
        <ellipse cx="14" cy="-40" rx="3.2" ry="11" transform="rotate(-8 14 -40)" className={styles.hare} />
        <ellipse cx="14" cy="-40" rx="1.5" ry="8" transform="rotate(-8 14 -40)" className={styles.skin} />
      </g>
      <ellipse cx="21" cy="-39" rx="3.2" ry="11" transform="rotate(10 21 -39)" className={styles.hare} />
      <circle cx="22" cy="-24" r="1.4" className={styles.ink} />
      <circle cx="27" cy="-21" r="1.6" className={styles.skin} />
    </g>
  );
}

/* Scene --------------------------------------------------------------------- */
function NatureBackdrop() {
  const rootRef = useRef<HTMLDivElement>(null);

  // Gentle pointer parallax; skipped on touch devices and for reduced motion.
  useEffect(() => {
    const root = rootRef.current;
    const canHover = window.matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)");
    if (!root || !canHover.matches) return;
    let frame = 0;
    const onMove = (event: PointerEvent) => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        root.style.setProperty("--mx", String((event.clientX / window.innerWidth - 0.5) * 2));
        root.style.setProperty("--my", String((event.clientY / window.innerHeight - 0.5) * 2));
      });
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onMove);
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <div ref={rootRef} className={styles.root} aria-hidden="true">
      {/* Top: sun, mountains, clouds, birds, pines */}
      <div className={styles.sky}>
        <svg className={styles.svg} viewBox="0 0 1440 520" preserveAspectRatio="xMidYMin slice" focusable="false">
          <defs>
            <radialGradient id="nb-glow">
              <stop offset="0" className={styles.glowIn} />
              <stop offset="1" className={styles.glowOut} />
            </radialGradient>
          </defs>

          <g className={styles.p1}>
            <g transform="translate(940 150)">
              <circle r="170" fill="url(#nb-glow)" className={styles.pulse} />
              <g className={styles.spin}>
                {RAYS.map((angle, i) => (
                  <line key={angle} x1="0" y1="-76" x2="0" y2={i % 2 ? -94 : -106} transform={`rotate(${angle})`} className={styles.ray} />
                ))}
              </g>
              <circle r="64" className={styles.sunHalo} />
              <circle r="52" className={styles.sun} />
            </g>
            <Cloud x={260} y={120} scale={1.2} />
            <Cloud x={620} y={70} scale={0.85} speed={styles.slow} />
            <Cloud x={1250} y={96} scale={1} speed={styles.fast} />
            <path
              className={styles.mtnFar}
              d="M0 400 L120 300 L190 340 L320 200 L420 300 L470 270 L620 410 L700 400 L840 310 L900 340 L1040 240 L1200 380 L1300 330 L1440 400 L1440 520 L0 520Z"
            />
            <path className={styles.snow} d="M320 200 L290 232 L308 224 L320 238 L336 222 L352 232Z" />
            <path className={styles.snow} d="M1040 240 L998 270 L1018 262 L1040 280 L1056 260 L1074 270Z" />
          </g>

          <g className={styles.p2}>
            <path
              className={styles.mtnMid}
              d="M0 440 C120 380 240 360 360 400 C480 440 600 380 740 372 C900 366 1000 420 1140 400 C1260 384 1360 400 1440 410 L1440 520 L0 520Z"
            />
            <Flock y={120} scale={1} d={0} />
            <Flock y={190} scale={0.7} d={3} />
            <Flock y={70} scale={0.55} d={5} />
          </g>

          <g className={styles.p3}>
            <path
              className={styles.hillNear}
              d="M0 480 C200 440 400 470 620 460 C860 450 1040 430 1240 450 C1340 460 1400 470 1440 466 L1440 520 L0 520Z"
            />
            <Pine x={60} y={478} scale={1.1} />
            <Pine x={112} y={472} scale={0.9} />
            <Pine x={160} y={468} scale={0.7} />
            <Pine x={470} y={468} scale={0.6} />
            <Pine x={520} y={466} scale={0.5} />
            <Pine x={860} y={458} scale={0.55} />
            <Pine x={905} y={454} scale={0.7} />
            <Pine x={960} y={450} scale={0.5} />
            <Pine x={1340} y={468} scale={0.9} />
            <Pine x={1392} y={472} scale={1.2} />
            <Pine x={1432} y={474} scale={0.8} />
            <Butterfly x={300} y={410} d={0} />
            <Butterfly x={1100} y={400} d={3} />
          </g>
        </svg>
      </div>

      {/* Bottom: hills, lake, lotus, meditating figure, deer, hare, trees */}
      <div className={styles.meadow}>
        <svg className={styles.svg} viewBox="0 0 1440 440" preserveAspectRatio="xMidYMax slice" focusable="false">
          <defs>
            <linearGradient id="nb-water" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" className={styles.waterTop} />
              <stop offset="1" className={styles.waterBottom} />
            </linearGradient>
          </defs>

          <g className={styles.p1}>
            <path
              className={styles.hillFar}
              d="M0 230 C180 170 340 200 520 215 C700 230 820 160 1020 180 C1200 198 1320 170 1440 190 L1440 440 L0 440Z"
            />
            <path
              className={styles.hillMid}
              d="M0 300 C160 250 300 280 460 290 C620 300 760 250 920 268 C1100 288 1260 250 1440 280 L1440 330 L0 330Z"
            />
          </g>

          <g className={styles.p2}>
            <path fill="url(#nb-water)" d="M0 318 L1440 318 L1440 440 L0 440Z" />
            {SHIMMERS.map(([sx, sy], i) => (
              <path key={`${sx}${sy}`} d={`M${sx} ${sy} h64`} className={cx(styles.shimmer, delay(i))} />
            ))}
            {[130, 180, 230].map((rx, i) => (
              <ellipse key={rx} cx="720" cy="402" rx={rx} ry={rx / 9} className={cx(styles.ripple, delay(i * 2))} />
            ))}
            {LOTUSES.map(([lx, ly, ls]) => (
              <Lotus key={`${lx}${ly}`} x={lx} y={ly} scale={ls} />
            ))}
            <path
              className={styles.rock}
              d="M610 392 C620 372 650 360 690 362 C730 358 790 362 820 376 C836 384 840 392 830 400 C780 410 660 410 620 402Z"
            />
            <path
              className={styles.rockShade}
              d="M740 362 C790 360 820 372 828 386 C830 394 826 400 820 402 C790 408 760 404 740 392Z"
            />
            <path
              className={styles.moss}
              d="M634 380 C650 366 690 364 720 366 C760 364 800 368 816 378 C780 376 750 380 720 378 C690 380 660 378 634 380Z"
            />
            <Meditator />
          </g>

          <g className={styles.p3}>
            <path className={styles.bank} d="M0 292 C90 290 200 308 300 340 C360 360 420 392 470 440 L0 440Z" />
            <path className={styles.bank} d="M1440 292 C1350 290 1240 308 1140 340 C1080 360 1020 392 970 440 L1440 440Z" />
            <path className={styles.bankFront} d="M0 350 C80 350 170 368 240 400 C270 414 300 428 320 440 L0 440Z" />
            <path className={styles.bankFront} d="M1440 350 C1360 350 1270 368 1200 400 C1170 414 1140 428 1120 440 L1440 440Z" />
            <Tree x={100} y={312} scale={1} />
            <Tree x={200} y={330} scale={0.6} />
            <Tree x={1340} y={312} scale={0.95} />
            <Tree x={1245} y={330} scale={0.6} />
            <Deer />
            <Hare />
            {TUFTS.map(([tx, ty], i) => (
              <Grass key={`${tx}${ty}`} x={tx} y={ty} d={i} />
            ))}
            <Butterfly x={520} y={300} d={1} />
            <Butterfly x={940} y={290} d={4} />
            {FIREFLIES.map(([fx, fy], i) => (
              <circle key={`${fx}${fy}`} cx={fx} cy={fy} r="2.6" className={cx(styles.firefly, delay(i))} />
            ))}
          </g>
        </svg>
      </div>
    </div>
  );
}


/* Types & constants ---------------------------------------------------------- */
type Platform = "youtube" | "instagram";
type PostStatus = "PUBLISHED" | "DRAFT";
type ThumbSource = "automatic" | "manual" | "generated";
type Tab = "overview" | Platform | "settings";

interface SocialPost {
  id: string;
  platform: Platform;
  title: string;
  description: string | null;
  postUrl: string;
  postType: string;
  thumbnailUrl: string | null;
  isFeatured: boolean;
  showOnHomepage: boolean;
  status: string;
  displayOrder: number;
  clickCount: number;
  createdAt: string;
}

interface SocialSettings {
  youtubeChannelUrl: string | null;
  instagramProfileUrl: string | null;
  sectionHeading: string;
  sectionDescription: string;
  maxPosts: number;
  defaultFilter: string;
  isSectionEnabled: boolean;
  isYoutubeEnabled: boolean;
  isInstagramEnabled: boolean;
  isAutoplayEnabled: boolean;
}

interface Draft {
  title: string;
  postUrl: string;
  description: string;
  thumbnailUrl: string;
  thumbnailSource: ThumbSource | null;
  status: PostStatus;
  isFeatured: boolean;
  showOnHomepage: boolean;
}

interface DialogState {
  platform: Platform;
  post: SocialPost | null;
}

const API = "/api/admin/social-media";
const METADATA_API = "/api/admin/social-media/metadata";
const HOME_LIMIT = 4; // per homepage section (YouTube and Instagram each show their own)

const PLATFORMS: Record<Platform, { label: string; icon: LucideIcon; urlLabel: string; placeholder: string }> = {
  youtube: { label: "YouTube", icon: Video, urlLabel: "YouTube video URL", placeholder: "https://www.youtube.com/watch?v=..." },
  instagram: { label: "Instagram", icon: Camera, urlLabel: "Instagram post or reel URL", placeholder: "https://www.instagram.com/reel/..." },
};

const PLATFORM_IDS = Object.keys(PLATFORMS) as Platform[];

const TABS: Array<{ id: Tab; label: string; icon: LucideIcon }> = [
  { id: "overview", label: "Overview", icon: LayoutGrid },
  { id: "youtube", label: "YouTube", icon: Video },
  { id: "instagram", label: "Instagram", icon: Camera },
  { id: "settings", label: "Settings", icon: Settings },
];

const THUMB_HINT: Record<ThumbSource, string> = {
  automatic: "Thumbnail detected automatically",
  generated: "Using a branded fallback thumbnail",
  manual: "Using your custom thumbnail",
};

const DEFAULT_SETTINGS: SocialSettings = {
  youtubeChannelUrl: "",
  instagramProfileUrl: "",
  sectionHeading: "Stay Connected. Stay Inspired.",
  sectionDescription: "Explore our latest videos, helpful insights and inspiring moments. Connect with us beyond our website.",
  maxPosts: HOME_LIMIT,
  defaultFilter: "all",
  isSectionEnabled: true,
  isYoutubeEnabled: true,
  isInstagramEnabled: true,
  isAutoplayEnabled: false,
};

/* Helpers -------------------------------------------------------------------- */
async function request<T = unknown>(method: string, body?: unknown, url = API): Promise<T> {
  const response = await fetch(url, {
    method,
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error((data as { error?: string }).error || "Something went wrong. Please try again.");
  return data as T;
}

const byOrder = (a: SocialPost, b: SocialPost) => a.displayOrder - b.displayOrder || b.createdAt.localeCompare(a.createdAt);

function moveWithin(list: SocialPost[], fromId: string, toId: string) {
  const from = list.findIndex((p) => p.id === fromId);
  const to = list.findIndex((p) => p.id === toId);
  if (from < 0 || to < 0 || from === to) return list;
  const next = [...list];
  next.splice(to, 0, next.splice(from, 1)[0]);
  return next;
}

function toDraft(post: SocialPost | null, homeFull: boolean): Draft {
  return {
    title: post?.title ?? "",
    postUrl: post?.postUrl ?? "",
    description: post?.description ?? "",
    thumbnailUrl: post?.thumbnailUrl ?? "",
    thumbnailSource: null,
    status: post?.status === "DRAFT" ? "DRAFT" : "PUBLISHED",
    isFeatured: post?.isFeatured ?? false,
    showOnHomepage: post ? post.showOnHomepage : !homeFull,
  };
}

/** Native drag & drop: returns drag state plus props to spread on each draggable item. */
function useDragReorder(onMove: (fromId: string, toId: string) => void) {
  const [dragId, setDragId] = useState<string | null>(null);
  const [overId, setOverId] = useState<string | null>(null);
  const reset = () => { setDragId(null); setOverId(null); };

  const bind = (id: string) => ({
    draggable: true,
    onDragStart: (event: DragEvent<HTMLElement>) => {
      event.dataTransfer.effectAllowed = "move";
      event.dataTransfer.setData("text/plain", id);
      setDragId(id);
    },
    onDragOver: (event: DragEvent<HTMLElement>) => {
      event.preventDefault();
      if (overId !== id) setOverId(id);
    },
    onDrop: (event: DragEvent<HTMLElement>) => {
      event.preventDefault();
      if (dragId && dragId !== id) onMove(dragId, id);
      reset();
    },
    onDragEnd: reset,
  });

  return { dragId, overId, bind };
}

function Thumb({ post, className }: { post: Pick<SocialPost, "thumbnailUrl" | "title" | "platform">; className: string }) {
  const Icon = PLATFORMS[post.platform].icon;
  return post.thumbnailUrl ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={post.thumbnailUrl} alt="" loading="lazy" className={className} />
  ) : (
    <span className={cx(className, styles.thumbEmpty)}><Icon size={20} /></span>
  );
}

/* Add / edit dialog ------------------------------------------------------------ */
function PostDialog({
  platform, post, homeFull, onSave, onClose,
}: {
  platform: Platform;
  post: SocialPost | null;
  homeFull: boolean;
  onSave: (draft: Draft) => Promise<void>;
  onClose: () => void;
}) {
  const [initial] = useState(() => toDraft(post, homeFull));
  const [draft, setDraft] = useState(initial);
  const [fetching, setFetching] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const titleRef = useRef(draft.title);
  titleRef.current = draft.title;

  const meta = PLATFORMS[platform];
  const PlatformIcon = meta.icon;
  const homeBlocked = homeFull && !draft.showOnHomepage;

  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => setDraft((d) => ({ ...d, [key]: value }));

  const changeUrl = (value: string) => {
    setDraft((d) => ({ ...d, postUrl: value }));
    if (platform === "youtube") {
      const thumbnailUrl = parseYouTubeUrl(value)?.thumbnailUrl;
      if (thumbnailUrl) setDraft((d) => ({ ...d, thumbnailUrl, thumbnailSource: "automatic" }));
    } else {
      setDraft((d) => ({ ...d, thumbnailUrl: "", thumbnailSource: null }));
    }
  };

  // Instagram: fetch a preview once the URL looks valid.
  useEffect(() => {
    if (platform !== "instagram" || draft.postUrl === initial.postUrl || !parseInstagramUrl(draft.postUrl)) return;
    const timer = window.setTimeout(async () => {
      setFetching(true);
      try {
        const data = await request<{ thumbnailUrl?: string; title?: string; source?: "automatic" | "generated" }>(
          "POST", { postUrl: draft.postUrl, title: titleRef.current }, METADATA_API,
        );
        setDraft((d) => ({
          ...d,
          thumbnailUrl: data.thumbnailUrl ?? d.thumbnailUrl,
          title: d.title || data.title || "",
          thumbnailSource: data.source || "automatic",
        }));
      } catch {
        // The manual thumbnail field stays available.
      } finally {
        setFetching(false);
      }
    }, 700);
    return () => window.clearTimeout(timer);
  }, [platform, draft.postUrl, initial.postUrl]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await onSave(draft);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save post.");
      setSaving(false);
    }
  };

  const hint = fetching
    ? "Fetching preview…"
    : draft.thumbnailSource
      ? THUMB_HINT[draft.thumbnailSource]
      : `Paste a ${platform === "youtube" ? "video" : "post"} URL to fetch its thumbnail`;

  return (
    <div className={styles.backdrop} role="presentation" onMouseDown={onClose}>
      <form
        className={styles.dialog}
        role="dialog"
        aria-modal="true"
        aria-labelledby="post-dialog-title"
        onMouseDown={(event) => event.stopPropagation()}
        onSubmit={submit}
      >
        <header className={styles.dialogHead}>
          <span className={styles.dialogIcon}><PlatformIcon size={20} /></span>
          <h2 id="post-dialog-title">{post ? "Edit" : "Add"} {meta.label} {post ? "post" : platform === "youtube" ? "video" : "post"}</h2>
          <button type="button" className={styles.iconBtn} onClick={onClose} aria-label="Close"><X size={18} /></button>
        </header>

        <div className={styles.dialogBody}>
          <div className={styles.fields}>
            {error && <p className={cx(styles.notice, styles.noticeError)} role="alert"><AlertCircle size={16} />{error}</p>}

            <label className={styles.field}>
              {meta.urlLabel}
              <input className={styles.input} type="url" required autoFocus value={draft.postUrl} placeholder={meta.placeholder} onChange={(e) => changeUrl(e.target.value)} />
            </label>
            <label className={styles.field}>
              Title
              <input className={styles.input} type="text" required value={draft.title} onChange={(e) => set("title", e.target.value)} />
            </label>
            <label className={styles.field}>
              Short description <span className={styles.optional}>optional</span>
              <textarea className={styles.input} rows={2} value={draft.description} onChange={(e) => set("description", e.target.value)} />
            </label>
            <label className={styles.field}>
              Thumbnail URL
              <input
                className={styles.input}
                type="url"
                value={draft.thumbnailUrl}
                onChange={(e) => setDraft((d) => ({ ...d, thumbnailUrl: e.target.value, thumbnailSource: e.target.value ? "manual" : null }))}
              />
              <span className={styles.hint}>{hint}</span>
            </label>

            <div className={styles.field} role="group" aria-label="Status">
              Status
              <div className={styles.segmented}>
                {(["PUBLISHED", "DRAFT"] as const).map((value) => (
                  <button
                    key={value}
                    type="button"
                    className={cx(styles.segBtn, draft.status === value && styles.segActive)}
                    aria-pressed={draft.status === value}
                    onClick={() => set("status", value)}
                  >
                    {value === "PUBLISHED" ? <Eye size={15} /> : <EyeOff size={15} />}
                    {value === "PUBLISHED" ? "Published" : "Draft"}
                  </button>
                ))}
              </div>
            </div>

            <label className={styles.switch}>
              <span><strong>Featured</strong><small>Highlight this post with a star.</small></span>
              <input type="checkbox" checked={draft.isFeatured} onChange={(e) => set("isFeatured", e.target.checked)} />
              <span className={styles.track} />
            </label>
            <label className={styles.switch}>
              <span>
                <strong>Show on homepage</strong>
                <small>{homeBlocked ? `The ${meta.label} section already shows ${HOME_LIMIT} posts. Remove one first.` : `The ${meta.label} section shows up to ${HOME_LIMIT} posts.`}</small>
              </span>
              <input type="checkbox" checked={draft.showOnHomepage} disabled={homeBlocked} onChange={(e) => set("showOnHomepage", e.target.checked)} />
              <span className={styles.track} />
            </label>
          </div>

          <aside className={styles.preview} aria-label="Preview">
            <Thumb post={{ thumbnailUrl: draft.thumbnailUrl || null, title: draft.title, platform }} className={styles.previewImg} />
            <div className={styles.previewBody}>
              <span className={styles.chip}><PlatformIcon size={13} />{meta.label}</span>
              <strong>{draft.title || "Your title appears here"}</strong>
              {draft.description && <p>{draft.description}</p>}
            </div>
          </aside>
        </div>

        <footer className={styles.dialogFoot}>
          <button type="button" className={cx(styles.btn, styles.btnGhost)} onClick={onClose}>Cancel</button>
          <button type="submit" className={cx(styles.btn, styles.btnPrimary)} disabled={saving}>
            {saving ? "Saving…" : post ? "Save changes" : "Add post"}
          </button>
        </footer>
      </form>
    </div>
  );
}

/* Panel ------------------------------------------------------------------------ */
export default function AdminSocialMedia() {
  const [tab, setTab] = useState<Tab>("overview");
  const [posts, setPosts] = useState<SocialPost[]>([]);
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [dialog, setDialog] = useState<DialogState | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<SocialPost | null>(null);
  const [notice, setNotice] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | PostStatus>("all");

  const notify = useCallback((type: "success" | "error", text: string) => setNotice({ type, text }), []);

  const load = useCallback(async () => {
    try {
      const data = await request<{ posts?: SocialPost[]; settings?: SocialSettings }>("GET");
      setPosts(data.posts || []);
      if (data.settings) setSettings(data.settings);
    } catch (err) {
      notify("error", err instanceof Error ? err.message : "Could not load social media posts.");
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => { void load(); }, [load]);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 4000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  /* Derived data */
  const sorted = useMemo(() => [...posts].sort(byOrder), [posts]);
  const homeByPlatform = useMemo(() => ({
    youtube: sorted.filter((p) => p.platform === "youtube" && p.showOnHomepage),
    instagram: sorted.filter((p) => p.platform === "instagram" && p.showOnHomepage),
  }), [sorted]);
  const stats = useMemo(() => ({
    total: posts.length,
    youtube: posts.filter((p) => p.platform === "youtube").length,
    instagram: posts.filter((p) => p.platform === "instagram").length,
    published: posts.filter((p) => p.status === "PUBLISHED").length,
    draft: posts.filter((p) => p.status !== "PUBLISHED").length,
    clicks: posts.reduce((sum, p) => sum + p.clickCount, 0),
  }), [posts]);
  const topPosts = useMemo(() => [...posts].filter((p) => p.clickCount > 0).sort((a, b) => b.clickCount - a.clickCount).slice(0, 3), [posts]);
  const library = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return sorted.filter((p) =>
      (tab === "youtube" || tab === "instagram" ? p.platform === tab : true) &&
      (statusFilter === "all" || p.status === statusFilter) &&
      (!needle || p.title.toLowerCase().includes(needle)),
    );
  }, [sorted, tab, query, statusFilter]);

  /* Mutations (optimistic, rolled back on failure) */
  const patchPost = async (id: string, patch: Partial<SocialPost>) => {
    const snapshot = posts;
    setPosts((all) => all.map((p) => (p.id === id ? { ...p, ...patch } : p)));
    try {
      await request("PATCH", { id, ...patch });
    } catch (err) {
      setPosts(snapshot);
      notify("error", err instanceof Error ? err.message : "Could not update the post.");
    }
  };

  const toggleHome = (post: SocialPost) => {
    if (!post.showOnHomepage && homeByPlatform[post.platform].length >= HOME_LIMIT) {
      notify("error", `The ${PLATFORMS[post.platform].label} section shows ${HOME_LIMIT} posts. Remove one first.`);
      return;
    }
    void patchPost(post.id, { showOnHomepage: !post.showOnHomepage });
  };

  const persistOrder = (next: SocialPost[], previous: SocialPost[]) => {
    // Reuse the same set of order values so the rest of the list keeps its place.
    const slots: number[] = [];
    previous.map((p) => p.displayOrder).sort((a, b) => a - b).forEach((value, i) => slots.push(i ? Math.max(value, slots[i - 1] + 1) : value));
    const updates = new Map(next.map((p, i) => [p.id, slots[i]]));
    const changed = next.filter((p) => p.displayOrder !== updates.get(p.id));
    if (!changed.length) return;
    setPosts((all) => all.map((p) => (updates.has(p.id) ? { ...p, displayOrder: updates.get(p.id) as number } : p)));
    Promise.all(changed.map((p) => request("PATCH", { id: p.id, displayOrder: updates.get(p.id) })))
      .then(() => notify("success", "New order saved."))
      .catch(() => { notify("error", "Could not save the new order."); void load(); });
  };

  const reorder = (list: SocialPost[], fromId: string, toId: string) => persistOrder(moveWithin(list, fromId, toId), list);
  const nudge = (list: SocialPost[], id: string, delta: number) => {
    const target = list[list.findIndex((p) => p.id === id) + delta];
    if (target) reorder(list, id, target.id);
  };

  const youtubeDnd = useDragReorder((from, to) => reorder(homeByPlatform.youtube, from, to));
  const instagramDnd = useDragReorder((from, to) => reorder(homeByPlatform.instagram, from, to));
  const lineupDnd = { youtube: youtubeDnd, instagram: instagramDnd };
  const libraryDnd = useDragReorder((from, to) => reorder(library, from, to));

  const savePost = async (draft: Draft) => {
    if (!dialog) return;
    const payload = {
      title: draft.title.trim(),
      description: draft.description,
      postUrl: draft.postUrl,
      thumbnailUrl: draft.thumbnailUrl || null,
      isFeatured: draft.isFeatured,
      showOnHomepage: draft.showOnHomepage,
      status: draft.status,
    };
    if (dialog.post) {
      await request("PATCH", { id: dialog.post.id, ...payload, ...(draft.thumbnailSource && { thumbnailSource: draft.thumbnailSource }) });
    } else {
      await request("POST", {
        platform: dialog.platform,
        ...payload,
        thumbnailSource: draft.thumbnailSource || (dialog.platform === "youtube" ? "automatic" : "generated"),
        displayOrder: posts.reduce((max, p) => Math.max(max, p.displayOrder), -1) + 1,
      });
    }
    notify("success", dialog.post ? "Post updated." : "Post added.");
    setDialog(null);
    await load();
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    const target = deleteTarget;
    setDeleteTarget(null);
    setPosts((all) => all.filter((p) => p.id !== target.id));
    try {
      await request("DELETE", { id: target.id });
      notify("success", "Post deleted.");
    } catch (err) {
      notify("error", err instanceof Error ? err.message : "Could not delete the post.");
      await load();
    }
  };

  const saveSettings = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    try {
      await request("PATCH", { type: "settings", ...settings, maxPosts: HOME_LIMIT });
      notify("success", "Settings saved.");
    } catch (err) {
      notify("error", err instanceof Error ? err.message : "Could not save settings.");
    } finally {
      setSaving(false);
    }
  };

  const updateSetting = <K extends keyof SocialSettings>(key: K, value: SocialSettings[K]) =>
    setSettings((s) => ({ ...s, [key]: value }));

  const renderLineup = (platform: Platform) => {
    const list = homeByPlatform[platform];
    const dnd = lineupDnd[platform];
    const { label, icon: PlatformIcon } = PLATFORMS[platform];
    const pickable = sorted.filter((p) => p.platform === platform && !p.showOnHomepage && p.status === "PUBLISHED");
    const full = list.length >= HOME_LIMIT;

    return (
      <section key={platform} className={styles.card} aria-labelledby={`lineup-${platform}`}>
        <div className={styles.cardHead}>
          <h2 id={`lineup-${platform}`}>
            <PlatformIcon size={18} /> Homepage: {label} section
            <span className={styles.tabCount}>{Math.min(list.length, HOME_LIMIT)}/{HOME_LIMIT}</span>
          </h2>
          <select
            className={cx(styles.input, styles.picker)}
            value=""
            disabled={full || pickable.length === 0}
            onChange={(e) => { const post = posts.find((p) => p.id === e.target.value); if (post) toggleHome(post); }}
            aria-label={`Add a published ${label} post to the homepage`}
          >
            <option value="">{full ? "Section is full" : pickable.length ? `Add a ${label} post…` : `No published ${label} posts to add`}</option>
            {pickable.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
          </select>
        </div>
        <p className={styles.hint}>Drag a card to change its position, or use the arrows.</p>

        <ol className={styles.slots}>
          {Array.from({ length: HOME_LIMIT }, (_, i) => {
            const post = list[i];
            if (!post) {
              return (
                <li key={`empty-${i}`} className={cx(styles.slot, styles.slotEmpty)}>
                  <span className={styles.slotNum}>{i + 1}</span>
                  <Sprout size={22} />
                  <span>Open slot</span>
                </li>
              );
            }
            return (
              <li
                key={post.id}
                className={cx(styles.slot, dnd.dragId === post.id && styles.dragging, dnd.overId === post.id && dnd.dragId !== post.id && styles.dropTarget)}
                {...dnd.bind(post.id)}
              >
                <span className={styles.slotNum}>{i + 1}</span>
                <Thumb post={post} className={styles.slotThumb} />
                <div className={styles.slotBody}>
                  <strong>{post.title}</strong>
                  {post.status !== "PUBLISHED" && <span className={cx(styles.chip, styles.chipDraft)}>Draft: hidden</span>}
                </div>
                <div className={styles.slotActions}>
                  <button type="button" className={styles.iconBtn} disabled={i === 0} onClick={() => nudge(list, post.id, -1)} aria-label={`Move ${post.title} earlier`}><ChevronLeft size={16} /></button>
                  <button type="button" className={styles.iconBtn} disabled={i === list.length - 1} onClick={() => nudge(list, post.id, 1)} aria-label={`Move ${post.title} later`}><ChevronRight size={16} /></button>
                  <button type="button" className={styles.iconBtn} onClick={() => toggleHome(post)} aria-label={`Remove ${post.title} from the homepage`}><X size={16} /></button>
                </div>
              </li>
            );
          })}
        </ol>
        {list.length > HOME_LIMIT && (
          <p className={cx(styles.notice, styles.noticeError)}><AlertCircle size={16} />{list.length - HOME_LIMIT} more {label} posts are marked for the homepage, but only the first {HOME_LIMIT} are shown. Remove the extras below.</p>
        )}
      </section>
    );
  };

  const kpis: Array<[string, number, LucideIcon]> = [
    ["Total posts", stats.total, Layers],
    ["YouTube videos", stats.youtube, Video],
    ["Instagram posts", stats.instagram, Camera],
    ["Published", stats.published, Eye],
    ["Drafts", stats.draft, Pencil],
    ["Total clicks", stats.clicks, MousePointerClick],
  ];

  return (
    <section className={styles.panel}>
      <NatureBackdrop />

      <header className={styles.hero}>
        <span className={styles.heroIcon}><Sprout size={26} /></span>
        <div className={styles.heroText}>
          <h1>Social media</h1>
          <p>Choose up to {HOME_LIMIT} YouTube and {HOME_LIMIT} Instagram posts for the homepage, then drag them into the order you like.</p>
        </div>
        <div className={styles.heroActions}>
          {PLATFORM_IDS.map((platform) => {
            const Icon = PLATFORMS[platform].icon;
            return (
              <button key={platform} type="button" className={cx(styles.btn, platform === "youtube" ? styles.btnPrimary : styles.btnGhost)} onClick={() => setDialog({ platform, post: null })}>
                <Plus size={16} /><Icon size={16} /> Add {PLATFORMS[platform].label}
              </button>
            );
          })}
        </div>
      </header>

      {notice && (
        <p className={cx(styles.notice, notice.type === "error" && styles.noticeError)} role="status">
          {notice.type === "error" ? <AlertCircle size={16} /> : <Check size={16} />}
          {notice.text}
        </p>
      )}

      <nav className={styles.tabs} role="tablist" aria-label="Social media sections">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button key={id} type="button" role="tab" aria-selected={tab === id} className={cx(styles.tab, tab === id && styles.tabActive)} onClick={() => setTab(id)}>
            <Icon size={16} /> {label}
            {(id === "youtube" || id === "instagram") && <span className={styles.tabCount}>{stats[id]}</span>}
          </button>
        ))}
      </nav>

      {tab === "overview" && (
        <>
          <div className={styles.kpiGrid}>
            {kpis.map(([label, value, Icon]) => (
              <div key={label} className={styles.kpi}>
                <span className={styles.kpiIcon}><Icon size={18} /></span>
                <span className={styles.kpiValue}>{value}</span>
                <span className={styles.kpiLabel}>{label}</span>
              </div>
            ))}
          </div>

          {PLATFORM_IDS.map((platform) => renderLineup(platform))}

          {topPosts.length > 0 && (
            <section className={styles.card} aria-labelledby="top-title">
              <h2 id="top-title" className={styles.cardTitle}><MousePointerClick size={18} /> Most clicked</h2>
              <ul className={styles.topList}>
                {topPosts.map((p) => (
                  <li key={p.id}>
                    <Thumb post={p} className={styles.topThumb} />
                    <span>{p.title}</span>
                    <strong>{p.clickCount}</strong>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}

      {(tab === "youtube" || tab === "instagram") && renderLineup(tab)}

      {tab !== "settings" && (
        <section className={styles.card} aria-labelledby="library-title">
          <div className={styles.cardHead}>
            <h2 id="library-title"><Layers size={18} /> {tab === "overview" ? "All posts" : `${PLATFORMS[tab].label} posts`}</h2>
            <div className={styles.toolbar}>
              <label className={styles.searchBox}>
                <Search size={16} />
                <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search by title" aria-label="Search posts" />
              </label>
              <div className={styles.segmented} role="group" aria-label="Filter by status">
                {(["all", "PUBLISHED", "DRAFT"] as const).map((value) => (
                  <button key={value} type="button" className={cx(styles.segBtn, statusFilter === value && styles.segActive)} aria-pressed={statusFilter === value} onClick={() => setStatusFilter(value)}>
                    {value === "all" ? "All" : value === "PUBLISHED" ? "Published" : "Drafts"}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {loading ? (
            <div className={styles.list} aria-busy="true">
              {[0, 1, 2].map((i) => <div key={i} className={styles.skeleton} />)}
            </div>
          ) : library.length === 0 ? (
            <div className={styles.empty}>
              <Sprout size={32} />
              <p>{posts.length === 0 ? "No posts yet. Add your first video or reel." : "No posts match your filters."}</p>
            </div>
          ) : (
            <ul className={styles.list}>
              {library.map((p, index) => {
                const Icon = PLATFORMS[p.platform].icon;
                return (
                  <li
                    key={p.id}
                    className={cx(styles.row, libraryDnd.dragId === p.id && styles.dragging, libraryDnd.overId === p.id && libraryDnd.dragId !== p.id && styles.dropTarget)}
                    {...libraryDnd.bind(p.id)}
                  >
                    <span className={styles.grip} aria-hidden="true"><GripVertical size={18} /></span>
                    <Thumb post={p} className={styles.rowThumb} />
                    <div className={styles.rowBody}>
                      <strong className={styles.rowTitle}>{p.title}</strong>
                      <span className={styles.meta}>
                        <span className={styles.chip}><Icon size={13} />{PLATFORMS[p.platform].label}</span>
                        <span className={cx(styles.chip, p.status === "PUBLISHED" ? styles.chipLive : styles.chipDraft)}>{p.status === "PUBLISHED" ? "Published" : "Draft"}</span>
                        <span className={styles.metaText}><MousePointerClick size={13} />{p.clickCount}</span>
                      </span>
                    </div>
                    <div className={styles.rowActions}>
                      <button type="button" className={styles.iconBtn} disabled={index === 0} onClick={() => nudge(library, p.id, -1)} aria-label={`Move ${p.title} up`}><ChevronUp size={16} /></button>
                      <button type="button" className={styles.iconBtn} disabled={index === library.length - 1} onClick={() => nudge(library, p.id, 1)} aria-label={`Move ${p.title} down`}><ChevronDown size={16} /></button>
                      <button type="button" className={cx(styles.iconBtn, p.showOnHomepage && styles.iconBtnOn)} aria-pressed={p.showOnHomepage} onClick={() => toggleHome(p)} title="Show on homepage" aria-label={`Show ${p.title} on homepage`}><Home size={16} /></button>
                      <button type="button" className={cx(styles.iconBtn, p.isFeatured && styles.iconBtnOn)} aria-pressed={p.isFeatured} onClick={() => void patchPost(p.id, { isFeatured: !p.isFeatured })} title="Featured" aria-label={`Feature ${p.title}`}><Star size={16} fill={p.isFeatured ? "currentColor" : "none"} /></button>
                      <button type="button" className={styles.iconBtn} onClick={() => void patchPost(p.id, { status: p.status === "PUBLISHED" ? "DRAFT" : "PUBLISHED" })} title={p.status === "PUBLISHED" ? "Unpublish" : "Publish"} aria-label={p.status === "PUBLISHED" ? `Unpublish ${p.title}` : `Publish ${p.title}`}>{p.status === "PUBLISHED" ? <EyeOff size={16} /> : <Eye size={16} />}</button>
                      <a className={styles.iconBtn} href={p.postUrl} target="_blank" rel="noopener noreferrer" title="Open post" aria-label={`Open ${p.title}`}><ExternalLink size={16} /></a>
                      <button type="button" className={styles.iconBtn} onClick={() => setDialog({ platform: p.platform, post: p })} title="Edit" aria-label={`Edit ${p.title}`}><Pencil size={16} /></button>
                      <button type="button" className={styles.iconBtn} onClick={() => setDeleteTarget(p)} title="Delete" aria-label={`Delete ${p.title}`}><Trash2 size={16} /></button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      )}

      {tab === "settings" && (
        <form className={styles.card} onSubmit={saveSettings}>
          <h2 className={styles.cardTitle}><Settings size={18} /> Section settings</h2>
          <div className={styles.settingsGrid}>
            <label className={styles.field}>
              YouTube channel URL
              <input className={styles.input} type="url" value={settings.youtubeChannelUrl || ""} onChange={(e) => updateSetting("youtubeChannelUrl", e.target.value)} />
            </label>
            <label className={styles.field}>
              Instagram profile URL
              <input className={styles.input} type="url" value={settings.instagramProfileUrl || ""} onChange={(e) => updateSetting("instagramProfileUrl", e.target.value)} />
            </label>
            <label className={styles.field}>
              Homepage section heading
              <input className={styles.input} type="text" value={settings.sectionHeading} onChange={(e) => updateSetting("sectionHeading", e.target.value)} />
            </label>
            <label className={styles.field}>
              Default filter
              <select className={styles.input} value={settings.defaultFilter} onChange={(e) => updateSetting("defaultFilter", e.target.value)}>
                <option value="all">All posts</option>
                <option value="youtube">YouTube</option>
                <option value="instagram">Instagram</option>
              </select>
            </label>
          </div>
          <label className={styles.field}>
            Homepage section description
            <textarea className={styles.input} rows={2} value={settings.sectionDescription} onChange={(e) => updateSetting("sectionDescription", e.target.value)} />
          </label>
          <div className={styles.settingsGrid}>
            {([
              ["isSectionEnabled", "Homepage section", "Show the whole social section."],
              ["isYoutubeEnabled", "YouTube", "Include YouTube videos."],
              ["isInstagramEnabled", "Instagram", "Include Instagram posts and reels."],
              ["isAutoplayEnabled", "Autoplay", "Play videos when they are opened."],
            ] as const).map(([key, label, description]) => (
              <label key={key} className={styles.switch}>
                <span><strong>{label}</strong><small>{description}</small></span>
                <input type="checkbox" checked={settings[key]} onChange={(e) => updateSetting(key, e.target.checked)} />
                <span className={styles.track} />
              </label>
            ))}
          </div>
          <div>
            <button type="submit" className={cx(styles.btn, styles.btnPrimary)} disabled={saving}>{saving ? "Saving…" : "Save settings"}</button>
          </div>
        </form>
      )}

      {dialog && (
        <PostDialog
          platform={dialog.platform}
          post={dialog.post}
          homeFull={homeByPlatform[dialog.platform].length >= HOME_LIMIT && !dialog.post?.showOnHomepage}
          onSave={savePost}
          onClose={() => setDialog(null)}
        />
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete social media post"
        message={`Delete "${deleteTarget?.title || "this post"}"?`}
        onConfirm={() => void confirmDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </section>
  );
}