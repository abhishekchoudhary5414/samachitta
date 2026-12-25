"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, type RefObject } from "react";
import {
  ArrowLeft, ArrowRight, BookOpen, CalendarDays, Check, Clock3, Download, Eye, FileText,
  Flower2, Heart, Leaf, PlayCircle, Share2, User, Wind,
} from "lucide-react";
import ResourceCard, { type ResourceCardData } from "@/components/free-resources/ResourceCard";
import ResourceLikeButton from "@/components/free-resources/ResourceLikeButton";
import ResourceDownloadButton from "@/components/free-resources/ResourceDownloadButton";
import styles from "./resource-detail.module.css";
import DoubleTapLike from "@/components/common/DoubleTapLike";

export interface ResourceDetailData extends ResourceCardData {
  detailedDescription: string;
  author: string | null;
  benefits: string[];
  usageInstructions: string | null;
  videoUrl: string | null;
  videoSource: string | null;
  mimeType: string | null;
}

interface CourseRecommendation {
  title: string;
  slug: string;
  subtitle: string | null;
  imageUrl: string;
}

interface Props {
  resource: ResourceDetailData;
  related: ResourceCardData[];
  courseRecommendations: CourseRecommendation[];
  isAuthenticated: boolean;
  initialProgress?: number;
}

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

/* Resource page ------------------------------------------------------------ */
const PROGRESS_STEP_SECONDS = 10;
const dateFormat = new Intl.DateTimeFormat("en-US", { month: "long", day: "numeric", year: "numeric" });
function ResourceViewer({
  resource,
  videoRef,
  onProgress,
  onOpened,
}: {
  resource: ResourceDetailData;
  videoRef: RefObject<HTMLVideoElement | null>;
  onProgress: (video: HTMLVideoElement, force?: boolean) => void;
  onOpened: () => void;
}) {
  if (resource.resourceType !== "VIDEO") {
    return (
      <iframe
        className={styles.pdf}
        src={`/api/free-resources/${resource.id}/view#toolbar=1&navpanes=1&zoom=page-width`}
        title={`Preview ${resource.title}`}
        onLoad={onOpened}
      />
    );
  }

  if (resource.videoSource === "YOUTUBE" && resource.videoUrl) {
    return (
      <div className={styles.videoFrame}>
        <iframe
          src={resource.videoUrl}
          title={resource.title}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
          onLoad={onOpened}
        />
      </div>
    );
  }

  return (
    <video
      ref={videoRef}
      className={styles.video}
      controls
      preload="metadata"
      playsInline
      onPlay={onOpened}
      onTimeUpdate={(event) => onProgress(event.currentTarget)}
      onPause={(event) => onProgress(event.currentTarget, true)}
      onEnded={(event) => onProgress(event.currentTarget, true)}
    >
      <source src={`/api/free-resources/${resource.id}/stream`} type={resource.mimeType || "video/mp4"} />
      Your browser does not support video playback.
    </video>
  );
}

export default function ResourceDetailClient({
  resource,
  related,
  courseRecommendations,
  isAuthenticated,
  initialProgress = 0,
}: Props) {
  const [liked, setLiked] = useState(Boolean(resource.liked));
  const [likes, setLikes] = useState(resource.likeCount);
  const [views, setViews] = useState(resource.viewCount);
  const [downloads, setDownloads] = useState(resource.downloadCount);
  const [message, setMessage] = useState("");
  const videoRef = useRef<HTMLVideoElement>(null);
  const lastProgressSent = useRef(0);
  const viewReported = useRef(false);

  useEffect(() => {
    let disposed = false;
    void fetch(`/api/free-resources/stats?ids=${encodeURIComponent(resource.id)}`, {
      cache: "no-store",
    })
      .then((response) => response.ok ? response.json() as Promise<{ resources: Array<{ viewCount: number; downloadCount: number; likeCount: number; liked: boolean }> }> : null)
      .then((result) => {
        if (disposed) return;
        const latest = result?.resources[0];
        if (!latest) return;
        setViews(latest.viewCount);
        setDownloads(latest.downloadCount);
        setLikes(latest.likeCount);
        setLiked(latest.liked);
        window.dispatchEvent(new CustomEvent("free-resource-stats", {
          detail: { id: resource.id, ...latest },
        }));
      })
      .catch((error: unknown) => {
        if (!disposed && error instanceof Error && error.name !== "AbortError") {
          console.error("Could not refresh free resource statistics.", error);
        }
      });
    return () => { disposed = true; };
  }, [resource.id]);

  const isVideo = resource.resourceType === "VIDEO";
  const canViewResource = isVideo
    ? Boolean(resource.hasFile || (resource.videoSource === "YOUTUBE" && resource.videoUrl))
    : Boolean(resource.hasFile);
  const paragraphs = useMemo(() => resource.detailedDescription.split(/\n{2,}/).filter(Boolean), [resource.detailedDescription]);

  const reportOpened = useCallback(() => {
    if (viewReported.current) return;
    viewReported.current = true;
    void fetch(`/api/free-resources/${resource.id}/track-view`, {
      method: "POST",
      credentials: "same-origin",
    })
      .then(async (response) => {
        if (!response.ok) {
          viewReported.current = false;
          return;
        }
        const result = await response.json() as { viewCount?: number };
        if (typeof result.viewCount === "number") {
          setViews(result.viewCount);
          window.dispatchEvent(new CustomEvent("free-resource-stats", {
            detail: { id: resource.id, viewCount: result.viewCount, downloadCount: downloads, likeCount: likes },
          }));
        }
      })
      .catch(() => { viewReported.current = false; });
  }, [downloads, likes, resource.id]);

  const updateLike = useCallback((nextLiked: boolean, count: number, confirmed: boolean) => {
    setLiked(nextLiked);
    setLikes(count);
    if (confirmed) setMessage(nextLiked ? "Added to your liked resources." : "Removed from your liked resources.");
  }, []);

  // Resume video where the student stopped.
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !initialProgress) return;
    const resume = () => {
      video.currentTime = Math.min(initialProgress, video.duration || initialProgress);
    };
    video.addEventListener("loadedmetadata", resume, { once: true });
    return () => video.removeEventListener("loadedmetadata", resume);
  }, [initialProgress]);

  // Auto-hide status messages.
  useEffect(() => {
    if (!message) return;
    const timer = window.setTimeout(() => setMessage(""), 4000);
    return () => window.clearTimeout(timer);
  }, [message]);

  // Close the login dialog with Escape.

  const share = async () => {
    const url = window.location.href;
    if (navigator.share) {
      await navigator.share({ title: resource.title, text: resource.shortDescription, url }).catch(() => undefined);
    } else if (navigator.clipboard) {
      await navigator.clipboard.writeText(url).catch(() => undefined);
      setMessage("Link copied.");
    }
  };

  const updateProgress = (video: HTMLVideoElement, force = false) => {
    if (!isAuthenticated || !Number.isFinite(video.duration) || !video.duration) return;
    const seconds = Math.floor(video.currentTime);
    if (!force && seconds - lastProgressSent.current < PROGRESS_STEP_SECONDS) return;
    lastProgressSent.current = seconds;
    void fetch(`/api/student/free-resources/${resource.id}/progress`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ progressSeconds: seconds, durationSeconds: Math.floor(video.duration) }),
    });
  };

  return (
    <div className={styles.page}>
      <NatureBackdrop />

      <div className={styles.container}>
        <Link href="/free-resources" className={styles.back}>
          <ArrowLeft size={17} /> Free Resources
        </Link>

        <article className={styles.article}>
          <header className={styles.header}>
            <div className={styles.pills}>
              <Link href={`/free-resources?category=${encodeURIComponent(resource.category.slug)}`}>
                <Leaf size={14} /> {resource.category.name}
              </Link>
              <span>
                {isVideo ? <PlayCircle size={14} /> : <FileText size={14} />} {resource.resourceType}
              </span>
              <span className={styles.free}>Free</span>
            </div>
            <h1>{resource.title}</h1>
            <p className={styles.summary}>{resource.shortDescription}</p>
            <div className={styles.byline}>
              <span><User size={15} /> {resource.author ? `By ${resource.author}` : "SamaChitta Free Library"}</span>
              <span>
                <CalendarDays size={15} />
                {resource.publishedAt ? dateFormat.format(new Date(resource.publishedAt)) : "Free resource"}
              </span>
              <span><Eye size={15} /> {views} views</span>
              <span><Heart size={15} /> {likes} likes</span>
              {resource.isDownloadable && <span><Download size={15} /> {downloads} downloads</span>}
            </div>
          </header>

          {resource.thumbnailUrl && (
            <DoubleTapLike label={resource.title} liked={liked} targetId={`resource-detail-${resource.id}`}><div className={styles.thumbnail}>
              <Image
                src={resource.thumbnailUrl}
                alt={resource.imageAltText || resource.title}
                fill
                priority
                sizes="(max-width: 760px) 100vw, 1100px"
              />
            </div></DoubleTapLike>
          )}

          <section id="resource-viewer" className={styles.viewer} aria-label={isVideo ? "Video player" : "PDF viewer"}>
            {canViewResource ? (
              <ResourceViewer resource={resource} videoRef={videoRef} onProgress={updateProgress} onOpened={reportOpened} />
            ) : (
              <p role="status">The preview for this resource is temporarily unavailable.</p>
            )}
          </section>

          <div className={styles.actionBar}>
            <div className={styles.primaryActions}>
              <a className={styles.actionButton} href="#resource-viewer">
                {isVideo && canViewResource ? <PlayCircle size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
                {isVideo && canViewResource ? "Watch resource" : "View resource"}
              </a>
              {resource.isDownloadable && !isVideo && resource.hasFile && (
                <ResourceDownloadButton
                  resourceId={resource.id}
                  title={resource.title}
                  className={styles.download}
                  onDownloaded={setDownloads}
                />
              )}
              <ResourceLikeButton
                resourceId={resource.id}
                initialLiked={liked}
                initialCount={likes}
                title={resource.title}
                onChange={updateLike}
                className={styles.actionButton}
              />
              <button type="button" className={styles.actionButton} onClick={() => void share()}>
                <Share2 size={18} /> Share
              </button>
            </div>
            <div className={styles.facts}>
              {resource.pageCount ? <span><BookOpen size={15} />{resource.pageCount} pages</span> : null}
              {resource.durationSeconds ? <span><Clock3 size={15} />{Math.ceil(resource.durationSeconds / 60)} min</span> : null}
            </div>
          </div>

          {message && (
            <p className={styles.notice} role="status">
              {message}
              <Check size={16} />
            </p>
          )}

          <div className={styles.contentGrid}>
            <div className={styles.prose}>
              <section>
                <h2>About this resource</h2>
                {paragraphs.map((paragraph, index) => <p key={index}>{paragraph}</p>)}
              </section>

              {resource.benefits.length > 0 && (
                <section>
                  <h2>What you’ll find inside</h2>
                  <ul className={styles.benefits}>
                    {resource.benefits.map((benefit) => (
                      <li key={benefit}><Check />{benefit}</li>
                    ))}
                  </ul>
                </section>
              )}

              {resource.usageInstructions && (
                <section>
                  <h2>How to use this resource</h2>
                  <p>{resource.usageInstructions}</p>
                </section>
              )}
            </div>

            <aside className={styles.sidebar}>
              <div className={styles.breath}>
                <span className={styles.orb}><Wind size={22} /></span>
                <span className={styles.breathText} aria-hidden="true">
                  <span className={styles.breathIn}>Breathe in</span>
                  <span className={styles.breathOut}>Breathe out</span>
                </span>
              </div>
              <h2>A small step for your practice</h2>
              <p>
                Use this free learning resource at a pace that feels supportive. It is educational wellness content and
                not a substitute for professional care.
              </p>
              <Link href="/courses">Explore SamaChitta courses <ArrowRight size={15} /></Link>
            </aside>
          </div>
        </article>

        {courseRecommendations.length > 0 && (
          <section className={styles.recommendations}>
            <div>
              <span className={styles.kicker}>Continue learning</span>
              <h2>Related online courses</h2>
            </div>
            <div className={styles.courseGrid}>
              {courseRecommendations.map((course) => (
                <Link key={course.slug} href={`/courses/${encodeURIComponent(course.slug)}`} className={styles.courseCard}>
                  <Flower2 />
                  <span className={styles.courseTitle}>{course.title}</span>
                  <ArrowRight size={18} />
                  <span className={styles.courseSubtitle}>{course.subtitle || "Explore course details"}</span>
                </Link>
              ))}
            </div>
          </section>
        )}

        {related.length > 0 && (
          <section className={styles.related}>
            <div>
              <span className={styles.kicker}>Explore more</span>
              <h2>Related free resources</h2>
            </div>
            <div className={styles.relatedGrid}>
              {related.map((item) => <ResourceCard key={item.id} resource={item} />)}
            </div>
          </section>
        )}
      </div>

    </div>
  );
}