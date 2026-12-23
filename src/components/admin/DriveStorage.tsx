"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleAlert,
  Cloud as CloudIcon,
  Copy,
  Database,
  ExternalLink,
  File as FileIcon,
  FileText,
  Files,
  HardDrive,
  ImageIcon,
  LayoutGrid,
  List,
  Loader2,
  RefreshCw,
  Search,
  Sprout,
  Trash2,
  Video,
  X,
} from "lucide-react";
import ConfirmModal from "@/components/ConfirmModal/ConfirmModal";
import styles from "./DriveStorage.module.css";

/* ---------- Types ---------- */

type DriveSource =
  | "blog"
  | "category"
  | "course"
  | "freeResourceCategory"
  | "freeResourceThumbnail"
  | "freeResourceFile"
  | "coachProfile";

type Kind = "image" | "video" | "pdf" | "other";
type SortKey = "newest" | "oldest" | "largest" | "smallest" | "name";
type View = "grid" | "list";

interface DriveQuota {
  limitBytes: number;
  usageBytes: number;
  availableBytes: number;
  driveBytes: number;
  trashBytes: number;
}

interface DriveImageItem {
  id: string;
  source?: DriveSource;
  driveFileId: string;
  imageUrl: string;
  altText: string | null;
  createdAt: string;
  uploadedAt?: string | null;
  fileName?: string | null;
  sizeBytes?: number;
  mimeType?: string | null;
  blog: { title: string; slug: string } | null;
  categoryName?: string | null;
  courseTitle?: string | null;
  coachName?: string | null;
  coachEmail?: string | null;
}

/* ---------- Constants & helpers ---------- */

const DEFAULT_PAGE_SIZE = 10;
const ALL_ROWS = -1;
const WARN_PERCENT = 80;
const MONTHS = 6;

const SOURCE_LABELS: Record<DriveSource, string> = {
  blog: "Blog",
  category: "Category",
  course: "Course",
  freeResourceCategory: "Free resource category",
  freeResourceThumbnail: "Free resource thumbnail",
  freeResourceFile: "Free resource file",
  coachProfile: "Coach profile photo",
};

const KIND_LABELS: Record<Kind, string> = {
  image: "Images",
  video: "Videos",
  pdf: "PDFs",
  other: "Other",
};

const KIND_CLASS: Record<Kind, string> = {
  image: styles.kindImage,
  video: styles.kindVideo,
  pdf: styles.kindPdf,
  other: styles.kindOther,
};

const SORTS: { id: SortKey; label: string }[] = [
  { id: "newest", label: "Newest first" },
  { id: "oldest", label: "Oldest first" },
  { id: "largest", label: "Largest first" },
  { id: "smallest", label: "Smallest first" },
  { id: "name", label: "Name A–Z" },
];

const SKELETON_ITEMS = Array.from({ length: 8 }, (_, i) => i);

function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB", "TB"];
  const idx = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
  return `${(bytes / Math.pow(1024, idx)).toFixed(idx === 0 ? 0 : 2)} ${units[idx]}`;
}

const sourceOf = (i: DriveImageItem): DriveSource => i.source || "blog";
const keyOf = (i: DriveImageItem) => `${sourceOf(i)}-${i.id}`;
const dateOf = (i: DriveImageItem) => new Date(i.uploadedAt || i.createdAt);

function kindOf(i: DriveImageItem): Kind {
  const mime = i.mimeType || "";
  if (mime.startsWith("video/")) return "video";
  if (mime.includes("pdf")) return "pdf";
  if (mime.startsWith("image/") || i.imageUrl) return "image";
  return "other";
}

function titleOf(i: DriveImageItem): string {
  if (i.coachName) return `Coach: ${i.coachName}`;
  if (i.courseTitle) return `Course: ${i.courseTitle}`;
  if (i.categoryName) return `Category: ${i.categoryName}`;
  return i.blog?.title || i.fileName || i.altText || "Drive file";
}

function KindIcon({ kind, size = 28 }: { kind: Kind; size?: number }) {
  if (kind === "video") return <Video size={size} aria-hidden="true" />;
  if (kind === "pdf") return <FileText size={size} aria-hidden="true" />;
  if (kind === "image") return <ImageIcon size={size} aria-hidden="true" />;
  return <FileIcon size={size} aria-hidden="true" />;
}

/* ---------- Nature scene (animated SVG background) ---------- */

const wave = (y: number, amp: number, len: number, width: number) => {
  let d = `M0 ${y}`;
  for (let x = 0; x < width; x += len) d += ` q${len / 4} ${-amp} ${len / 2} 0 t${len / 2} 0`;
  return d;
};

const WAVE_BACK = wave(226, 5, 360, 2160);
const WAVE_FRONT = wave(240, 4, 240, 2160);
const POND = "M470 215 C560 200 880 200 970 215 C1000 235 900 256 720 256 C540 256 440 235 470 215Z";
const CLOUD_BODY = "M0 40 C0 24 14 16 28 20 C34 4 62 0 74 16 C94 8 112 22 108 40Z";
const CLOUD_SHADE = "M0 40 L108 40 C106 47 100 49 92 49 L16 49 C6 49 1 46 0 40Z";

const CLOUDS = [
  { y: 22, scale: 1.3, drift: styles.driftSlow },
  { y: 70, scale: 0.9, drift: styles.driftMid },
  { y: 8, scale: 0.7, drift: styles.driftFast },
];

const FIREFLIES = [
  [380, 170],
  [520, 150],
  [660, 118],
  [800, 112],
  [940, 160],
  [1080, 140],
];

function Cloud({ y, scale, drift }: { y: number; scale: number; drift: string }) {
  return (
    <g className={`${styles.drift} ${drift}`}>
      <g transform={`translate(0 ${y}) scale(${scale})`}>
        <path d={CLOUD_SHADE} className={styles.cloudShade} />
        <path d={CLOUD_BODY} className={styles.cloud} />
      </g>
    </g>
  );
}

function Lotus({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <g className={styles.bob}>
        <ellipse cx="0" cy="2" rx="22" ry="5" className={styles.pad} />
        {[-50, -25, 0, 25, 50].map((r) => (
          <path
            key={r}
            d="M0 0 C-9 -8 -8 -20 0 -26 C8 -20 9 -8 0 0Z"
            transform={`rotate(${r})`}
            className={styles.petal}
          />
        ))}
        <circle cx="0" cy="-6" r="3" className={styles.lotusCore} />
      </g>
    </g>
  );
}

function NatureScene() {
  return (
    <>
      <svg
        className={`${styles.scene} ${styles.sceneTop}`}
        viewBox="0 0 1440 200"
        preserveAspectRatio="xMidYMin slice"
        aria-hidden="true"
        focusable="false"
      >
        <circle cx="1220" cy="86" r="74" className={`${styles.sunGlow} ${styles.pulse}`} />
        <circle cx="1220" cy="86" r="34" className={styles.sun} />
        {CLOUDS.map((c) => (
          <Cloud key={c.drift} {...c} />
        ))}
        <g className={`${styles.drift} ${styles.driftBird}`}>
          <path d="M0 60 q8 -8 16 0 q8 -8 16 0" className={styles.bird} />
          <path d="M44 78 q6 -6 12 0 q6 -6 12 0" className={styles.bird} />
        </g>
      </svg>

      <svg
        className={`${styles.scene} ${styles.sceneBottom}`}
        viewBox="0 0 1440 260"
        preserveAspectRatio="xMidYMax slice"
        aria-hidden="true"
        focusable="false"
      >
        <defs>
          <clipPath id="drive-pond-clip">
            <path d={POND} />
          </clipPath>
        </defs>

        <path
          d="M0 150 C180 90 360 110 540 140 C720 170 900 90 1100 110 C1260 125 1360 100 1440 120 L1440 260 L0 260Z"
          className={styles.hillBack}
        />
        <path
          d="M0 190 C200 140 400 170 600 185 C800 200 1000 150 1200 165 C1320 175 1400 160 1440 170 L1440 260 L0 260Z"
          className={styles.hillMid}
        />

        <g className={styles.sway}>
          <rect x="252" y="130" width="16" height="112" rx="6" className={styles.trunk} />
          <circle cx="260" cy="112" r="40" className={styles.leafDark} />
          <circle cx="230" cy="142" r="27" className={styles.leaf} />
          <circle cx="292" cy="142" r="29" className={styles.leaf} />
        </g>
        <g className={`${styles.sway} ${styles.swayAlt}`}>
          <rect x="1174" y="160" width="12" height="82" rx="5" className={styles.trunk} />
          <circle cx="1180" cy="146" r="30" className={styles.leafDark} />
          <circle cx="1156" cy="168" r="20" className={styles.leaf} />
          <circle cx="1206" cy="168" r="22" className={styles.leaf} />
        </g>

        <path d={POND} className={styles.water} />
        <g clipPath="url(#drive-pond-clip)">
          <path d={WAVE_BACK} className={`${styles.waveLine} ${styles.waveSlow}`} />
          <path d={WAVE_FRONT} className={`${styles.waveLine} ${styles.waveFast}`} />
          <ellipse cx="720" cy="238" rx="64" ry="8" className={styles.ripple} />
          <ellipse cx="720" cy="238" rx="64" ry="8" className={`${styles.ripple} ${styles.rippleLate}`} />
        </g>

        <path
          d="M0 226 C150 210 300 226 440 238 C470 245 480 256 480 260 L0 260Z"
          className={styles.hillFront}
        />
        <path
          d="M1440 226 C1290 210 1140 226 1000 238 C970 245 960 256 960 260 L1440 260Z"
          className={styles.hillFront}
        />

        <ellipse cx="486" cy="244" rx="20" ry="9" className={styles.rock} />
        <ellipse cx="956" cy="244" rx="24" ry="10" className={styles.rock} />

        <Lotus x={590} y={232} />
        <Lotus x={866} y={238} />

        <path d="M650 234 C660 205 780 205 790 234 C800 252 640 252 650 234Z" className={styles.rock} />
        <path d="M660 238 C700 246 750 246 780 238 C780 252 660 252 660 238Z" className={styles.rockDark} />
        <circle cx="720" cy="172" r="46" className={`${styles.aura} ${styles.breathe}`} />
        <circle cx="720" cy="172" r="58" className={`${styles.auraRing} ${styles.breatheSlow}`} />
        <g>
          <ellipse cx="720" cy="207" rx="36" ry="9" className={styles.robe} />
          <path d="M702 207 C702 172 706 161 720 161 C734 161 738 172 738 207Z" className={styles.robe} />
          <circle cx="697" cy="204" r="4" className={styles.skin} />
          <circle cx="743" cy="204" r="4" className={styles.skin} />
          <circle cx="720" cy="149" r="9" className={styles.skin} />
          <path d="M711 147 C711 136 729 136 729 147 C726 142 714 142 711 147Z" className={styles.hair} />
        </g>

        <g>
          {FIREFLIES.map(([cx, cy]) => (
            <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="2.5" className={styles.firefly} />
          ))}
        </g>
      </svg>
    </>
  );
}

/* ---------- Small components ---------- */

function StatCard({
  icon,
  label,
  value,
  hint,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  hint?: string;
}) {
  return (
    <div className={styles.statCard}>
      <span className={styles.statIcon} aria-hidden="true">
        {icon}
      </span>
      <div className={styles.statText}>
        <span className={styles.statLabel}>{label}</span>
        <strong className={styles.statValue}>{value}</strong>
        {hint && <span className={styles.hint}>{hint}</span>}
      </div>
    </div>
  );
}

function ChartCard({
  title,
  hint,
  children,
}: {
  title: string;
  hint: string;
  children: React.ReactNode;
}) {
  return (
    <div className={styles.chartCard}>
      <div>
        <h3 className={styles.chartTitle}>{title}</h3>
        <p className={styles.hint}>{hint}</p>
      </div>
      {children}
    </div>
  );
}

function LoadingState() {
  return (
    <div className={styles.skeletonWrap} aria-busy="true" aria-label="Loading Google Drive storage">
      <div className={styles.statsGrid}>
        {[0, 1, 2, 3].map((i) => (
          <span key={i} className={`${styles.skStat} ${styles.skeleton}`} />
        ))}
      </div>
      <div className={styles.chartsGrid}>
        {[0, 1, 2, 3].map((i) => (
          <span key={i} className={`${styles.skChart} ${styles.skeleton}`} />
        ))}
      </div>
      <div className={styles.items}>
        {SKELETON_ITEMS.map((i) => (
          <span key={i} className={`${styles.skItem} ${styles.skeleton}`} />
        ))}
      </div>
    </div>
  );
}

/* ---------- Main component ---------- */

export default function DriveStorage() {
  const [quota, setQuota] = useState<DriveQuota | null>(null);
  const [account, setAccount] = useState<{ displayName?: string; emailAddress?: string } | null>(null);
  const [images, setImages] = useState<DriveImageItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [query, setQuery] = useState("");
  const [sourceFilter, setSourceFilter] = useState<DriveSource | "all">("all");
  const [sort, setSort] = useState<SortKey>("newest");
  const [view, setView] = useState<View>("grid");
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);
  const [page, setPage] = useState(1);

  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [confirmTargets, setConfirmTargets] = useState<DriveImageItem[]>([]);
  const [deleting, setDeleting] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const copyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const loadStorage = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/drive-storage");
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to load Drive storage.");
        return;
      }
      const items: DriveImageItem[] = data.images || [];
      const keys = new Set(items.map(keyOf));
      setQuota(data.quota);
      setAccount(data.account);
      setImages(items);
      setSelected((prev) => new Set([...prev].filter((k) => keys.has(k))));
      setUpdatedAt(new Date());
    } catch {
      setError("Network error while loading Google Drive storage.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStorage();
    return () => {
      if (copyTimer.current) clearTimeout(copyTimer.current);
    };
  }, [loadStorage]);

  /* ----- Derived data ----- */

  const usedPercent =
    quota && quota.limitBytes > 0
      ? Math.min(100, Math.round((quota.usageBytes / quota.limitBytes) * 100))
      : 0;

  const donut = useMemo(() => {
    if (!quota) return [];
    const base = quota.limitBytes > 0 ? quota.limitBytes : quota.usageBytes || 1;
    const parts = [
      { id: "drive", label: "Drive files", bytes: quota.driveBytes, cls: styles.segDrive },
      { id: "trash", label: "Trash", bytes: quota.trashBytes, cls: styles.segTrash },
      { id: "free", label: "Available", bytes: quota.availableBytes, cls: styles.segFree },
    ];
    const total = Math.max(base, parts.reduce((s, p) => s + p.bytes, 0)) || 1;
    let start = 0;
    return parts.map((p) => {
      const len = (p.bytes / total) * 100;
      const seg = { ...p, len, start };
      start += len;
      return seg;
    });
  }, [quota]);

  const bySource = useMemo(() => {
    const map = new Map<DriveSource, { count: number; bytes: number }>();
    images.forEach((i) => {
      const s = sourceOf(i);
      const cur = map.get(s) || { count: 0, bytes: 0 };
      map.set(s, { count: cur.count + 1, bytes: cur.bytes + (i.sizeBytes || 0) });
    });
    return [...map.entries()]
      .map(([source, v]) => ({ source, ...v }))
      .sort((a, b) => b.bytes - a.bytes || b.count - a.count);
  }, [images]);

  const byKind = useMemo(() => {
    const counts: Record<Kind, number> = { image: 0, video: 0, pdf: 0, other: 0 };
    images.forEach((i) => {
      counts[kindOf(i)] += 1;
    });
    let start = 0;
    return (Object.keys(counts) as Kind[])
      .filter((k) => counts[k] > 0)
      .map((kind) => {
        const len = (counts[kind] / images.length) * 100;
        const seg = { kind, count: counts[kind], len, start };
        start += len;
        return seg;
      });
  }, [images]);

  const byMonth = useMemo(() => {
    const now = new Date();
    const buckets = Array.from({ length: MONTHS }, (_, idx) => {
      const d = new Date(now.getFullYear(), now.getMonth() - (MONTHS - 1 - idx), 1);
      return {
        key: `${d.getFullYear()}-${d.getMonth()}`,
        label: d.toLocaleDateString(undefined, { month: "short" }),
        count: 0,
      };
    });
    images.forEach((i) => {
      const d = dateOf(i);
      const b = buckets.find((x) => x.key === `${d.getFullYear()}-${d.getMonth()}`);
      if (b) b.count += 1;
    });
    return buckets;
  }, [images]);

  const totalContentBytes = useMemo(
    () => images.reduce((sum, i) => sum + (i.sizeBytes || 0), 0),
    [images]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = images.filter((i) => {
      if (sourceFilter !== "all" && sourceOf(i) !== sourceFilter) return false;
      if (!q) return true;
      return [titleOf(i), i.fileName, i.altText, i.mimeType, SOURCE_LABELS[sourceOf(i)]]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q));
    });
    const by: Record<SortKey, (a: DriveImageItem, b: DriveImageItem) => number> = {
      newest: (a, b) => dateOf(b).getTime() - dateOf(a).getTime(),
      oldest: (a, b) => dateOf(a).getTime() - dateOf(b).getTime(),
      largest: (a, b) => (b.sizeBytes || 0) - (a.sizeBytes || 0),
      smallest: (a, b) => (a.sizeBytes || 0) - (b.sizeBytes || 0),
      name: (a, b) => titleOf(a).localeCompare(titleOf(b)),
    };
    return list.sort(by[sort]);
  }, [images, query, sourceFilter, sort]);

  const effectiveSize = pageSize === ALL_ROWS ? Math.max(filtered.length, 1) : pageSize;
  const totalPages = Math.max(1, Math.ceil(filtered.length / effectiveSize));
  const safePage = Math.min(page, totalPages);
  const startIndex = (safePage - 1) * effectiveSize;
  const shown = filtered.slice(startIndex, startIndex + effectiveSize);
  const rangeStart = filtered.length === 0 ? 0 : startIndex + 1;
  const rangeEnd = Math.min(startIndex + effectiveSize, filtered.length);
  const allSelected = filtered.length > 0 && filtered.every((i) => selected.has(keyOf(i)));

  /* ----- Handlers ----- */

  const toggle = (key: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });

  const toggleAll = () =>
    setSelected(allSelected ? new Set() : new Set(filtered.map(keyOf)));

  const handleCopy = async (img: DriveImageItem) => {
    try {
      await navigator.clipboard.writeText(img.imageUrl || img.driveFileId);
      const key = keyOf(img);
      setCopiedKey(key);
      if (copyTimer.current) clearTimeout(copyTimer.current);
      copyTimer.current = setTimeout(() => setCopiedKey(null), 1600);
    } catch {
      setError("Could not copy to the clipboard.");
    }
  };

  const handleConfirmDelete = async () => {
    if (confirmTargets.length === 0) return;
    setDeleting(true);
    setError(null);
    let failed = 0;
    let lastError = "";
    try {
      for (const img of confirmTargets) {
        try {
          const res = await fetch("/api/admin/drive-storage", {
            method: "DELETE",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              id: img.id,
              driveFileId: img.driveFileId,
              source: img.source,
            }),
          });
          if (!res.ok) {
            failed += 1;
            const data = await res.json().catch(() => ({}));
            lastError = data.error || "";
          }
        } catch {
          failed += 1;
        }
      }
      if (failed > 0) {
        setError(
          failed === confirmTargets.length && lastError
            ? lastError
            : `${failed} of ${confirmTargets.length} files could not be deleted.`
        );
      }
      setConfirmTargets([]);
      await loadStorage();
    } finally {
      setDeleting(false);
    }
  };

  const deleteMessage =
    confirmTargets.length === 1
      ? `Are you sure you want to permanently delete "${
          confirmTargets[0].fileName || confirmTargets[0].altText || "this file"
        }" from Google Drive?`
      : `Are you sure you want to permanently delete ${confirmTargets.length} files from Google Drive?`;

  const sourceChips = [
    { id: "all" as const, label: "All", count: images.length },
    ...bySource.map((s) => ({ id: s.source, label: SOURCE_LABELS[s.source], count: s.count })),
  ];

  const maxSourceBytes = Math.max(1, ...bySource.map((s) => s.bytes));
  const maxMonth = Math.max(1, ...byMonth.map((m) => m.count));

  /* ---------- Render ---------- */

  return (
    <section className={styles.section} aria-labelledby="drive-storage-heading">
      <NatureScene />

      <div className={styles.content}>
        <header className={styles.pageHead}>
          <div className={styles.headText}>
            <span className={styles.headIcon} aria-hidden="true">
              <CloudIcon size={22} />
            </span>
            <div>
              <h2 id="drive-storage-heading" className={styles.headTitle}>
                Google Drive storage
              </h2>
              <p className={styles.headIntro}>
                {account?.emailAddress
                  ? `Connected: ${account.displayName || "Drive account"} (${account.emailAddress})`
                  : "See where your course media lives and free up space when you need it."}
              </p>
              {updatedAt && (
                <p className={styles.hint}>Updated {updatedAt.toLocaleTimeString()}</p>
              )}
            </div>
          </div>

          <button type="button" className={styles.refreshBtn} onClick={loadStorage} disabled={loading}>
            {loading ? (
              <Loader2 size={16} className={styles.spin} aria-hidden="true" />
            ) : (
              <RefreshCw size={16} aria-hidden="true" />
            )}
            <span>{loading ? "Refreshing…" : "Refresh"}</span>
          </button>
        </header>

        {error && (
          <div className={styles.alert} role="alert">
            <CircleAlert size={18} aria-hidden="true" />
            <span className={styles.alertText}>{error}</span>
            <button
              type="button"
              className={styles.iconBtn}
              onClick={() => setError(null)}
              aria-label="Dismiss error"
            >
              <X size={16} />
            </button>
          </div>
        )}

        {loading && !quota ? (
          <LoadingState />
        ) : quota ? (
          <>
            {usedPercent >= WARN_PERCENT && (
              <div className={styles.warning} role="status">
                <CircleAlert size={18} aria-hidden="true" />
                <span>
                  Storage is {usedPercent}% full. Delete files you no longer use
                  {quota.trashBytes > 0 ? ` and empty the ${formatBytes(quota.trashBytes)} in Trash` : ""} to make room.
                </span>
              </div>
            )}

            {/* Stats */}
            <div className={styles.statsGrid}>
              <StatCard icon={<HardDrive size={20} />} label="Total storage" value={formatBytes(quota.limitBytes)} />
              <StatCard
                icon={<Sprout size={20} />}
                label="Available space"
                value={formatBytes(quota.availableBytes)}
                hint={`${Math.max(0, 100 - usedPercent)}% free`}
              />
              <StatCard icon={<Database size={20} />} label="Used in Drive" value={formatBytes(quota.driveBytes)} />
              <StatCard icon={<Trash2 size={20} />} label="In Trash" value={formatBytes(quota.trashBytes)} />
            </div>

            {/* Charts */}
            <div className={styles.chartsGrid}>
              <ChartCard title="Storage usage" hint={`${formatBytes(quota.usageBytes)} of ${formatBytes(quota.limitBytes)}`}>
                <div className={styles.donutRow}>
                  <div
                    className={styles.donut}
                    role="img"
                    aria-label={`Storage ${usedPercent} percent used`}
                  >
                    <svg viewBox="0 0 36 36" className={styles.donutSvg} aria-hidden="true">
                      <circle cx="18" cy="18" r="14" pathLength={100} className={styles.donutTrack} />
                      {donut.map((s) => (
                        <circle
                          key={s.id}
                          cx="18"
                          cy="18"
                          r="14"
                          pathLength={100}
                          strokeDasharray={`${s.len} ${100 - s.len}`}
                          strokeDashoffset={-s.start}
                          className={`${styles.segment} ${s.cls}`}
                        />
                      ))}
                    </svg>
                    <span className={styles.donutValue}>
                      {usedPercent}
                      <small>%</small>
                    </span>
                  </div>
                  <ul className={styles.legend}>
                    {donut.map((s) => (
                      <li key={s.id} className={styles.legendItem}>
                        <span className={`${styles.dot} ${s.cls}`} aria-hidden="true" />
                        <span className={styles.legendLabel}>{s.label}</span>
                        <span className={styles.legendValue}>{formatBytes(s.bytes)}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </ChartCard>

              <ChartCard title="Space by content" hint={`${formatBytes(totalContentBytes)} across ${images.length} files`}>
                {bySource.length === 0 ? (
                  <p className={styles.muted}>Nothing to chart yet.</p>
                ) : (
                  <ul className={styles.bars}>
                    {bySource.map((s) => (
                      <li key={s.source} className={styles.barRow}>
                        <div className={styles.barTop}>
                          <span className={styles.barLabel}>{SOURCE_LABELS[s.source]}</span>
                          <span className={styles.barValue}>
                            {formatBytes(s.bytes)} · {s.count}
                          </span>
                        </div>
                        <svg
                          className={styles.barSvg}
                          role="img"
                          aria-label={`${SOURCE_LABELS[s.source]}: ${formatBytes(s.bytes)}`}
                        >
                          <rect width="100%" height="100%" rx="4" className={styles.barTrack} />
                          <rect
                            width={`${Math.max(3, (s.bytes / maxSourceBytes) * 100)}%`}
                            height="100%"
                            rx="4"
                            className={styles.barFill}
                          />
                        </svg>
                      </li>
                    ))}
                  </ul>
                )}
              </ChartCard>

              <ChartCard title="Uploads by month" hint={`Last ${MONTHS} months`}>
                <svg
                  className={styles.columns}
                  viewBox="0 0 240 130"
                  role="img"
                  aria-label="Files uploaded per month"
                >
                  <line x1="0" y1="104" x2="240" y2="104" className={styles.axis} />
                  {byMonth.map((m, i) => {
                    const h = (m.count / maxMonth) * 78;
                    const x = i * 40 + 8;
                    return (
                      <g key={m.key}>
                        <rect
                          x={x}
                          y={104 - h}
                          width="24"
                          height={Math.max(h, m.count > 0 ? 3 : 0)}
                          rx="4"
                          className={styles.column}
                        />
                        <text x={x + 12} y={104 - h - 6} textAnchor="middle" className={styles.axisText}>
                          {m.count}
                        </text>
                        <text x={x + 12} y="120" textAnchor="middle" className={styles.axisText}>
                          {m.label}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </ChartCard>

              <ChartCard title="File types" hint={`${images.length} files in total`}>
                {byKind.length === 0 ? (
                  <p className={styles.muted}>Nothing to chart yet.</p>
                ) : (
                  <>
                    <svg
                      className={styles.stack}
                      role="img"
                      aria-label={byKind.map((k) => `${KIND_LABELS[k.kind]} ${k.count}`).join(", ")}
                    >
                      {byKind.map((k) => (
                        <rect
                          key={k.kind}
                          x={`${k.start}%`}
                          width={`${k.len}%`}
                          height="100%"
                          className={`${styles.stackSeg} ${KIND_CLASS[k.kind]}`}
                        />
                      ))}
                    </svg>
                    <ul className={styles.legend}>
                      {byKind.map((k) => (
                        <li key={k.kind} className={styles.legendItem}>
                          <span className={`${styles.dot} ${KIND_CLASS[k.kind]}`} aria-hidden="true" />
                          <span className={styles.legendLabel}>{KIND_LABELS[k.kind]}</span>
                          <span className={styles.legendValue}>{k.count}</span>
                        </li>
                      ))}
                    </ul>
                  </>
                )}
              </ChartCard>
            </div>

            {/* Library */}
            <div className={styles.library}>
              <div className={styles.libraryHead}>
                <h3 className={styles.sectionTitle}>
                  <Files size={20} aria-hidden="true" />
                  Uploaded Drive content
                  <span className={styles.countPill}>{images.length}</span>
                </h3>
              </div>

              {images.length === 0 ? (
                <div className={styles.empty}>
                  <span className={styles.emptyIcon} aria-hidden="true">
                    <Sprout size={26} />
                  </span>
                  <p className={styles.emptyTitle}>Nothing uploaded yet</p>
                  <p className={styles.hint}>Files you add to courses, blogs and resources show up here.</p>
                </div>
              ) : (
                <>
                  <div className={styles.toolbar}>
                    <div className={styles.search}>
                      <Search size={16} aria-hidden="true" />
                      <input
                        type="search"
                        value={query}
                        onChange={(e) => {
                          setQuery(e.target.value);
                          setPage(1);
                        }}
                        placeholder="Search files"
                        aria-label="Search files"
                        className={styles.searchInput}
                      />
                    </div>

                    <label className={styles.select}>
                      <span className={styles.srOnly}>Sort files</span>
                      <select
                        value={sort}
                        onChange={(e) => {
                          setSort(e.target.value as SortKey);
                          setPage(1);
                        }}
                        className={styles.selectInput}
                      >
                        {SORTS.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.label}
                          </option>
                        ))}
                      </select>
                      <ChevronDown size={16} aria-hidden="true" />
                    </label>

                    <label className={styles.select}>
                      <span className={styles.srOnly}>Rows per page</span>
                      <select
                        value={pageSize}
                        onChange={(event) => {
                          setPageSize(Number(event.target.value));
                          setPage(1);
                        }}
                        className={styles.selectInput}
                      >
                        <option value={10}>10 per page</option>
                        <option value={20}>20 per page</option>
                        <option value={50}>50 per page</option>
                        <option value={ALL_ROWS}>All ({filtered.length})</option>
                      </select>
                      <ChevronDown size={16} aria-hidden="true" />
                    </label>

                    <div className={styles.viewToggle} role="group" aria-label="Layout">
                      <button
                        type="button"
                        aria-pressed={view === "grid"}
                        aria-label="Grid view"
                        className={`${styles.viewBtn} ${view === "grid" ? styles.viewBtnActive : ""}`}
                        onClick={() => setView("grid")}
                      >
                        <LayoutGrid size={16} />
                      </button>
                      <button
                        type="button"
                        aria-pressed={view === "list"}
                        aria-label="List view"
                        className={`${styles.viewBtn} ${view === "list" ? styles.viewBtnActive : ""}`}
                        onClick={() => setView("list")}
                      >
                        <List size={16} />
                      </button>
                    </div>
                  </div>

                  <div className={styles.filters} role="group" aria-label="Filter by content">
                    {sourceChips.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        aria-pressed={sourceFilter === c.id}
                        className={`${styles.chip} ${sourceFilter === c.id ? styles.chipActive : ""}`}
                        onClick={() => {
                          setSourceFilter(c.id);
                          setPage(1);
                        }}
                      >
                        {c.label}
                        <span className={styles.chipCount}>{c.count}</span>
                      </button>
                    ))}
                  </div>

                  <div className={styles.selectBar}>
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={allSelected}
                      className={`${styles.check} ${allSelected ? styles.checkOn : ""}`}
                      onClick={toggleAll}
                      disabled={filtered.length === 0}
                    >
                      <span className={styles.box} aria-hidden="true">
                        {allSelected && <Check size={14} />}
                      </span>
                      Select all ({filtered.length})
                    </button>

                    {selected.size > 0 && (
                      <div className={styles.bulk}>
                        <span className={styles.bulkCount}>{selected.size} selected</span>
                        <button
                          type="button"
                          className={styles.textBtn}
                          onClick={() => setSelected(new Set())}
                        >
                          Clear
                        </button>
                        <button
                          type="button"
                          className={styles.dangerBtn}
                          onClick={() => setConfirmTargets(images.filter((i) => selected.has(keyOf(i))))}
                        >
                          <Trash2 size={15} aria-hidden="true" />
                          Delete selected
                        </button>
                      </div>
                    )}
                  </div>

                  {filtered.length === 0 ? (
                    <div className={styles.empty}>
                      <span className={styles.emptyIcon} aria-hidden="true">
                        <Search size={24} />
                      </span>
                      <p className={styles.emptyTitle}>No matching files</p>
                      <p className={styles.hint}>Try a different search or filter.</p>
                    </div>
                  ) : (
                    <>
                      <ul className={`${styles.items} ${view === "list" ? styles.listView : ""}`}>
                        {shown.map((img) => {
                          const key = keyOf(img);
                          const kind = kindOf(img);
                          const isSelected = selected.has(key);
                          const title = titleOf(img);
                          return (
                            <li key={key} className={`${styles.item} ${isSelected ? styles.itemSelected : ""}`}>
                              <div className={styles.media}>
                                {img.imageUrl ? (
                                  <img
                                    src={img.imageUrl}
                                    alt={img.altText || title}
                                    width={400}
                                    height={225}
                                    loading="lazy"
                                    decoding="async"
                                    className={styles.thumb}
                                  />
                                ) : (
                                  <span className={`${styles.placeholder} ${KIND_CLASS[kind]}`}>
                                    <KindIcon kind={kind} />
                                    <span>{KIND_LABELS[kind]}</span>
                                  </span>
                                )}
                                <button
                                  type="button"
                                  role="checkbox"
                                  aria-checked={isSelected}
                                  aria-label={`Select ${title}`}
                                  className={`${styles.pick} ${isSelected ? styles.pickOn : ""}`}
                                  onClick={() => toggle(key)}
                                >
                                  {isSelected && <Check size={14} />}
                                </button>
                                <span className={styles.badge}>{SOURCE_LABELS[sourceOf(img)]}</span>
                              </div>

                              <div className={styles.meta}>
                                <span className={styles.itemTitle} title={title}>
                                  {title}
                                </span>
                                {img.fileName && <span className={styles.hint}>{img.fileName}</span>}
                                <span className={styles.hint}>
                                  {formatBytes(img.sizeBytes || 0)}
                                  {img.mimeType ? ` · ${img.mimeType}` : ""}
                                </span>
                                <span className={styles.hint}>
                                  Uploaded {dateOf(img).toLocaleDateString()} · ID {img.driveFileId.slice(0, 8)}…
                                </span>

                                <div className={styles.actions}>
                                  <button
                                    type="button"
                                    className={styles.iconBtn}
                                    onClick={() => handleCopy(img)}
                                    aria-label={img.imageUrl ? `Copy link for ${title}` : `Copy Drive ID for ${title}`}
                                  >
                                    {copiedKey === key ? <Check size={16} /> : <Copy size={16} />}
                                  </button>
                                  {img.imageUrl && (
                                    <a
                                      href={img.imageUrl}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className={styles.iconBtn}
                                      aria-label={`Open ${title} in a new tab`}
                                    >
                                      <ExternalLink size={16} />
                                    </a>
                                  )}
                                  <button
                                    type="button"
                                    className={`${styles.iconBtn} ${styles.deleteBtn}`}
                                    onClick={() => setConfirmTargets([img])}
                                    aria-label={`Delete ${title}`}
                                  >
                                    <Trash2 size={16} />
                                  </button>
                                </div>
                              </div>
                            </li>
                          );
                        })}
                      </ul>

                      <div className={styles.more}>
                        <span className={styles.hint} aria-live="polite">
                          Showing {rangeStart}–{rangeEnd} of {filtered.length}
                        </span>
                        {pageSize !== ALL_ROWS && totalPages > 1 && (
                          <nav className={styles.pagination} aria-label="Drive file pages">
                            <button
                              type="button"
                              className={styles.pageBtn}
                              disabled={safePage === 1}
                              onClick={() => setPage(safePage - 1)}
                              aria-label="Previous page"
                            >
                              <ChevronLeft size={16} />
                            </button>
                            <span className={styles.pageInfo}>Page {safePage} of {totalPages}</span>
                            <button
                              type="button"
                              className={styles.pageBtn}
                              disabled={safePage === totalPages}
                              onClick={() => setPage(safePage + 1)}
                              aria-label="Next page"
                            >
                              <ChevronRight size={16} />
                            </button>
                          </nav>
                        )}
                      </div>
                    </>
                  )}
                </>
              )}
            </div>
          </>
        ) : null}
      </div>

      <ConfirmModal
        open={confirmTargets.length > 0}
        title={confirmTargets.length > 1 ? "Delete Google Drive files" : "Delete Google Drive file"}
        message={deleteMessage}
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setConfirmTargets([])}
      />
    </section>
  );
}