"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
  type ReactNode,
} from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowDownToLine,
  BarChart3,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Eye,
  FileDown,
  FileText,
  FolderTree,
  Heart,
  Info,
  LayoutGrid,
  Leaf,
  Library,
  Link2,
  Pause,
  Pencil,
  Play,
  PlayCircle,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Sprout,
  Table2,
  Trash2,
  Upload,
  X,
  type LucideIcon,
} from "lucide-react";
import styles from "./AdminFreeResources.module.css";
import ConfirmModal from "@/components/ConfirmModal/ConfirmModal";
import PdfResourceBuilder, {
  Donut,
  slugify,
} from "@/components/admin/PdfResourceBuilder/index";
import { compressResourceImage } from "@/lib/resource-image-compression";
import { compressPdf } from "@/lib/pdf-compression";

/* ---------- Types ---------- */
type Section = "overview" | "resources" | "create" | "categories";
type CreateMode = "choose" | "manual" | "pdf";
type UploadKind = "file" | "thumbnail";
type UploadPhase = "compressing" | "uploading";
type UploadResult = Record<string, string | number | boolean>;
type Category = {
  id: string;
  name: string;
  slug: string;
  isActive: boolean;
  _count?: { resources: number };
};
type Counts = { views: number; downloads: number; likes: number };
type Metric = keyof Counts;
type Day = Counts & { date: string };
type Ranked = { id: string; title: string; slug?: string };
type Analytics = {
  summary: Counts & {
    total: number;
    published: number;
    drafts: number;
    pdfs: number;
    videos: number;
  };
  identityBreakdown: { guests: Counts; students: Counts };
  engagement: Day[];
  popular: Array<Ranked & { viewCount: number }>;
  downloaded: Array<Ranked & { downloadCount: number }>;
  liked: Array<Ranked & { likeCount: number }>;
  categories: Array<
    Counts & { id: string; name: string; resourceCount: number }
  >;
};
type ResourceForm = {
  title: string;
  slug: string;
  subtitle: string;
  shortDescription: string;
  detailedDescription: string;
  categoryId: string;
  resourceType: string;
  author: string;
  benefits: string;
  usageInstructions: string;
  tags: string;
  fileDriveId: string;
  thumbnailDriveId: string;
  thumbnailUrl: string;
  videoUrl: string;
  videoSource: string;
  originalFileName: string;
  mimeType: string;
  fileSize: string;
  pageCount: string;
  durationSeconds: string;
  isDownloadable: boolean;
  isFeatured: boolean;
  status: string;
  displayOrder: string;
  metaTitle: string;
  metaDescription: string;
  primaryKeyword: string;
  secondaryKeywords: string;
  imageAltText: string;
  ogTitle: string;
  ogDescription: string;
  canonicalUrl: string;
  isIndexable: boolean;
};
type ListKey = "benefits" | "tags" | "secondaryKeywords";
type NumberKey = "pageCount" | "durationSeconds" | "displayOrder";
type Resource = Omit<
  ResourceForm,
  ListKey | NumberKey | (typeof NULLABLE)[number] | "videoSource"
> &
  Record<(typeof NULLABLE)[number] | "videoSource", string | null> &
  Record<ListKey, string[]> & {
    id: string;
    category: { id: string; name: string };
    pageCount: number | null;
    durationSeconds: number | null;
    displayOrder: number;
    viewCount: number;
    downloadCount: number;
    likeCount: number;
    createdAt: string;
    updatedAt: string;
  };
type TextKey = {
  [K in keyof ResourceForm]: ResourceForm[K] extends string ? K : never;
}[keyof ResourceForm];
type FlagKey = {
  [K in keyof ResourceForm]: ResourceForm[K] extends boolean ? K : never;
}[keyof ResourceForm];
type FieldEvent = ChangeEvent<
  HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
>;

/* ---------- Constants ---------- */
const API = "/api/admin/free-resources";
const blankForm: ResourceForm = {
  title: "",
  slug: "",
  subtitle: "",
  shortDescription: "",
  detailedDescription: "",
  categoryId: "",
  resourceType: "PDF",
  author: "",
  benefits: "",
  usageInstructions: "",
  tags: "",
  fileDriveId: "",
  thumbnailDriveId: "",
  thumbnailUrl: "",
  videoUrl: "",
  videoSource: "DRIVE",
  originalFileName: "",
  mimeType: "",
  fileSize: "",
  pageCount: "",
  durationSeconds: "",
  isDownloadable: true,
  isFeatured: false,
  status: "DRAFT",
  displayOrder: "0",
  metaTitle: "",
  metaDescription: "",
  primaryKeyword: "",
  secondaryKeywords: "",
  imageAltText: "",
  ogTitle: "",
  ogDescription: "",
  canonicalUrl: "",
  isIndexable: true,
};
const blankCategory = {
  name: "",
  slug: "",
  description: "",
  displayOrder: "0",
};
const KINDS = ["PDF", "VIDEO", "WORKBOOK", "WORKSHEET", "EBOOK"];
/** Optional text fields that are sent as null when empty. */
const NULLABLE = [
  "subtitle",
  "fileSize",
  "author",
  "usageInstructions",
  "thumbnailDriveId",
  "thumbnailUrl",
  "fileDriveId",
  "videoUrl",
  "originalFileName",
  "mimeType",
  "metaTitle",
  "metaDescription",
  "primaryKeyword",
  "imageAltText",
  "ogTitle",
  "ogDescription",
  "canonicalUrl",
] as const;
const QUICK: ReadonlyArray<{
  key: keyof Analytics["summary"];
  label: string;
  status: string;
  type: string;
  Icon: LucideIcon;
}> = [
  { key: "total", label: "All resources", status: "", type: "", Icon: Library },
  {
    key: "published",
    label: "Published",
    status: "PUBLISHED",
    type: "",
    Icon: Check,
  },
  { key: "drafts", label: "Drafts", status: "DRAFT", type: "", Icon: Pencil },
  { key: "pdfs", label: "PDFs", status: "", type: "PDF", Icon: BookOpen },
  {
    key: "videos",
    label: "Videos",
    status: "",
    type: "VIDEO",
    Icon: PlayCircle,
  },
];
const METRICS: ReadonlyArray<{ key: Metric; label: string; Icon: LucideIcon }> =
  [
    { key: "views", label: "Views", Icon: Eye },
    { key: "downloads", label: "Downloads", Icon: ArrowDownToLine },
    { key: "likes", label: "Likes", Icon: Heart },
  ];
const TABS: ReadonlyArray<[Section, string, LucideIcon]> = [
  ["resources", "Resources", Library],
  ["create", "Add", Plus],
  ["overview", "Analytics", BarChart3],
  ["categories", "Categories", FolderTree],
];
const UPLOAD_STEPS: ReadonlyArray<[string, LucideIcon]> = [
  ["Content", FileText],
  ["SEO", Search],
  ["Preview", Eye],
  ["Publish", Check],
];
const SORTS = {
  order: { label: "Default order", compare: () => 0 },
  title: {
    label: "Title A to Z",
    compare: (a: Resource, b: Resource) => a.title.localeCompare(b.title),
  },
  recent: {
    label: "Recently updated",
    compare: (a: Resource, b: Resource) =>
      b.updatedAt.localeCompare(a.updatedAt),
  },
  views: {
    label: "Most viewed",
    compare: (a: Resource, b: Resource) => b.viewCount - a.viewCount,
  },
};

/* ---------- Helpers ---------- */
const splitList = (text: string, separator: string) =>
  text
    .split(separator)
    .map((item) => item.trim())
    .filter(Boolean);
const formatDate = (value: string) => new Date(value).toLocaleDateString();
const cx = (...names: Array<string | false | undefined>) =>
  names.filter(Boolean).join(" ");

function UploadTask({
  kind,
  phase,
  progress,
}: {
  kind: UploadKind;
  phase: UploadPhase;
  progress: number;
}) {
  const isPdf = kind === "file";
  const message =
    phase === "compressing"
      ? isPdf
        ? "Optimizing PDF before upload…"
        : "Optimizing thumbnail…"
      : `Uploading ${isPdf ? "file" : "thumbnail"} to Google Drive…`;

  return (
    <div
      className={styles.uploadTask}
      role="status"
      aria-live="polite"
      aria-busy="true"
    >
      <span className={styles.uploadSkeleton} aria-hidden="true">
        <span />
        <span />
        <span />
      </span>
      <span>{message}</span>
      {phase === "uploading" && (
        <progress
          max={100}
          {...(progress > 0 ? { value: progress } : {})}
          aria-label={`${message}${progress > 0 ? ` ${progress}%` : ""}`}
        />
      )}
    </div>
  );
}
const publicHref = (slug: string) =>
  `/free-resources/${encodeURIComponent(slug)}`;
const jsonInit = (method: string, body: unknown): RequestInit => ({
  method,
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
});
const readJson = async <T,>(response: Response) =>
  (await response.json().catch(() => ({}))) as T & { error?: string };

/** Downloads rows as CSV. Leading formula characters are neutralised for spreadsheets. */
function downloadCsv(name: string, rows: Array<Array<string | number>>) {
  const cell = (value: string | number) => {
    const text = String(value);
    return `"${(/^[=+\-@]/.test(text) ? `'${text}` : text).replace(/"/g, '""')}"`;
  };
  const url = URL.createObjectURL(
    new Blob([rows.map((r) => r.map(cell).join(",")).join("\n")], {
      type: "text/csv",
    }),
  );
  Object.assign(document.createElement("a"), {
    href: url,
    download: name,
  }).click();
  URL.revokeObjectURL(url);
}

const mimeFor = (file: File, kind: UploadKind) => {
  const name = file.name.toLowerCase();
  if (kind === "file")
    return name.endsWith(".pdf")
      ? "application/pdf"
      : file.type || "application/octet-stream";
  return (
    file.type ||
    (name.endsWith(".png")
      ? "image/png"
      : /\.jpe?g$/.test(name)
        ? "image/jpeg"
        : "image/webp")
  );
};

function sendChunk(
  uploadId: string,
  chunk: Blob,
  offset: number,
  total: number,
  onProgress: (progress: number) => void,
) {
  return new Promise<UploadResult>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PATCH", `${API}/upload/${uploadId}`);
    xhr.setRequestHeader("Content-Type", "application/octet-stream");
    xhr.setRequestHeader(
      "Content-Range",
      `bytes ${offset}-${offset + chunk.size - 1}/${total}`,
    );
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable)
        onProgress(Math.round(((offset + event.loaded) / total) * 100));
    };
    xhr.onerror = () => reject(new Error("Upload network error."));
    xhr.onload = () => {
      let result: UploadResult & { error?: string };
      try {
        result = JSON.parse(xhr.responseText || "{}");
      } catch {
        result = {};
      }
      if (xhr.status < 200 || xhr.status >= 300)
        reject(new Error(String(result.error || "Upload failed.")));
      else resolve(result);
    };
    xhr.send(chunk);
  });
}

async function uploadFile(
  file: File,
  kind: UploadKind,
  type: string,
  onProgress: (progress: number) => void,
): Promise<UploadResult> {
  if (kind === "file" && type !== "VIDEO") {
    onProgress(5);
    const body = new FormData();
    body.set("file", file);
    body.set("kind", "file");
    body.set("resourceType", type);
    const response = await fetch(`${API}/upload-direct`, {
      method: "POST",
      body,
    });
    const result = await readJson<UploadResult>(response);
    if (!response.ok)
      throw new Error(String(result.error || "Could not upload the PDF."));
    onProgress(100);
    return result;
  }
  const start = await fetch(
    `${API}/upload`,
    jsonInit("POST", {
      fileName: file.name,
      mimeType: mimeFor(file, kind),
      totalBytes: file.size,
      kind,
      resourceType: type,
    }),
  );
  const session = await readJson<{ uploadId?: string; chunkBytes?: number }>(
    start,
  );
  const uploadId = session.uploadId;
  if (!start.ok || !uploadId)
    throw new Error(session.error || "Could not begin the Drive upload.");
  const chunkSize = session.chunkBytes || 8 * 1024 * 1024;
  try {
    for (let offset = 0; offset < file.size; ) {
      const end = Math.min(file.size, offset + chunkSize);
      const data = await sendChunk(
        uploadId,
        file.slice(offset, end),
        offset,
        file.size,
        onProgress,
      );
      if (data.complete === true || data.complete === "true") {
        onProgress(100);
        return data;
      }
      offset = Number(data.uploadedBytes) || end;
    }
    throw new Error("Drive upload ended without a completed file response.");
  } catch (error) {
    await fetch(`${API}/upload/${uploadId}`, { method: "DELETE" }).catch(
      () => undefined,
    );
    throw error;
  }
}

const toForm = (item: Resource) =>
  Object.fromEntries(
    Object.entries(blankForm).map(([key, fallback]) => {
      const value = item[key as keyof ResourceForm];
      if (Array.isArray(value))
        return [key, value.join(key === "benefits" ? "\n" : ", ")];
      if (typeof fallback === "boolean") return [key, value];
      return [key, value == null || value === "" ? fallback : String(value)];
    }),
  ) as ResourceForm;

/** Runs an async loader after mount or when it changes. */
function useDeferred(task: () => Promise<unknown>) {
  useEffect(() => {
    const timer = window.setTimeout(() => void task(), 0);
    return () => window.clearTimeout(timer);
  }, [task]);
}

/* ---------- Small presentational pieces ---------- */
function Field({
  label,
  full,
  inline,
  children,
}: {
  label: string;
  full?: boolean;
  inline?: boolean;
  children: ReactNode;
}) {
  return (
    <label
      className={cx(styles.field, full && styles.full, inline && styles.check)}
    >
      {inline && children}
      <span>{label}</span>
      {!inline && children}
    </label>
  );
}

function Banner({
  kind,
  message,
  onClose,
}: {
  kind: "success" | "error";
  message: string;
  onClose: () => void;
}) {
  const Icon = kind === "success" ? Check : Info;
  return (
    <p
      className={cx(styles.banner, styles[kind])}
      role={kind === "error" ? "alert" : "status"}
    >
      <Icon size={18} />
      <span>{message}</span>
      <button type="button" onClick={onClose} aria-label="Dismiss">
        <X size={16} />
      </button>
    </p>
  );
}

/** Interactive SVG area chart. Tap or hover a day to read its value. */
function TrendChart({ days, metric }: { days: Day[]; metric: Metric }) {
  const [active, setActive] = useState<number | null>(null);
  const max = Math.max(1, ...days.map((d) => d[metric]));
  const total = days.reduce((sum, d) => sum + d[metric], 0);
  const step = 560 / Math.max(1, days.length - 1);
  const x = (i: number) => (days.length === 1 ? 320 : 40 + i * step);
  const y = (value: number) => 190 - (value / max) * 170;
  const line = days
    .map((d, i) => `${i ? "L" : "M"}${x(i)} ${y(d[metric])}`)
    .join(" ");
  const shown = days[active ?? days.length - 1] ?? days[days.length - 1];
  return (
    <>
      <div className={styles.readout} aria-live="polite">
        <span>
          <strong>{shown[metric]}</strong> on {shown.date}
        </span>
        <span>
          <strong>{total}</strong> in period
        </span>
        <span>
          <strong>{(total / days.length).toFixed(1)}</strong> per day
        </span>
        <span>
          <strong>{max}</strong> peak
        </span>
      </div>
      <svg
        className={styles.trend}
        data-metric={metric}
        viewBox="0 0 620 220"
        role="group"
        aria-label={`Daily ${metric}`}
      >
        <defs>
          <linearGradient id="trend-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" className={styles.fillTop} />
            <stop offset="1" className={styles.fillBottom} />
          </linearGradient>
        </defs>
        {[0, 0.5, 1].map((t) => (
          <g key={t}>
            <path className={styles.gridLine} d={`M40 ${y(max * t)}H600`} />
            <text className={styles.axis} x="4" y={y(max * t) + 4}>
              {Math.round(max * t)}
            </text>
          </g>
        ))}
        <path
          fill="url(#trend-fill)"
          d={`${line} L${x(days.length - 1)} 190 L${x(0)} 190Z`}
        />
        <path className={styles.trendLine} pathLength={1} d={line} />
        {days.map((d, i) => (
          <circle
            key={d.date}
            className={styles.point}
            cx={x(i)}
            cy={y(d[metric])}
            r={active === i ? 7 : days.length > 45 ? 2 : 4}
            tabIndex={0}
            onPointerEnter={() => setActive(i)}
            onFocus={() => setActive(i)}
            onClick={() => setActive(i)}
          >
            <title>{`${d.date}: ${d[metric]}`}</title>
          </circle>
        ))}
        <text className={styles.axis} x="40" y="212">
          {days[0].date}
        </text>
        <text className={cx(styles.axis, styles.axisEnd)} x="600" y="212">
          {days[days.length - 1].date}
        </text>
      </svg>
    </>
  );
}

function CategoryChart({
  rows,
  metric,
}: {
  rows: Analytics["categories"];
  metric: Metric;
}) {
  const max = Math.max(1, ...rows.map((r) => r[metric]));
  return (
    <div className={styles.bars}>
      {[...rows]
        .sort((a, b) => b[metric] - a[metric])
        .map((r) => (
          <div key={r.id}>
            <span>
              {r.name} ({r.resourceCount})
            </span>
            <svg
              viewBox="0 0 100 8"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <rect className={styles.barTrack} width="100" height="8" />
              <rect
                className={styles.barFill}
                width={(r[metric] / max) * 100}
                height="8"
              />
            </svg>
            <strong>{r[metric]}</strong>
          </div>
        ))}
    </div>
  );
}

/* ---------- Nature scenery (decorative, generated vector landscape) ---------- */
const n = (value: number) => Math.round(value * 10) / 10;
/** Layered sine noise gives an uneven, natural looking ridge line. */
const ridge = (base: number, height: number, seed: number) => {
  const points = Array.from({ length: 121 }, (_, i) => {
    const peak =
      Math.abs(Math.sin(i * 0.071 + seed)) * 0.65 +
      Math.abs(Math.sin(i * 0.19 + seed * 2.3)) * 0.25 +
      Math.sin(i * 1.7 + seed) * 0.035;
    return `L${i * 10} ${n(base - peak * height)}`;
  });
  return `M0 320${points.join("")}L1200 320Z`;
};
/** A conifer built from irregular branch tiers. */
const pine = (x: number, base: number, height: number) => {
  const tiers = Array.from({ length: 10 }, (_, i) => {
    const t = (i + 1) / 10;
    return {
      w: height * 0.2 * t * (1 + 0.22 * Math.sin(i * 5 + x)),
      y: base - height + height * 0.93 * t,
    };
  });
  const right = tiers.map(
    (p) =>
      `L${n(x + p.w)} ${n(p.y)}L${n(x + p.w * 0.3)} ${n(p.y - height * 0.03)}`,
  );
  const left = [...tiers]
    .reverse()
    .map(
      (p) =>
        `L${n(x - p.w * 0.3)} ${n(p.y - height * 0.03)}L${n(x - p.w)} ${n(p.y)}`,
    );
  return `M${x} ${n(base - height)}${right.join("")}L${x + 2} ${base}H${x - 2}${left.join("")}Z`;
};
const forest = (from: number, count: number, base: number) =>
  Array.from({ length: count }, (_, i) =>
    pine(
      from + i * 17,
      base + (i % 3) * 3,
      45 + Math.abs(Math.sin(i * 2.7 + from)) * 62,
    ),
  ).join("");
const FAR = ridge(235, 150, 1.4);
const MID = ridge(265, 105, 4.1);
const NEAR = ridge(300, 70, 2.6);
const TREES = forest(0, 16, 312) + forest(850, 21, 312);

function SkyScene() {
  return (
    <svg
      className={styles.sky}
      viewBox="0 0 1200 320"
      preserveAspectRatio="xMidYMax slice"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id="sky-fill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" className={styles.skyTop} />
          <stop offset="1" className={styles.skyBottom} />
        </linearGradient>
        <radialGradient id="sun-fill">
          <stop offset="0" className={styles.sunCore} />
          <stop offset="0.3" className={styles.sunMid} />
          <stop offset="1" className={styles.sunEdge} />
        </radialGradient>
        <linearGradient id="mist-fill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" className={styles.mistEdge} />
          <stop offset="0.5" className={styles.mistCore} />
          <stop offset="1" className={styles.mistEdge} />
        </linearGradient>
      </defs>
      <rect width="1200" height="320" fill="url(#sky-fill)" />
      <circle
        className={styles.breathe}
        cx="850"
        cy="105"
        r="120"
        fill="url(#sun-fill)"
      />
      <path className={styles.ridgeFar} d={FAR} />
      <rect
        className={styles.drift}
        x="-100"
        y="165"
        width="1400"
        height="55"
        fill="url(#mist-fill)"
      />
      <path className={styles.ridgeMid} d={MID} />
      <rect
        className={styles.driftBack}
        x="-100"
        y="220"
        width="1400"
        height="50"
        fill="url(#mist-fill)"
      />
      <path className={styles.ridgeNear} d={NEAR} />
      <path className={styles.forest} d={TREES} />
      <path
        className={styles.birds}
        d="M700 70q8-7 14 0q6-7 14 0M748 94q6-5 10 0q4-5 10 0M666 98q5-4 8 0q3-4 8 0"
      />
      <g transform="translate(780 282)">
        {[46, 70, 96].map((r) => (
          <circle key={r} className={styles.ring} cy="-48" r={r} />
        ))}
        <path
          className={styles.figure}
          d="M-8-74C-20-70-24-62-27-48L-34-28L-55-13C-62-9-61-4-53-4C-64-2-68 7-48 8C-20 13 20 13 48 8C68 7 64-2 53-4C61-4 62-9 55-13L34-28L27-48C24-62 20-70 8-74L6-80C11-83 13-89 11-95C10-99 7-101 4-101C6-109-6-109-4-101C-9-100-12-95-11-90C-11-85-9-82-6-80Z"
        />
      </g>
    </svg>
  );
}

const WAVES = [40, 62, 88, 118, 152];
const REEDS = [18, 34, 47, 66, 82, 1118, 1134, 1151, 1168, 1183];

function LakeScene() {
  return (
    <svg
      className={styles.lake}
      viewBox="0 0 1200 180"
      preserveAspectRatio="xMidYMax slice"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id="water-fill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" className={styles.waterTop} />
          <stop offset="1" className={styles.waterBottom} />
        </linearGradient>
      </defs>
      <path
        className={styles.ridgeFar}
        d="M0 46L90 20 150 34 240 8 330 38 420 26 520 44 640 18 730 36 830 6 930 40 1040 22 1200 44Z"
      />
      <rect y="44" width="1200" height="136" fill="url(#water-fill)" />
      {WAVES.map((y, row) => (
        <path
          key={y}
          className={cx(styles.ripple, row % 2 === 1 && styles.rippleBack)}
          d={`M-200 ${y}${"q30 -3 60 0t60 0m70 0q20 -2 40 0m50 0".repeat(6)}`}
        />
      ))}
      {[300, 880].map((cxValue) => (
        <g key={cxValue}>
          {[14, 30, 48].map((r) => (
            <ellipse
              key={r}
              className={styles.waterRing}
              cx={cxValue}
              cy="112"
              rx={r}
              ry={r / 5}
            />
          ))}
        </g>
      ))}
      {REEDS.map((x, i) => (
        <path
          key={x}
          className={cx(styles.reed, i % 2 === 1 && styles.reedLate)}
          d={`M${x} 180Q${x - 6} 130 ${x + (i % 3) * 7 - 6} ${70 + (i % 4) * 17}`}
        />
      ))}
    </svg>
  );
}

/* ---------- Component ---------- */
export default function AdminFreeResources({
  initialSubtab = "list",
}: { initialSubtab?: string } = {}) {
  const [section, setSection] = useState<Section>(
    initialSubtab === "categories" || initialSubtab === "overview"
      ? initialSubtab
      : initialSubtab.startsWith("create")
        ? "create"
        : "resources",
  );
  const [range, setRange] = useState("30d");
  const [metric, setMetric] = useState<Metric>("views");
  const [analytics, setAnalytics] = useState<Analytics | null>(null);
  const [resources, setResources] = useState<Resource[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [sort, setSort] = useState<keyof typeof SORTS>("order");
  const [view, setView] = useState<"table" | "grid">("table");
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [selected, setSelected] = useState<string[]>([]);
  const [editing, setEditing] = useState<Resource | null>(null);
  const [createMode, setCreateMode] = useState<CreateMode>("choose");
  const [form, setForm] = useState(blankForm);
  const [uploadStep, setUploadStep] = useState(0);
  const formStepRef = useRef<HTMLDivElement>(null);
  const [categoryForm, setCategoryForm] = useState(blankCategory);
  const [saving, setSaving] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [uploading, setUploading] = useState("");
  const [uploadPhase, setUploadPhase] = useState<UploadPhase>("uploading");
  const [progress, setProgress] = useState(0);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [deleteResource, setDeleteResource] = useState<Resource | null>(null);
  const [bulkDeleteTargets, setBulkDeleteTargets] = useState<string[] | null>(
    null,
  );
  const [deleteCategoryTarget, setDeleteCategoryTarget] =
    useState<Category | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [calm, setCalm] = useState(false);

  const isFormOpen =
    editing !== null || (section === "create" && createMode === "manual");
  const isVideo = form.resourceType === "VIDEO";
  const activeCategories = categories.filter((c) => c.isActive);
  const allSelected =
    resources.length > 0 &&
    resources.every((item) => selected.includes(item.id));
  const sorted = [...resources].sort(SORTS[sort].compare);
  const readiness =
    [
      form.title,
      form.slug,
      form.categoryId,
      form.shortDescription,
      form.detailedDescription,
      isVideo ? form.videoUrl || form.fileDriveId : form.fileDriveId,
      form.thumbnailUrl,
      form.tags,
      form.metaTitle,
      form.metaDescription,
    ].filter(Boolean).length * 10;

  const loadCategories = useCallback(async () => {
    const response = await fetch(`${API}/categories`, { cache: "no-store" });
    if (response.ok)
      setCategories(
        ((await response.json()) as { categories: Category[] }).categories,
      );
  }, []);
  const loadResources = useCallback(async () => {
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: "15",
        ...(search && { q: search }),
        ...(statusFilter && { status: statusFilter }),
        ...(typeFilter && { type: typeFilter }),
      });
      const response = await fetch(`${API}?${params}`, { cache: "no-store" });
      if (!response.ok) throw new Error("Could not load resources.");
      const data = (await response.json()) as {
        resources: Resource[];
        total: number;
        pages: number;
      };
      setResources(data.resources);
      setTotal(data.total);
      setPages(Math.max(1, data.pages));
    } catch (reason) {
      setError(
        reason instanceof Error ? reason.message : "Could not load resources.",
      );
    }
  }, [page, search, statusFilter, typeFilter]);
  const loadAnalytics = useCallback(async () => {
    const response = await fetch(`${API}/analytics?range=${range}`, {
      cache: "no-store",
    });
    if (response.ok) setAnalytics((await response.json()) as Analytics);
  }, [range]);

  useDeferred(loadResources);
  useDeferred(loadAnalytics);
  useDeferred(loadCategories);

  /** Any filter or page change starts with a clean selection. */
  const refine = useCallback((apply: () => void, nextPage = 1) => {
    apply();
    setPage(nextPage);
    setSelected([]);
  }, []);
  useEffect(() => {
    if (query === search) return;
    const timer = window.setTimeout(() => refine(() => setSearch(query)), 300);
    return () => window.clearTimeout(timer);
  }, [query, search, refine]);

  const reload = () => Promise.all([loadResources(), loadAnalytics()]);
  const refresh = async () => {
    setRefreshing(true);
    try {
      await Promise.all([reload(), loadCategories()]);
    } finally {
      setRefreshing(false);
    }
  };

  const update = <K extends keyof ResourceForm>(
    key: K,
    value: ResourceForm[K],
  ) => setForm((current) => ({ ...current, [key]: value }));
  const text = (key: TextKey) => ({
    value: form[key],
    onChange: (event: FieldEvent) => update(key, event.target.value),
  });
  const flag = (key: FlagKey) => ({
    checked: form[key],
    onChange: (event: ChangeEvent<HTMLInputElement>) =>
      update(key, event.target.checked),
  });

  const goTo = (next: Section) => {
    setSection(next);
    setCreateMode("choose");
    setEditing(null);
    setForm(blankForm);
    setUploadStep(0);
  };
  const openForm = (item: Resource | null) => {
    setEditing(item);
    setSection(item ? "resources" : "create");
    setCreateMode("manual");
    setUploadStep(0);
    setError("");
    setNotice("");
    setForm(
      item
        ? toForm(item)
        : { ...blankForm, categoryId: activeCategories[0]?.id || "" },
    );
  };
  const autoFillSeo = () =>
    setForm((f) => ({
      ...f,
      metaTitle: f.metaTitle || f.title,
      metaDescription: f.metaDescription || f.shortDescription,
      ogTitle: f.ogTitle || f.title,
      ogDescription: f.ogDescription || f.shortDescription,
      imageAltText: f.imageAltText || f.title,
    }));

  const upload = async (
    event: ChangeEvent<HTMLInputElement>,
    kind: UploadKind,
  ) => {
    const input = event.target;
    const source = input.files?.[0];
    if (!source) return;
    setUploading(kind);
    setProgress(0);
    setUploadPhase(
      kind === "thumbnail" || (kind === "file" && form.resourceType !== "VIDEO")
        ? "compressing"
        : "uploading",
    );
    setError("");
    try {
      let file = source;
      let pdfCompression: Awaited<ReturnType<typeof compressPdf>> | null = null;
      if (kind === "thumbnail") {
        file = await compressResourceImage(source);
      } else if (kind === "file" && form.resourceType !== "VIDEO") {
        pdfCompression = await compressPdf(source);
        file = pdfCompression.file;
      }
      setUploadPhase("uploading");
      const data = await uploadFile(file, kind, form.resourceType, setProgress);
      setForm((current) =>
        kind === "thumbnail"
          ? {
              ...current,
              thumbnailDriveId: String(data.driveFileId),
              thumbnailUrl: String(data.url),
              imageAltText: current.imageAltText || current.title,
            }
          : {
              ...current,
              fileDriveId: String(data.driveFileId),
              originalFileName: String(data.fileName),
              mimeType: String(data.mimeType),
              fileSize: String(data.fileSize),
            },
      );
      const pdfNotice =
        pdfCompression?.compressed
          ? `PDF optimized from ${Math.ceil(source.size / 1024)} KB to ${Math.ceil(file.size / 1024)} KB.`
          : pdfCompression?.skipped
            ? "PDF exceeds the browser optimization limit; the original was uploaded."
            : pdfCompression
              ? "PDF was already compact; the original was retained."
              : "";
      setNotice([
        pdfNotice,
        `${kind === "thumbnail" ? "Thumbnail" : "Resource file"} uploaded to Google Drive.`,
      ].filter(Boolean).join(" "));
    } catch (reason) {
      setError(
        reason instanceof Error ? reason.message : "File upload failed.",
      );
    } finally {
      setUploading("");
      setUploadPhase("uploading");
      input.value = "";
    }
  };

  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setNotice("");
    if (uploadStep < UPLOAD_STEPS.length - 1) {
      setUploadStep((current) => current + 1);
      formStepRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }
    if (!isVideo && !form.fileDriveId) {
      setError("Upload the PDF/resource file before saving it.");
      return;
    }
    setSaving(true);
    const body = {
      ...form,
      ...Object.fromEntries(NULLABLE.map((key) => [key, form[key] || null])),
      isDownloadable: isVideo ? false : form.isDownloadable,
      benefits: splitList(form.benefits, "\n"),
      tags: splitList(form.tags, ","),
      secondaryKeywords: splitList(form.secondaryKeywords, ","),
      pageCount: form.pageCount ? Number(form.pageCount) : null,
      durationSeconds: form.durationSeconds
        ? Number(form.durationSeconds)
        : null,
      displayOrder: Number(form.displayOrder) || 0,
    };
    try {
      const response = await fetch(
        editing ? `${API}/${editing.id}` : API,
        jsonInit(editing ? "PATCH" : "POST", body),
      );
      const data = await readJson<object>(response);
      if (!response.ok)
        throw new Error(data.error || "Resource could not be saved.");
      setNotice(editing ? "Resource updated." : "Resource created.");
      goTo("resources");
      await reload();
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : "Resource could not be saved.",
      );
    } finally {
      setSaving(false);
    }
  };

  /** Seeds the PDF builder with whatever is already typed, then switches to it. */
  const openPdfBuilder = () => {
    window.sessionStorage.setItem(
      "free_resources_pdf_seed",
      JSON.stringify({
        title: form.title,
        slug: form.slug,
        subtitle: form.subtitle,
        shortDescription: form.shortDescription,
        author: form.author,
        categoryId: form.categoryId || activeCategories[0]?.id || "",
        tags: form.tags,
        markdown: form.detailedDescription,
        coverDriveId: form.thumbnailDriveId,
        thumbnailDriveId: form.thumbnailDriveId,
      }),
    );
    window.sessionStorage.setItem("free_resources_subtab", "create_pdf");
    setError("");
    setNotice("");
    window.dispatchEvent(
      new CustomEvent("free-resources-subtab", { detail: "create_pdf" }),
    );
  };

  const setStatuses = async (ids: string[], status: string) => {
    setError("");
    const responses = await Promise.all(
      ids.map((id) => fetch(`${API}/${id}`, jsonInit("PATCH", { status }))),
    );
    if (responses.some((response) => !response.ok))
      setError("Some resources could not be updated.");
    else setNotice(`${ids.length} resource(s) set to ${status.toLowerCase()}.`);
    setSelected([]);
    await reload();
  };
  const copyLink = async (item: Resource) => {
    try {
      await navigator.clipboard.writeText(
        `${window.location.origin}${publicHref(item.slug)}`,
      );
      setNotice("Public link copied.");
    } catch {
      setError("Clipboard access is blocked.");
    }
  };

  /** Deletes a resource or a category after confirmation. */
  const destroy = async (
    path: string,
    label: string,
    after: () => Promise<unknown>,
  ) => {
    setDeleting(true);
    setError("");
    try {
      const response = await fetch(`${API}/${path}`, { method: "DELETE" });
      const data = await readJson<object>(response);
      if (!response.ok)
        setError(data.error || `Could not delete ${label.toLowerCase()}.`);
      else {
        await after();
        setNotice(`${label} deleted.`);
      }
    } finally {
      setDeleting(false);
      setDeleteResource(null);
      setDeleteCategoryTarget(null);
    }
  };
  const deleteSelectedResources = async (ids: string[]) => {
    setDeleting(true);
    setError("");
    setNotice("");
    try {
      const results = await Promise.allSettled(
        ids.map(async (id) => {
          const response = await fetch(`${API}/${id}`, { method: "DELETE" });
          const data = await readJson<object>(response);
          if (!response.ok)
            throw new Error(data.error || "Resource could not be deleted.");
          return id;
        }),
      );
      const deletedIds = results.flatMap((result) =>
        result.status === "fulfilled" ? [result.value] : [],
      );
      const failedIds = results.flatMap((result, index) =>
        result.status === "rejected" ? [ids[index]] : [],
      );
      const firstFailure = results.find(
        (result): result is PromiseRejectedResult =>
          result.status === "rejected",
      );
      setSelected(failedIds);

      let refreshFailed = false;
      try {
        await reload();
      } catch {
        refreshFailed = true;
      }

      if (failedIds.length) {
        const reason =
          firstFailure?.reason instanceof Error
            ? ` ${firstFailure.reason.message}`
            : "";
        setError(
          `Deleted ${deletedIds.length} of ${ids.length} selected resource(s); ${failedIds.length} could not be deleted.${reason}`,
        );
      } else if (refreshFailed) {
        setError(
          `${deletedIds.length} resource(s) deleted, but the list could not be refreshed.`,
        );
      } else {
        setNotice(`${deletedIds.length} resource(s) deleted.`);
      }
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : "Selected resources could not be deleted.",
      );
    } finally {
      setDeleting(false);
      setBulkDeleteTargets(null);
    }
  };

  const createCategory = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    const response = await fetch(
      `${API}/categories`,
      jsonInit("POST", {
        ...categoryForm,
        displayOrder: Number(categoryForm.displayOrder) || 0,
      }),
    );
    const data = await readJson<object>(response);
    if (!response.ok) {
      setError(data.error || "Category could not be created.");
      return;
    }
    setCategoryForm(blankCategory);
    await loadCategories();
    setNotice("Category created.");
  };
  const toggleCategory = async (category: Category) => {
    const response = await fetch(
      `${API}/categories/${category.id}`,
      jsonInit("PATCH", { isActive: !category.isActive }),
    );
    if (response.ok) await loadCategories();
    else setError("Could not update category.");
  };

  useEffect(() => {
    const applySubtab = (value: string) => {
      if (value === "create" || value === "create_pdf") {
        setSection("create");
        setCreateMode(value === "create" ? "choose" : "pdf");
        setEditing(null);
      } else if (
        value === "categories" ||
        value === "overview" ||
        value === "list"
      ) {
        setSection(value === "list" ? "resources" : value);
        setCreateMode("choose");
        setEditing(null);
        setForm(blankForm);
      }
    };
    if (initialSubtab !== "list") applySubtab(initialSubtab);
    const listener = (event: Event) =>
      applySubtab((event as CustomEvent<string>).detail);
    window.addEventListener("free-resources-subtab", listener);
    return () => window.removeEventListener("free-resources-subtab", listener);
  }, [initialSubtab]);

  const selectBox = (item: Resource) => (
    <input
      aria-label={`Select ${item.title}`}
      type="checkbox"
      checked={selected.includes(item.id)}
      onChange={(event) =>
        setSelected((current) =>
          event.target.checked
            ? [...current, item.id]
            : current.filter((id) => id !== item.id),
        )
      }
    />
  );
  const badge = (live: boolean, on = "Published", off = "Draft") => (
    <span className={cx(styles.badge, live && styles.published)}>
      {live ? on : off}
    </span>
  );
  const rowActions = (item: Resource) => {
    const live = item.status === "PUBLISHED";
    const toggle = live ? "Unpublish" : "Publish";
    return (
      <div className={styles.rowActions}>
        <Link
          href={publicHref(item.slug)}
          target="_blank"
          aria-label={`View ${item.title}`}
          title="View"
        >
          <Eye size={16} />
        </Link>
        <button
          type="button"
          onClick={() => void copyLink(item)}
          aria-label={`Copy link to ${item.title}`}
          title="Copy link"
        >
          <Link2 size={16} />
        </button>
        <button
          type="button"
          onClick={() => openForm(item)}
          aria-label={`Edit ${item.title}`}
          title="Edit"
        >
          <Pencil size={16} />
        </button>
        <button
          type="button"
          onClick={() =>
            void setStatuses([item.id], live ? "DRAFT" : "PUBLISHED")
          }
          aria-label={`${toggle} ${item.title}`}
          title={toggle}
        >
          {live ? <Pause size={16} /> : <Check size={16} />}
        </button>
        <button
          type="button"
          className={styles.danger}
          onClick={() => setDeleteResource(item)}
          aria-label={`Delete ${item.title}`}
          title="Delete"
        >
          <Trash2 size={16} />
        </button>
      </div>
    );
  };
  const counts = (item: Resource) => (
    <div className={styles.counts}>
      <span>
        <Eye size={14} /> {item.viewCount}
      </span>
      <span>
        <ArrowDownToLine size={14} /> {item.downloadCount}
      </span>
      <span>
        <Heart size={14} /> {item.likeCount}
      </span>
    </div>
  );
  const metricPicker = (
    <div className={styles.segmented} role="group" aria-label="Chart metric">
      {METRICS.map(({ key, label, Icon }) => (
        <button
          type="button"
          key={key}
          className={styles.secondary}
          aria-pressed={metric === key}
          onClick={() => setMetric(key)}
        >
          <Icon size={15} /> {label}
        </button>
      ))}
    </div>
  );
  const summary = analytics?.summary;
  const stats = [...QUICK, ...METRICS];
  const rankings: Array<
    [string, LucideIcon, Array<Ranked & { value: number }>]
  > = analytics
    ? [
        [
          "Most viewed",
          Eye,
          analytics.popular.map((r) => ({ ...r, value: r.viewCount })),
        ],
        [
          "Most downloaded",
          ArrowDownToLine,
          analytics.downloaded.map((r) => ({ ...r, value: r.downloadCount })),
        ],
        [
          "Most liked",
          Heart,
          analytics.liked.map((r) => ({ ...r, value: r.likeCount })),
        ],
      ]
    : [];

  return (
    <section className={cx(styles.panel, calm && styles.calm)}>
      <header className={styles.hero}>
        <SkyScene />
        <div className={styles.floaters} aria-hidden="true">
          {[Leaf, Sparkles, Leaf, Sparkles, Leaf].map((Icon, index) => (
            <Icon key={index} className={styles.floater} size={18} />
          ))}
        </div>
        <div className={styles.heroCopy}>
          <h1>Free Resources</h1>
          <p>
            Share practices, workbooks and videos that help people begin to
            meditate.
          </p>
          <div className={styles.actions}>
            <button
              type="button"
              className={styles.primary}
              onClick={() => goTo("create")}
            >
              <Plus size={18} /> Add resource
            </button>
            <button
              type="button"
              className={styles.secondary}
              onClick={() => void refresh()}
              disabled={refreshing}
            >
              <RefreshCw
                size={16}
                className={refreshing ? styles.spin : undefined}
              />{" "}
              Refresh
            </button>
          </div>
        </div>
      </header>

      <div className={styles.body}>
        {notice && (
          <Banner
            kind="success"
            message={notice}
            onClose={() => setNotice("")}
          />
        )}
        {error && (
          <Banner kind="error" message={error} onClose={() => setError("")} />
        )}

        <nav className={styles.tabs} aria-label="Free resource management">
          {TABS.map(([key, label, Icon]) => (
            <button
              type="button"
              key={key}
              onClick={() => goTo(key)}
              aria-current={section === key ? "page" : undefined}
            >
              <Icon size={18} />
              <span>{label}</span>
            </button>
          ))}
        </nav>

        {section === "create" && createMode === "choose" && (
          <section
            className={styles.content}
            aria-labelledby="resource-method-heading"
          >
            <div>
              <h2 id="resource-method-heading">
                How would you like to add a resource?
              </h2>
              <p className={styles.muted}>
                Upload a ready file or design a new branded PDF.
              </p>
            </div>
            <div className={styles.cardGrid}>
              {(
                [
                  [
                    Upload,
                    "Upload an existing resource",
                    "Add a PDF, workbook, worksheet, eBook or video.",
                    () => openForm(null),
                  ],
                  [
                    FileText,
                    "Create a PDF resource",
                    "Write and design it, then generate a branded PDF.",
                    openPdfBuilder,
                  ],
                ] as const
              ).map(([Icon, title, copy, run]) => (
                <button
                  type="button"
                  key={title}
                  className={styles.methodCard}
                  onClick={run}
                >
                  <span className={styles.iconBubble}>
                    <Icon size={24} />
                  </span>
                  <strong>{title}</strong>
                  <span>{copy}</span>
                  <ChevronRight size={18} />
                </button>
              ))}
            </div>
          </section>
        )}

        {section === "overview" && (
          <div className={styles.content}>
            <div className={styles.heading}>
              <div>
                <h2>Engagement overview</h2>
                <p className={styles.muted}>
                  Activity on published free resources.
                </p>
              </div>
              <div className={styles.actions}>
                <select
                  aria-label="Date range"
                  value={range}
                  onChange={(e) => setRange(e.target.value)}
                >
                  <option value="today">Today</option>
                  <option value="7d">Last 7 days</option>
                  <option value="30d">Last 30 days</option>
                  <option value="90d">Last 90 days</option>
                  <option value="all">All time</option>
                </select>
                <button
                  type="button"
                  className={styles.secondary}
                  disabled={!analytics?.engagement.length}
                  onClick={() =>
                    analytics &&
                    downloadCsv(`engagement-${range}.csv`, [
                      ["Date", "Views", "Downloads", "Likes"],
                      ...analytics.engagement.map((d) => [
                        d.date,
                        d.views,
                        d.downloads,
                        d.likes,
                      ]),
                    ])
                  }
                >
                  <FileDown size={16} /> Export CSV
                </button>
              </div>
            </div>

            <div className={styles.stats}>
              {stats.map(({ key, label, Icon }) => (
                <article key={key} className={styles.stat}>
                  <span className={styles.iconBubble}>
                    <Icon size={19} />
                  </span>
                  <strong>{summary?.[key] ?? "—"}</strong>
                  <span>{label}</span>
                </article>
              ))}
            </div>

            <div className={styles.card}>
              <div className={styles.heading}>
                <h3>
                  <BarChart3 size={18} /> Engagement over time
                </h3>
                {metricPicker}
              </div>
              {analytics?.engagement.length ? (
                <TrendChart
                  key={`${range}-${metric}`}
                  days={analytics.engagement}
                  metric={metric}
                />
              ) : (
                <p className={styles.muted}>
                  No engagement events for the selected period.
                </p>
              )}
            </div>

            {analytics && summary && (
              <>
                <div className={styles.cardGrid}>
                  <Donut
                    title={`Audience by ${metric}`}
                    center={
                      analytics.identityBreakdown.guests[metric] +
                      analytics.identityBreakdown.students[metric]
                    }
                    slices={[
                      {
                        label: "Guests",
                        value: analytics.identityBreakdown.guests[metric],
                      },
                      {
                        label: "Students",
                        value: analytics.identityBreakdown.students[metric],
                      },
                    ]}
                  />
                  <Donut
                    title="Publishing status"
                    center={summary.total}
                    slices={[
                      { label: "Published", value: summary.published },
                      { label: "Drafts", value: summary.drafts },
                    ]}
                  />
                </div>
                <div className={styles.card}>
                  <h3>
                    <FolderTree size={18} /> Category {metric}
                  </h3>
                  <CategoryChart rows={analytics.categories} metric={metric} />
                </div>
              </>
            )}

            <div className={styles.cardGrid}>
              {rankings.map(([title, Icon, rows]) => (
                <article className={styles.card} key={title}>
                  <h3>
                    <Icon size={18} /> {title}
                  </h3>
                  {rows.length ? (
                    <ol className={styles.rankList}>
                      {rows.map((row) => (
                        <li key={row.id}>
                          {row.slug ? (
                            <Link href={publicHref(row.slug)} target="_blank">
                              {row.title}
                            </Link>
                          ) : (
                            <span>{row.title}</span>
                          )}
                          <strong>{row.value}</strong>
                        </li>
                      ))}
                    </ol>
                  ) : (
                    <p className={styles.muted}>Nothing to show yet.</p>
                  )}
                </article>
              ))}
            </div>
          </div>
        )}

        {isFormOpen && (
          <form className={styles.content} onSubmit={save}>
            <div className={styles.heading}>
              <div>
                <h2>{editing ? "Edit resource" : "Create a resource"}</h2>
                <p className={styles.muted}>Fields marked * are required.</p>
              </div>
              <button
                type="button"
                className={styles.secondary}
                onClick={() => goTo("create")}
              >
                <ChevronLeft size={16} /> All add methods
              </button>
            </div>
            <label className={styles.readiness}>
              <span>Completeness {readiness}%</span>
              <progress max={100} value={readiness} />
            </label>

            <ol className={styles.formStepper} aria-label="Resource setup">
              {UPLOAD_STEPS.map(([label, Icon], index) => (
                <li
                  key={label}
                  className={styles.uploadStep}
                  data-state={
                    index < uploadStep
                      ? "done"
                      : index === uploadStep
                        ? "current"
                        : "todo"
                  }
                >
                  <button
                    type="button"
                    className={styles.uploadStepButton}
                    disabled={index > uploadStep}
                    aria-current={index === uploadStep ? "step" : undefined}
                    onClick={() => {
                      if (index < uploadStep) {
                        setError("");
                        setUploadStep(index);
                        formStepRef.current?.scrollIntoView({
                          behavior: "smooth",
                          block: "start",
                        });
                      }
                    }}
                  >
                    <span className={styles.uploadStepBadge}>
                      {index < uploadStep ? (
                        <Check size={15} aria-hidden="true" />
                      ) : (
                        <Icon size={15} aria-hidden="true" />
                      )}
                    </span>
                    <span className={styles.uploadStepLabel}>{label}</span>
                  </button>
                </li>
              ))}
            </ol>

            <div ref={formStepRef} className={styles.formStage}>
            {uploadStep === 0 && (
              <>
            <fieldset className={styles.card}>
              <legend>
                <FileText size={16} /> Basic information
              </legend>
              <div className={styles.formGrid}>
                <Field label="Title *">
                  <input
                    required
                    maxLength={180}
                    value={form.title}
                    onChange={(event) => {
                      const title = event.target.value;
                      setForm((current) => ({
                        ...current,
                        title,
                        slug:
                          !current.slug ||
                          current.slug === slugify(current.title)
                            ? slugify(title)
                            : current.slug,
                      }));
                    }}
                  />
                </Field>
                <Field label="URL slug *">
                  <input
                    required
                    maxLength={120}
                    value={form.slug}
                    onChange={(e) => update("slug", slugify(e.target.value))}
                  />
                </Field>
                <Field label="Subtitle">
                  <input maxLength={250} {...text("subtitle")} />
                </Field>
                <Field label="Author">
                  <input maxLength={120} {...text("author")} />
                </Field>
                <Field label="Tags, comma separated">
                  <input {...text("tags")} />
                </Field>
                <Field label="Category *">
                  <select required {...text("categoryId")}>
                    <option value="">Choose a category</option>
                    {activeCategories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Resource type *">
                  <select {...text("resourceType")}>
                    {KINDS.map((kind) => (
                      <option key={kind}>{kind}</option>
                    ))}
                  </select>
                </Field>
                <Field
                  label={`Short description * (${form.shortDescription.length}/320)`}
                  full
                >
                  <textarea
                    required
                    maxLength={320}
                    rows={2}
                    {...text("shortDescription")}
                  />
                </Field>
                <Field label="Detailed description *" full>
                  <textarea
                    required
                    rows={5}
                    {...text("detailedDescription")}
                  />
                </Field>
              </div>
            </fieldset>

            <fieldset className={styles.card}>
              <legend>
                <Upload size={16} /> Files and media
              </legend>
              <div className={styles.formGrid}>
                <Field label="Thumbnail image">
                  {uploading === "thumbnail" ? (
                    <UploadTask
                      kind="thumbnail"
                      phase={uploadPhase}
                      progress={progress}
                    />
                  ) : (
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      disabled={!!uploading}
                      onChange={(e) => void upload(e, "thumbnail")}
                    />
                  )}
                </Field>
                <Field label={isVideo ? "Video file" : "PDF or resource file"}>
                  {uploading === "file" ? (
                    <UploadTask
                      kind="file"
                      phase={uploadPhase}
                      progress={progress}
                    />
                  ) : (
                    <input
                      type="file"
                      accept={
                        isVideo
                          ? "video/mp4,video/webm,video/quicktime"
                          : ".pdf,application/pdf"
                      }
                      disabled={!!uploading}
                      onChange={(e) => void upload(e, "file")}
                    />
                  )}
                </Field>
                {form.thumbnailUrl && (
                  <img
                    className={styles.thumb}
                    src={form.thumbnailUrl}
                    alt={form.imageAltText || "Thumbnail preview"}
                  />
                )}
                {form.originalFileName && (
                  <p className={styles.muted}>
                    <Check size={15} /> {form.originalFileName},{" "}
                    {Math.max(1, Math.round(Number(form.fileSize) / 1048576))}{" "}
                    MB
                  </p>
                )}
                {isVideo ? (
                  <>
                    <Field label="Video source">
                      <select {...text("videoSource")}>
                        <option value="DRIVE">Google Drive upload</option>
                        <option value="YOUTUBE">YouTube video</option>
                      </select>
                    </Field>
                    {form.videoSource === "YOUTUBE" && (
                      <Field label="YouTube URL">
                        <input
                          type="url"
                          placeholder="https://www.youtube.com/watch?v=…"
                          {...text("videoUrl")}
                        />
                      </Field>
                    )}
                    <Field label="Duration (seconds)">
                      <input
                        type="number"
                        min="0"
                        {...text("durationSeconds")}
                      />
                    </Field>
                  </>
                ) : (
                  <>
                    <Field label="PDF page count">
                      <input type="number" min="0" {...text("pageCount")} />
                    </Field>
                    <Field label="Allow free downloads" inline>
                      <input type="checkbox" {...flag("isDownloadable")} />
                    </Field>
                  </>
                )}
              </div>
            </fieldset>

              </>
            )}

            {uploadStep === 1 && (
            <fieldset className={styles.card}>
              <legend>
                <Search size={16} /> Visibility and search
              </legend>
              <div className={styles.serp}>
                <span>/free-resources/{form.slug}</span>
                <strong>{form.metaTitle || form.title || "Page title"}</strong>
                <p>
                  {form.metaDescription ||
                    form.shortDescription ||
                    "Search description preview"}
                </p>
              </div>
              <button
                type="button"
                className={styles.secondary}
                onClick={autoFillSeo}
              >
                <Sparkles size={16} /> Fill empty SEO fields
              </button>
              <div className={styles.formGrid}>
                <Field label="Meta title">
                  <input maxLength={180} {...text("metaTitle")} />
                </Field>
                <Field label="Primary keyword">
                  <input {...text("primaryKeyword")} />
                </Field>
                <Field label="Meta description" full>
                  <textarea
                    maxLength={320}
                    rows={2}
                    {...text("metaDescription")}
                  />
                </Field>
                <Field label="Secondary keywords">
                  <input
                    placeholder="Separate with commas"
                    {...text("secondaryKeywords")}
                  />
                </Field>
                <Field label="Image alt text">
                  <input {...text("imageAltText")} />
                </Field>
                <Field label="Open Graph title">
                  <input {...text("ogTitle")} />
                </Field>
                <Field label="Canonical URL">
                  <input
                    type="url"
                    placeholder="Optional absolute URL"
                    {...text("canonicalUrl")}
                  />
                </Field>
                <Field label="Open Graph description" full>
                  <textarea rows={2} {...text("ogDescription")} />
                </Field>
              </div>
            </fieldset>
            )}

            {uploadStep === 2 && (
              <fieldset className={styles.card}>
                <legend>
                  <Eye size={16} /> Resource preview
                </legend>
                <article className={styles.resourcePreview}>
                  {form.thumbnailUrl ? (
                    <Image
                      className={styles.previewImage}
                      src={form.thumbnailUrl}
                      alt={form.imageAltText || form.title || "Resource thumbnail"}
                      width={720}
                      height={405}
                      unoptimized
                    />
                  ) : (
                    <div className={styles.previewImagePlaceholder}>
                      <FileText size={32} aria-hidden="true" />
                    </div>
                  )}
                  <div className={styles.previewCopy}>
                    <div className={styles.previewPills}>
                      <span>
                        {activeCategories.find(
                          (category) => category.id === form.categoryId,
                        )?.name || "Category"}
                      </span>
                      <span>{form.resourceType}</span>
                      <span>Free</span>
                    </div>
                    <h3>{form.title || "Resource title"}</h3>
                    {form.subtitle && (
                      <p className={styles.previewSubtitle}>{form.subtitle}</p>
                    )}
                    <p className={styles.previewDescription}>
                      {form.shortDescription ||
                        "Your resource description will appear here."}
                    </p>
                    {form.tags.trim() && (
                      <ul
                        className={styles.previewTags}
                        aria-label="Resource tags"
                      >
                        {splitList(form.tags, ",").map((tag) => (
                          <li key={tag}>{tag}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                </article>
                <div className={styles.serp}>
                  <span>/free-resources/{form.slug || "resource-slug"}</span>
                  <strong>{form.metaTitle || form.title || "Page title"}</strong>
                  <p>
                    {form.metaDescription ||
                      form.shortDescription ||
                      "Search description preview"}
                  </p>
                </div>
                {editing && (
                  <Link
                    className={styles.secondary}
                    href={publicHref(editing.slug)}
                    target="_blank"
                  >
                    <Eye size={16} /> Open resource
                  </Link>
                )}
              </fieldset>
            )}

            {uploadStep === 3 && (
              <fieldset className={styles.card}>
                <legend>
                  <Check size={16} /> Publish settings
                </legend>
                <div className={styles.formGrid}>
                  <Field label="Status">
                    <select {...text("status")}>
                      <option value="DRAFT">Draft</option>
                      <option value="PUBLISHED">Published</option>
                    </select>
                  </Field>
                  <Field label="Display order">
                    <input type="number" min="0" {...text("displayOrder")} />
                  </Field>
                  <Field label="Featured resource" inline>
                    <input type="checkbox" {...flag("isFeatured")} />
                  </Field>
                  <Field label="Allow indexing" inline>
                    <input type="checkbox" {...flag("isIndexable")} />
                  </Field>
                </div>
                <p className={styles.muted}>
                  {form.status === "PUBLISHED"
                    ? "Saving will publish this resource and make it available to visitors."
                    : "This resource will be saved as a draft and remain unpublished."}
                </p>
                {!isVideo && !form.fileDriveId && (
                  <p className={styles.publishWarning} role="status">
                    Upload a PDF/resource file in Content before publishing.
                  </p>
                )}
                {form.originalFileName && (
                  <p className={styles.muted}>
                    Ready to save: {form.originalFileName}
                  </p>
                )}
              </fieldset>
            )}
            </div>

            <div className={styles.formActions}>
              {uploadStep > 0 && (
                <button
                  type="button"
                  className={styles.secondary}
                  disabled={saving || !!uploading}
                  onClick={() => {
                    setError("");
                    setUploadStep((current) => current - 1);
                    formStepRef.current?.scrollIntoView({
                      behavior: "smooth",
                      block: "start",
                    });
                  }}
                >
                  <ChevronLeft size={16} /> Back
                </button>
              )}
              {uploadStep < UPLOAD_STEPS.length - 1 ? (
                <button
                  type="submit"
                  className={styles.primary}
                  disabled={saving || !!uploading}
                >
                  Continue to {UPLOAD_STEPS[uploadStep + 1][0]}{" "}
                  <ChevronRight size={16} />
                </button>
              ) : (
                <button
                  type="submit"
                  className={styles.primary}
                  disabled={saving || !!uploading}
                >
                  {saving
                    ? "Saving…"
                    : form.status === "PUBLISHED"
                      ? "Save and publish"
                      : "Save as draft"}
                </button>
              )}
              {uploadStep === 0 && (
                <button
                  type="button"
                  className={styles.secondary}
                  onClick={openPdfBuilder}
                  disabled={!!uploading}
                >
                  <FileText size={16} /> Create PDF in builder
                </button>
              )}
            </div>
          </form>
        )}

        {section === "resources" && !isFormOpen && (
          <div className={styles.content}>
            <div
              className={styles.stats}
              role="group"
              aria-label="Quick filters"
            >
              {QUICK.map(({ key, label, status, type, Icon }) => (
                <button
                  type="button"
                  key={key}
                  className={styles.stat}
                  aria-pressed={statusFilter === status && typeFilter === type}
                  onClick={() =>
                    refine(() => {
                      setStatusFilter(status);
                      setTypeFilter(type);
                    })
                  }
                >
                  <span className={styles.iconBubble}>
                    <Icon size={19} />
                  </span>
                  <strong>{summary?.[key] ?? "—"}</strong>
                  <span>{label}</span>
                </button>
              ))}
            </div>

            <div className={styles.card}>
              <div className={styles.listTools}>
                <label className={styles.search}>
                  <Search size={17} />
                  <input
                    aria-label="Search resources"
                    placeholder="Search resources"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                  />
                </label>
                <select
                  aria-label="Filter by status"
                  value={statusFilter}
                  onChange={(e) =>
                    refine(() => setStatusFilter(e.target.value))
                  }
                >
                  <option value="">All statuses</option>
                  <option value="PUBLISHED">Published</option>
                  <option value="DRAFT">Draft</option>
                </select>
                <select
                  aria-label="Filter by type"
                  value={typeFilter}
                  onChange={(e) => refine(() => setTypeFilter(e.target.value))}
                >
                  <option value="">All types</option>
                  {KINDS.map((kind) => (
                    <option key={kind}>{kind}</option>
                  ))}
                </select>
                <select
                  aria-label="Sort this page"
                  value={sort}
                  onChange={(e) =>
                    setSort(e.target.value as keyof typeof SORTS)
                  }
                >
                  {Object.entries(SORTS).map(([key, { label }]) => (
                    <option key={key} value={key}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>
              <div className={styles.actions}>
                <label className={styles.check}>
                  <input
                    type="checkbox"
                    checked={allSelected}
                    onChange={(e) =>
                      setSelected(
                        e.target.checked ? resources.map((r) => r.id) : [],
                      )
                    }
                  />
                  <span>Select page</span>
                </label>
                <div
                  className={styles.segmented}
                  role="group"
                  aria-label="Layout"
                >
                  <button
                    type="button"
                    className={styles.secondary}
                    aria-pressed={view === "table"}
                    onClick={() => setView("table")}
                  >
                    <Table2 size={16} /> Table
                  </button>
                  <button
                    type="button"
                    className={styles.secondary}
                    aria-pressed={view === "grid"}
                    onClick={() => setView("grid")}
                  >
                    <LayoutGrid size={16} /> Grid
                  </button>
                </div>
                <button
                  type="button"
                  className={styles.secondary}
                  disabled={!resources.length}
                  onClick={() =>
                    downloadCsv("free-resources.csv", [
                      [
                        "Title",
                        "Slug",
                        "Category",
                        "Type",
                        "Status",
                        "Views",
                        "Downloads",
                        "Likes",
                      ],
                      ...sorted.map((r) => [
                        r.title,
                        r.slug,
                        r.category.name,
                        r.resourceType,
                        r.status,
                        r.viewCount,
                        r.downloadCount,
                        r.likeCount,
                      ]),
                    ])
                  }
                >
                  <FileDown size={16} /> Export page
                </button>
              </div>
              {selected.length > 0 && (
                <div
                  className={styles.bulk}
                  role="region"
                  aria-label="Bulk actions"
                >
                  <strong>{selected.length} selected</strong>
                  <button
                    type="button"
                    className={styles.primary}
                    onClick={() => void setStatuses(selected, "PUBLISHED")}
                  >
                    Publish
                  </button>
                  <button
                    type="button"
                    className={styles.secondary}
                    onClick={() => void setStatuses(selected, "DRAFT")}
                  >
                    Unpublish
                  </button>
                  <button
                    type="button"
                    className={styles.secondary}
                    onClick={() => setSelected([])}
                  >
                    Clear
                  </button>
                  <button
                    type="button"
                    className={`${styles.secondary} ${styles.bulkDelete}`}
                    disabled={deleting}
                    onClick={() => setBulkDeleteTargets([...selected])}
                  >
                    <Trash2 size={16} /> Delete selected
                  </button>
                </div>
              )}
            </div>

            {view === "table" ? (
              <div className={styles.tableWrap}>
                <table>
                  <thead>
                    <tr>
                      {[
                        "Select",
                        "Resource",
                        "Category and type",
                        "Engagement",
                        "Status",
                        "Updated",
                        "Actions",
                      ].map((h) => (
                        <th key={h}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {sorted.map((item) => (
                      <tr key={item.id}>
                        <td data-label="Select">{selectBox(item)}</td>
                        <td data-label="Resource">
                          <div className={styles.cell}>
                            <strong>{item.title}</strong>
                            <span>{item.slug}</span>
                          </div>
                        </td>
                        <td data-label="Category">
                          <div className={styles.cell}>
                            {item.category.name}
                            <span>{item.resourceType}</span>
                          </div>
                        </td>
                        <td data-label="Engagement">{counts(item)}</td>
                        <td data-label="Status">
                          {badge(item.status === "PUBLISHED")}
                        </td>
                        <td data-label="Updated">
                          {formatDate(item.updatedAt)}
                        </td>
                        <td data-label="Actions">{rowActions(item)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className={styles.cardGrid}>
                {sorted.map((item) => (
                  <article
                    key={item.id}
                    className={cx(styles.card, styles.resourceCard)}
                  >
                    {item.thumbnailUrl ? (
                      <img
                        className={styles.thumb}
                        src={item.thumbnailUrl}
                        alt={item.imageAltText || item.title}
                        loading="lazy"
                      />
                    ) : (
                      <span className={styles.iconBubble}>
                        <BookOpen size={22} />
                      </span>
                    )}
                    <div className={styles.heading}>
                      {selectBox(item)}
                      {badge(item.status === "PUBLISHED")}
                    </div>
                    <div className={styles.cell}>
                      <strong>{item.title}</strong>
                      <span>
                        {item.category.name}, {item.resourceType}
                      </span>
                    </div>
                    {counts(item)}
                    {rowActions(item)}
                  </article>
                ))}
              </div>
            )}
            {!resources.length && (
              <p className={styles.empty}>
                <Sprout size={24} /> No resources match these filters.
              </p>
            )}

            <div className={styles.pagination}>
              <span>
                {total} resources, page {page} of {pages}
              </span>
              <button
                type="button"
                className={styles.secondary}
                disabled={page <= 1}
                onClick={() => refine(() => undefined, page - 1)}
              >
                <ChevronLeft size={17} /> Previous
              </button>
              <button
                type="button"
                className={styles.secondary}
                disabled={page >= pages}
                onClick={() => refine(() => undefined, page + 1)}
              >
                Next <ChevronRight size={17} />
              </button>
            </div>
          </div>
        )}

        {section === "create" && createMode === "pdf" && (
          <div className={styles.content}>
            <button
              type="button"
              className={cx(styles.secondary, styles.start)}
              onClick={() => goTo("create")}
            >
              <ChevronLeft size={16} /> All add methods
            </button>
            <PdfResourceBuilder categories={activeCategories} />
          </div>
        )}

        {section === "categories" && (
          <div className={styles.content}>
            <form className={styles.card} onSubmit={createCategory}>
              <h2>Add category</h2>
              <div className={styles.formGrid}>
                <Field label="Name *">
                  <input
                    required
                    value={categoryForm.name}
                    onChange={(event) => {
                      const name = event.target.value;
                      setCategoryForm((c) => ({
                        ...c,
                        name,
                        slug:
                          !c.slug || c.slug === slugify(c.name)
                            ? slugify(name)
                            : c.slug,
                      }));
                    }}
                  />
                </Field>
                <Field label="Slug *">
                  <input
                    required
                    value={categoryForm.slug}
                    onChange={(e) =>
                      setCategoryForm((c) => ({
                        ...c,
                        slug: slugify(e.target.value),
                      }))
                    }
                  />
                </Field>
                <Field label="Description">
                  <textarea
                    value={categoryForm.description}
                    onChange={(e) =>
                      setCategoryForm((c) => ({
                        ...c,
                        description: e.target.value,
                      }))
                    }
                  />
                </Field>
                <Field label="Display order">
                  <input
                    type="number"
                    min="0"
                    value={categoryForm.displayOrder}
                    onChange={(e) =>
                      setCategoryForm((c) => ({
                        ...c,
                        displayOrder: e.target.value,
                      }))
                    }
                  />
                </Field>
              </div>
              <button
                className={cx(styles.primary, styles.start)}
                type="submit"
              >
                <Plus size={17} /> Create category
              </button>
            </form>

            <div className={styles.cardGrid}>
              {categories.map((category) => (
                <article key={category.id} className={styles.card}>
                  <div className={styles.categoryHead}>
                    <span className={styles.iconBubble}>
                      <Leaf size={18} />
                    </span>
                    <div className={styles.cell}>
                      <strong>{category.name}</strong>
                      <span>
                        /{category.slug}, {category._count?.resources ?? 0}{" "}
                        resource(s)
                      </span>
                    </div>
                  </div>
                  <div className={styles.rowActions}>
                    {badge(category.isActive, "Active", "Inactive")}
                    <button
                      type="button"
                      onClick={() => void toggleCategory(category)}
                    >
                      {category.isActive ? "Deactivate" : "Activate"}
                    </button>
                    <button
                      type="button"
                      className={styles.danger}
                      onClick={() => setDeleteCategoryTarget(category)}
                      aria-label={`Delete ${category.name}`}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </article>
              ))}
            </div>
            {!categories.length && (
              <p className={styles.empty}>
                <Sprout size={24} /> Create the first category to organize
                resources.
              </p>
            )}
          </div>
        )}
      </div>

      <LakeScene />

      <ConfirmModal
        open={deleteResource !== null}
        title="Delete free resource"
        message={`Delete “${deleteResource?.title || "this resource"}” and its stored Drive files? This cannot be undone.`}
        loading={deleting}
        onConfirm={() => {
          const id = deleteResource?.id;
          if (!id) return;
          void destroy(id, "Resource", () => {
            setSelected((current) => current.filter((x) => x !== id));
            return reload();
          });
        }}
        onCancel={() => setDeleteResource(null)}
      />
      <ConfirmModal
        open={bulkDeleteTargets !== null}
        title="Delete selected resources"
        message={`Delete ${bulkDeleteTargets?.length ?? 0} selected resource(s) and their stored Drive files? This cannot be undone.`}
        confirmLabel="Delete resources"
        loading={deleting}
        onConfirm={() => {
          if (bulkDeleteTargets)
            void deleteSelectedResources(bulkDeleteTargets);
        }}
        onCancel={() => setBulkDeleteTargets(null)}
      />
      <ConfirmModal
        open={deleteCategoryTarget !== null}
        title="Delete category"
        message={`Delete category “${deleteCategoryTarget?.name || "this category"}”? Resources in this category may need to be reassigned.`}
        loading={deleting}
        onConfirm={() => {
          if (deleteCategoryTarget)
            void destroy(
              `categories/${deleteCategoryTarget.id}`,
              "Category",
              loadCategories,
            );
        }}
        onCancel={() => setDeleteCategoryTarget(null)}
      />
    </section>
  );
}
