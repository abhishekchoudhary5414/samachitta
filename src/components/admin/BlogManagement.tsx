"use client";

import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  AlertCircle,
  Bold,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  ClipboardPaste,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Eye,
  FileText,
  FileUp,
  FolderPlus,
  Hash,
  Heading2,
  Heading3,
  Image as ImageIcon,
  ImagePlus,
  Italic,
  Layers,
  Link2,
  List,
  ListOrdered,
  Loader2,
  PenLine,
  Pencil,
  PieChart as PieIcon,
  Plus,
  Quote,
  Redo2,
  Rocket,
  RotateCcw,
  Save,
  Search,
  SearchCheck,
  Tag,
  Trash2,
  TrendingUp,
  Underline,
  Undo2,
  UploadCloud,
  X,
  type LucideIcon,
} from "lucide-react";
import ConfirmModal from "@/components/ConfirmModal/ConfirmModal";
import { blogMarkdownToHtml } from "@/lib/blog-markdown";
import styles from "./BlogManagement.module.css";

/* ------------------------------------------------------------------ */
/* Types & constants                                                   */
/* ------------------------------------------------------------------ */

type Status = "DRAFT" | "PUBLISHED" | "SCHEDULED";
type Tab = "write" | "seo" | "publish" | "preview";

interface BlogCategory {
  id: string;
  name: string;
  slug: string;
}

interface BlogRow {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  featuredImage: string | null;
  categoryId: string | null;
  tags: string[];
  status: Status;
  metaTitle: string | null;
  metaDescription: string | null;
  canonicalUrl: string | null;
  scheduledAt: string | null;
  publishedAt: string | null;
  createdAt: string;
  category: BlogCategory | null;
}

interface FormState {
  title: string;
  slug: string;
  excerpt: string;
  featuredImage: string;
  categoryId: string;
  tagsText: string;
  status: Status;
  scheduledAt: string;
  metaTitle: string;
  metaDescription: string;
  canonicalUrl: string;
}

const EMPTY_FORM: FormState = {
  title: "",
  slug: "",
  excerpt: "",
  featuredImage: "",
  categoryId: "",
  tagsText: "",
  status: "DRAFT",
  scheduledAt: "",
  metaTitle: "",
  metaDescription: "",
  canonicalUrl: "",
};

const STATUSES: Array<{ value: Status; label: string; icon: LucideIcon; badge: string }> = [
  { value: "PUBLISHED", label: "Published", icon: CheckCircle2, badge: "badgePublished" },
  { value: "DRAFT", label: "Draft", icon: FileText, badge: "badgeDraft" },
  { value: "SCHEDULED", label: "Scheduled", icon: CalendarClock, badge: "badgeScheduled" },
];

const TABS: Array<{ value: Tab; label: string; icon: LucideIcon }> = [
  { value: "write", label: "Write", icon: PenLine },
  { value: "seo", label: "SEO", icon: SearchCheck },
  { value: "publish", label: "Publish", icon: Rocket },
  { value: "preview", label: "Preview", icon: Eye },
];

const TOOLS: Array<{ icon: LucideIcon; label: string; cmd: string; value?: string }> = [
  { icon: Heading2, label: "Heading 2", cmd: "formatBlock", value: "h2" },
  { icon: Heading3, label: "Heading 3", cmd: "formatBlock", value: "h3" },
  { icon: Bold, label: "Bold", cmd: "bold" },
  { icon: Italic, label: "Italic", cmd: "italic" },
  { icon: Underline, label: "Underline", cmd: "underline" },
  { icon: List, label: "Bulleted list", cmd: "insertUnorderedList" },
  { icon: ListOrdered, label: "Numbered list", cmd: "insertOrderedList" },
  { icon: Quote, label: "Quote", cmd: "formatBlock", value: "blockquote" },
  { icon: Undo2, label: "Undo", cmd: "undo" },
  { icon: Redo2, label: "Redo", cmd: "redo" },
];

const SORTS = [
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
  { value: "title", label: "Title A–Z" },
];

const PAGE_SIZES = [5, 10, 20];

const PALETTE = ["var(--primary)", "var(--secondary)", "var(--accent)", "var(--water)", "var(--water-deep)", "var(--sun)"];

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

const cx = (...c: Array<string | false | undefined>) => c.filter(Boolean).join(" ");

const slugify = (v: string) =>
  v
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

const escapeHtml = (v: string) =>
  v.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

const countWords = (v: string) => v.trim().split(/\s+/).filter(Boolean).length;

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });

const truncate = (v: string, n = 14) => (v.length > n ? `${v.slice(0, n - 1)}…` : v);

function pageItems(current: number, total: number): Array<number | string> {
  if (total <= 5) return Array.from({ length: total }, (_, i) => i + 1);
  const pages = [...new Set([1, total, current - 1, current, current + 1])]
    .filter((p) => p >= 1 && p <= total)
    .sort((a, b) => a - b);
  const out: Array<number | string> = [];
  pages.forEach((p, i) => {
    if (i > 0 && p - pages[i - 1] > 1) out.push(`gap-${p}`);
    out.push(p);
  });
  return out;
}

function useCountUp(target: number, duration = 700) {
  const [value, setValue] = useState(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setValue(target);
      return;
    }
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const p = Math.min((now - start) / duration, 1);
      setValue(target * (1 - Math.pow(1 - p, 3)));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);
  return Math.round(value);
}

async function compressImage(file: File): Promise<File> {
  return new Promise((resolve) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      const scale = img.width > 1600 ? 1600 / img.width : 1;
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      const ctx = canvas.getContext("2d");
      if (!ctx) return resolve(file);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      canvas.toBlob(
        (blob) =>
          resolve(blob ? new File([blob], `${file.name.replace(/\.[^.]+$/, "")}.webp`, { type: "image/webp" }) : file),
        "image/webp",
        0.82,
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(file);
    };
    img.src = url;
  });
}

/* ------------------------------------------------------------------ */
/* Animated nature + meditation scenery (sky + ground)                 */
/* ------------------------------------------------------------------ */

const SUN_RAYS = Array.from({ length: 12 }, (_, i) => {
  const a = (i * 30 * Math.PI) / 180;
  const f = (n: number) => +n.toFixed(1);
  return {
    x1: f(Math.cos(a) * 48),
    y1: f(Math.sin(a) * 48),
    x2: f(Math.cos(a) * 70),
    y2: f(Math.sin(a) * 70),
  };
});

const WATER_PATH = "M250 302 C420 288 780 288 950 302 V360 H250Z";
const wavePath = (y: number) => `M150 ${y} q25 -10 50 0 ${"t50 0 ".repeat(18)}`;
const LEAF_PATH = "M0 0 C6 -6 14 -4 16 4 C10 8 2 8 0 0Z";

function Cloud({ x, y, s, variant }: { x: number; y: number; s: number; variant: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <g className={cx(styles.cloud, variant)}>
        <ellipse cx="62" cy="40" rx="56" ry="11" className={styles.cloudShade} />
        <ellipse cx="60" cy="30" rx="60" ry="22" className={styles.cloudBody} />
        <circle cx="38" cy="20" r="22" className={styles.cloudBody} />
        <circle cx="80" cy="14" r="26" className={styles.cloudBody} />
      </g>
    </g>
  );
}

function Pine({ x, y, s, variant }: { x: number; y: number; s: number; variant?: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <g className={cx(styles.sway, variant)}>
        <rect x="-4" y="-14" width="8" height="18" className={styles.trunk} />
        <path d="M0 -118 L-28 -62 H28Z" className={styles.pineTop} />
        <path d="M0 -92 L-36 -30 H36Z" className={styles.pineMid} />
        <path d="M0 -62 L-44 -8 H44Z" className={styles.pineBase} />
      </g>
    </g>
  );
}

function Lotus({ x, y, s, variant }: { x: number; y: number; s: number; variant?: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <g className={cx(styles.bob, variant)}>
        <ellipse cx="0" cy="4" rx="20" ry="4.5" className={styles.pad} />
        {[-55, 55, -28, 28, 0].map((r) => (
          <ellipse key={r} cx="0" cy="-8" rx="5" ry="11" transform={`rotate(${r})`} className={styles.petal} />
        ))}
        <circle cx="0" cy="-4" r="3" className={styles.petalCore} />
      </g>
    </g>
  );
}

function NatureBackground() {
  const clipId = useId().replace(/:/g, "");

  return (
    <div className={styles.scene} aria-hidden="true">
      <svg className={styles.sky} viewBox="0 0 1200 320" preserveAspectRatio="xMidYMin slice" focusable="false">
        <g transform="translate(1010 95)">
          <circle r="96" className={styles.sunGlow} />
          <g className={styles.sunRays}>
            {SUN_RAYS.map((r, i) => (
              <line key={i} {...r} />
            ))}
          </g>
          <circle r="34" className={styles.sunCore} />
        </g>

        <Cloud x={90} y={50} s={1} variant={styles.driftA} />
        <Cloud x={470} y={110} s={0.75} variant={styles.driftB} />
        <Cloud x={780} y={30} s={0.6} variant={styles.driftC} />

        <g transform="translate(0 70)">
          <path d="M0 0 q8 -9 16 0 q8 -9 16 0" className={cx(styles.bird, styles.birdA)} />
        </g>
        <g transform="translate(0 120)">
          <path d="M0 0 q6 -7 12 0 q6 -7 12 0" className={cx(styles.bird, styles.birdB)} />
        </g>

        <g transform="translate(180 0)">
          <path d={LEAF_PATH} className={styles.leaf} />
        </g>
        <g transform="translate(620 0)">
          <path d={LEAF_PATH} className={cx(styles.leaf, styles.leafB)} />
        </g>
        <g transform="translate(900 0)">
          <path d={LEAF_PATH} className={cx(styles.leaf, styles.leafC)} />
        </g>
      </svg>

      <svg className={styles.ground} viewBox="0 0 1200 360" preserveAspectRatio="xMidYMax slice" focusable="false">
        <defs>
          <clipPath id={clipId}>
            <path d={WATER_PATH} />
          </clipPath>
        </defs>

        <path d="M0 210 L160 110 L260 180 L400 80 L560 200 L700 120 L860 200 L1000 100 L1200 210 V360 H0Z" className={styles.mountain} />
        <path d="M0 215 C160 160 320 170 470 205 S760 150 920 190 S1110 170 1200 195 V360 H0Z" className={styles.hillBack} />
        <path d="M0 240 C220 190 420 230 600 244 S980 196 1200 236 V360 H0Z" className={styles.hillMid} />

        <path d={WATER_PATH} className={styles.water} />
        <g clipPath={`url(#${clipId})`}>
          <path d={wavePath(312)} className={cx(styles.wave, styles.waveA)} />
          <path d={wavePath(326)} className={cx(styles.wave, styles.waveB)} />
          <path d={wavePath(342)} className={cx(styles.wave, styles.waveC)} />
        </g>

        <path d="M0 268 C120 248 250 268 340 312 L340 360 H0Z" className={styles.grass} />
        <path d="M1200 262 C1090 244 950 268 860 312 L860 360 H1200Z" className={styles.grass} />
        <path d="M0 322 C150 304 280 326 370 346 V360 H0Z" className={styles.grassDark} />
        <path d="M1200 318 C1050 300 920 324 830 346 V360 H1200Z" className={styles.grassDark} />

        <Pine x={70} y={292} s={1.1} />
        <Pine x={150} y={302} s={0.8} variant={styles.swayB} />
        <Pine x={1130} y={288} s={1.15} variant={styles.swayB} />
        <Pine x={1045} y={298} s={0.8} />

        <path d="M548 310 C556 286 644 286 652 310Z" className={styles.rock} />
        <path d="M600 310 C620 296 644 292 652 310Z" className={styles.rockDark} />

        <g transform="translate(600 291) scale(1.25)">
          <circle cx="0" cy="-48" r="56" className={styles.aura} />
          <g className={styles.figure}>
            <ellipse cx="0" cy="-5" rx="36" ry="10" className={styles.robe} />
            <path d="M-17 -8 C-19 -34 -12 -50 0 -52 C12 -50 19 -34 17 -8Z" className={styles.robe} />
            <path d="M-14 -40 Q-28 -20 -9 -11" className={styles.arm} />
            <path d="M14 -40 Q28 -20 9 -11" className={styles.arm} />
            <circle cx="-8" cy="-10" r="4" className={styles.skin} />
            <circle cx="8" cy="-10" r="4" className={styles.skin} />
            <circle cx="0" cy="-62" r="10" className={styles.skin} />
            <path d="M-10 -64 Q0 -79 10 -64 Q0 -70 -10 -64Z" className={styles.hair} />
          </g>
        </g>

        <Lotus x={420} y={326} s={1} />
        <Lotus x={505} y={340} s={0.8} variant={styles.bobB} />
        <Lotus x={705} y={334} s={0.9} variant={styles.bobB} />
        <Lotus x={800} y={324} s={1.1} />
        <Lotus x={880} y={342} s={0.7} variant={styles.bobB} />

        <g className={styles.sparks}>
          <circle cx="470" cy="250" r="2.5" />
          <circle cx="540" cy="215" r="2" />
          <circle cx="680" cy="235" r="2.5" />
          <circle cx="760" cy="205" r="2" />
          <circle cx="830" cy="255" r="2.5" />
          <circle cx="395" cy="285" r="2" />
        </g>
      </svg>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Small presentational components                                     */
/* ------------------------------------------------------------------ */

/** Blooming lotus loader */
function LotusLoader({ label, compact }: { label?: string; compact?: boolean }) {
  return (
    <div className={cx(styles.loader, compact && styles.loaderSm)} role="status" aria-live="polite">
      <svg viewBox="0 0 120 90" focusable="false" aria-hidden="true">
        <g transform="translate(60 66)">
          <ellipse rx="34" ry="8" className={styles.ripple} />
          <ellipse rx="34" ry="8" className={cx(styles.ripple, styles.rippleB)} />
          {[-62, 62, -32, 32, 0].map((r, i) => (
            <g key={r} transform={`rotate(${r})`}>
              <ellipse cx="0" cy="-17" rx="9" ry="21" className={cx(styles.loaderPetal, styles[`lp${i}`])} />
            </g>
          ))}
          <circle cy="-6" r="5" className={styles.loaderCore} />
        </g>
      </svg>
      {label && <span className={styles.loaderText}>{label}</span>}
    </div>
  );
}

function ChartTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: Array<{ name?: string | number; value?: number | string; dataKey?: string | number }>;
  label?: string | number;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className={styles.tooltip}>
      {label !== undefined && <p className={styles.tooltipLabel}>{label}</p>}
      {payload.map((p) => (
        <p key={String(p.dataKey ?? p.name)} className={styles.tooltipRow}>
          <span>{p.name}</span>
          <strong>{p.value}</strong>
        </p>
      ))}
    </div>
  );
}

function ChartCard({
  title,
  icon: Icon,
  wide,
  empty,
  emptyText,
  children,
}: {
  title: string;
  icon: LucideIcon;
  wide?: boolean;
  empty: boolean;
  emptyText: string;
  children: React.ReactNode;
}) {
  return (
    <article className={cx(styles.chartCard, wide && styles.wide)}>
      <h3 className={styles.cardTitle}>
        <Icon size={17} />
        {title}
      </h3>
      {empty ? (
        <p className={styles.empty}>
          <BookOpen size={18} />
          {emptyText}
        </p>
      ) : (
        <div className={styles.chartBox}>{children}</div>
      )}
    </article>
  );
}

function StatCard({
  label,
  value,
  icon: Icon,
  active,
  onClick,
}: {
  label: string;
  value: number;
  icon: LucideIcon;
  active: boolean;
  onClick: () => void;
}) {
  const animated = useCountUp(value);
  return (
    <button type="button" className={cx(styles.kpiCard, active && styles.kpiActive)} aria-pressed={active} onClick={onClick}>
      <span className={styles.kpiIcon}>
        <Icon size={18} />
      </span>
      <span className={styles.kpiLabel}>{label}</span>
      <strong className={styles.kpiValue}>{animated.toLocaleString()}</strong>
    </button>
  );
}

function Field({ label, htmlFor, hint, children, className }: { label: string; htmlFor?: string; hint?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <div className={cx(styles.field, className)}>
      <label htmlFor={htmlFor} className={styles.label}>
        {label}
        {hint}
      </label>
      {children}
    </div>
  );
}

function Counter({ value, min, max }: { value: number; min: number; max: number }) {
  const ok = value >= min && value <= max;
  return <span className={cx(styles.counter, ok ? styles.counterOk : styles.counterWarn)}>{value}/{max}</span>;
}

function DonutChart({ data, centerLabel }: { data: Array<{ name: string; value: number }>; centerLabel: string }) {
  const total = data.reduce((s, d) => s + d.value, 0);
  return (
    <div className={styles.donut}>
      <div className={styles.donutChart}>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={data} dataKey="value" nameKey="name" innerRadius="60%" outerRadius="88%" paddingAngle={3} stroke="none">
              {data.map((d, i) => (
                <Cell key={d.name} fill={PALETTE[i % PALETTE.length]} />
              ))}
            </Pie>
            <Tooltip content={<ChartTooltip />} />
          </PieChart>
        </ResponsiveContainer>
        <div className={styles.donutCenter}>
          <strong>{total}</strong>
          <span>{centerLabel}</span>
        </div>
      </div>
      <ul className={styles.legend}>
        {data.map((d, i) => (
          <li key={d.name}>
            <span className={cx(styles.swatch, styles[`tone${i % PALETTE.length}`])} />
            {d.name}
            <strong>{Math.round((d.value / total) * 100)}%</strong>
          </li>
        ))}
      </ul>
    </div>
  );
}

function HorizontalBars({ data, name }: { data: Array<{ name: string; value: number }>; name: string }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} layout="vertical" margin={{ top: 4, right: 12, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" horizontal={false} />
        <XAxis type="number" tickLine={false} axisLine={false} allowDecimals={false} />
        <YAxis dataKey="name" type="category" width={86} tickLine={false} axisLine={false} tickFormatter={(v: string) => truncate(v)} />
        <Tooltip content={<ChartTooltip />} cursor={false} />
        <Bar dataKey="value" name={name} radius={[0, 6, 6, 0]} maxBarSize={22}>
          {data.map((d, i) => (
            <Cell key={d.name} fill={PALETTE[i % PALETTE.length]} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

/* ------------------------------------------------------------------ */
/* Main component                                                      */
/* ------------------------------------------------------------------ */

export default function BlogManagement() {
  const uid = useId().replace(/:/g, "");
  const editorRef = useRef<HTMLDivElement>(null);
  const markdownFileRef = useRef<HTMLInputElement>(null);
  const formRef = useRef<HTMLFormElement>(null);

  const [blogs, setBlogs] = useState<BlogRow[]>([]);
  const [categories, setCategories] = useState<BlogCategory[]>([]);
  const [loading, setLoading] = useState(true);

  // list controls
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | Status>("ALL");
  const [catFilter, setCatFilter] = useState("ALL");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(PAGE_SIZES[0]);

  // editor
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>("write");
  const [previewHtml, setPreviewHtml] = useState("");
  const [wordCount, setWordCount] = useState(0);
  const [showMarkdownPaste, setShowMarkdownPaste] = useState(false);
  const [markdownPaste, setMarkdownPaste] = useState("");
  const [newCategoryName, setNewCategoryName] = useState("");
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<BlogRow | null>(null);
  const [deleting, setDeleting] = useState(false);

  const setField = useCallback(<K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  }, []);

  const notify = useCallback((type: "success" | "error", text: string) => setNotice({ type, text }), []);

  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(null), 5000);
    return () => clearTimeout(t);
  }, [notice]);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/blogs");
      if (res.ok) {
        const data = await res.json();
        setBlogs(data.blogs || []);
        setCategories(data.categories || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => setPage(1), [search, statusFilter, catFilter, sort, pageSize]);

  /* ---------- editor helpers ---------- */

  const syncWords = () => setWordCount(countWords(editorRef.current?.innerText || ""));

  const setEditorHtml = (html: string) => {
    if (editorRef.current) editorRef.current.innerHTML = html;
    syncWords();
  };

  const applyMarkdown = (markdown: string, sourceName = "Markdown") => {
    const content = markdown.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
    if (!content.trim()) {
      notify("error", "The Markdown content is empty.");
      return false;
    }
    setEditorHtml(blogMarkdownToHtml(content));
    const titleFromMarkdown = content.match(/^#\s+(.+)$/m)?.[1]?.trim();
    if (!form.title.trim() && titleFromMarkdown) {
      setForm((previous) => ({ ...previous, title: titleFromMarkdown, slug: previous.slug || slugify(titleFromMarkdown) }));
    }
    setShowMarkdownPaste(false);
    notify("success", `${sourceName} imported and formatted. Review the content before saving.`);
    return true;
  };

  const handleMarkdownFile = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget;
    const file = input.files?.[0];
    input.value = "";
    if (!file) return;
    if (!/\.(md|markdown)$/i.test(file.name)) {
      notify("error", "Choose a .md or .markdown file.");
      return;
    }
    if (file.size > 1024 * 1024) {
      notify("error", "Markdown files must be 1 MB or smaller.");
      return;
    }
    try {
      applyMarkdown(await file.text(), file.name);
    } catch {
      notify("error", "Could not read that Markdown file.");
    }
  };

  const handleMarkdownPaste = async () => {
    if (applyMarkdown(markdownPaste, "Pasted Markdown")) setMarkdownPaste("");
  };

  const execCmd = (cmd: string, value?: string) => {
    editorRef.current?.focus();
    document.execCommand(cmd, false, value);
    syncWords();
  };

  const resetForm = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setEditorHtml("");
    setTab("write");
  };

  const handleEdit = (b: BlogRow) => {
    setEditingId(b.id);
    setForm({
      title: b.title,
      slug: b.slug,
      excerpt: b.excerpt,
      featuredImage: b.featuredImage || "",
      categoryId: b.categoryId || "",
      tagsText: b.tags.join(", "),
      status: b.status,
      scheduledAt: b.scheduledAt ? b.scheduledAt.slice(0, 16) : "",
      metaTitle: b.metaTitle || "",
      metaDescription: b.metaDescription || "",
      canonicalUrl: b.canonicalUrl || "",
    });
    setEditorHtml(b.content);
    setTab("write");
    formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const startNew = () => {
    resetForm();
    formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const openTab = (next: Tab) => {
    if (next === "preview") setPreviewHtml(editorRef.current?.innerHTML || "");
    setTab(next);
  };

  const handleTitleChange = (val: string) => {
    setForm((prev) => ({ ...prev, title: val, slug: editingId ? prev.slug : slugify(val) }));
  };

  const handleUpload = async (file: File, target: "featured" | "content") => {
    setUploading(true);
    try {
      const compressed = await compressImage(file);
      const fd = new FormData();
      fd.append("file", compressed);
      fd.append("altText", form.title || compressed.name);
      if (editingId) fd.append("blogId", editingId);

      const res = await fetch("/api/admin/blogs/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) return notify("error", data.error || "Image upload failed.");

      if (target === "featured") {
        setField("featuredImage", data.image.imageUrl);
      } else {
        editorRef.current?.focus();
        document.execCommand(
          "insertHTML",
          false,
          `<figure><img src="${escapeHtml(data.image.imageUrl)}" alt="${escapeHtml(form.title || "Blog image")}" loading="lazy" /></figure>`,
        );
        syncWords();
      }
      notify("success", "Image compressed & uploaded to Google Drive.");
    } catch {
      notify("error", "Image upload failed.");
    } finally {
      setUploading(false);
    }
  };

  const pickImage = (target: "featured" | "content") => (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (file) handleUpload(file, target);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file?.type.startsWith("image/")) handleUpload(file, "featured");
  };

  const handleCreateCategory = async () => {
    if (!newCategoryName.trim()) return;
    const res = await fetch("/api/admin/blogs/categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: newCategoryName }),
    });
    if (res.ok) {
      const data = await res.json();
      setCategories((prev) => [...prev, data.category]);
      setField("categoryId", data.category.id);
      setNewCategoryName("");
      notify("success", `Category "${data.category.name}" added.`);
    } else {
      notify("error", "Could not create category.");
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim() || !form.slug.trim() || !form.excerpt.trim()) {
      setTab("write");
      return notify("error", "Title, slug and excerpt are required.");
    }
    if (form.status === "SCHEDULED" && !form.scheduledAt) {
      setTab("publish");
      return notify("error", "Pick a date and time to schedule this post.");
    }

    setSaving(true);
    try {
      const payload = {
        title: form.title,
        slug: form.slug,
        excerpt: form.excerpt,
        content: editorRef.current?.innerHTML || "",
        featuredImage: form.featuredImage || null,
        categoryId: form.categoryId || null,
        tags: form.tagsText.split(",").map((t) => t.trim()).filter(Boolean),
        status: form.status,
        scheduledAt: form.status === "SCHEDULED" ? form.scheduledAt : null,
        metaTitle: form.metaTitle,
        metaDescription: form.metaDescription,
        canonicalUrl: form.canonicalUrl,
      };

      const res = await fetch(editingId ? `/api/admin/blogs/${editingId}` : "/api/admin/blogs", {
        method: editingId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) return notify("error", data.error || "Failed to save blog.");

      notify("success", editingId ? "Blog updated successfully." : "Blog created.");
      resetForm();
      await loadData();
    } catch {
      notify("error", "Failed to save blog.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/admin/blogs/${deleteTarget.id}`, { method: "DELETE" });
      if (!res.ok) notify("error", "Failed to delete blog.");
      else {
        notify("success", "Blog deleted.");
        if (editingId === deleteTarget.id) resetForm();
      }
      setDeleteTarget(null);
      await loadData();
    } finally {
      setDeleting(false);
    }
  };

  /* ---------- derived data ---------- */

  const tags = useMemo(() => form.tagsText.split(",").map((t) => t.trim()).filter(Boolean), [form.tagsText]);

  const seo = useMemo(() => {
    const effTitle = (form.metaTitle || form.title || "Your Blog Title").trim();
    const effDesc = (form.metaDescription || form.excerpt || "Your blog meta description will appear here.").trim();
    const checks = [
      { ok: effTitle.length >= 30 && effTitle.length <= 60, label: `Meta title length (${effTitle.length}) — aim for 30–60` },
      { ok: effDesc.length >= 70 && effDesc.length <= 155, label: `Meta description length (${effDesc.length}) — aim for 70–155` },
      { ok: Boolean(form.featuredImage), label: form.featuredImage ? "Featured image set for OpenGraph" : "Add a featured image for social previews" },
      { ok: wordCount >= 300, label: `Content length (${wordCount} words) — aim for 300+` },
      { ok: tags.length > 0, label: tags.length ? "Keywords / tags configured" : "Add comma-separated tags / keywords" },
    ];
    const passed = checks.filter((c) => c.ok).length;
    return { effTitle, effDesc, checks, passed, pct: (passed / checks.length) * 100 };
  }, [form.metaTitle, form.metaDescription, form.title, form.excerpt, form.featuredImage, wordCount, tags]);

  const stats = useMemo(() => {
    const count: Record<Status, number> = { PUBLISHED: 0, DRAFT: 0, SCHEDULED: 0 };
    const cats = new Map<string, number>();
    const tagMap = new Map<string, number>();
    const now = new Date();
    const months = Array.from({ length: 6 }, (_, i) => {
      const d = new Date(now.getFullYear(), now.getMonth() - (5 - i), 1);
      return { key: `${d.getFullYear()}-${d.getMonth()}`, label: d.toLocaleString(undefined, { month: "short" }), created: 0, published: 0 };
    });

    blogs.forEach((b) => {
      count[b.status] += 1;
      const cat = b.category?.name || "Uncategorized";
      cats.set(cat, (cats.get(cat) || 0) + 1);
      b.tags.forEach((t) => tagMap.set(t, (tagMap.get(t) || 0) + 1));
      const d = new Date(b.createdAt);
      const m = months.find((x) => x.key === `${d.getFullYear()}-${d.getMonth()}`);
      if (m) {
        m.created += 1;
        if (b.status === "PUBLISHED") m.published += 1;
      }
    });

    const top = (m: Map<string, number>) =>
      [...m].map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value).slice(0, 6);

    return {
      count,
      months,
      categories: top(cats),
      tags: top(tagMap),
      statusData: STATUSES.map((s) => ({ name: s.label, value: count[s.value] })).filter((d) => d.value > 0),
    };
  }, [blogs]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const rows = blogs.filter(
      (b) =>
        (!q || b.title.toLowerCase().includes(q)) &&
        (statusFilter === "ALL" || b.status === statusFilter) &&
        (catFilter === "ALL" || b.categoryId === catFilter),
    );
    return rows.sort((a, b) =>
      sort === "title"
        ? a.title.localeCompare(b.title)
        : (new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()) * (sort === "oldest" ? 1 : -1),
    );
  }, [blogs, search, statusFilter, catFilter, sort]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const current = Math.min(page, totalPages);
  const startIdx = (current - 1) * pageSize;
  const rows = filtered.slice(startIdx, startIdx + pageSize);
  const hasFilters = Boolean(search) || statusFilter !== "ALL" || catFilter !== "ALL";
  const initialLoading = loading && blogs.length === 0;

  const clearFilters = () => {
    setSearch("");
    setStatusFilter("ALL");
    setCatFilter("ALL");
  };

  /* ---------- render ---------- */

  return (
    <section className={styles.section} aria-labelledby="blog-mgmt-heading" aria-busy={loading}>
      <NatureBackground />

      <header className={styles.headerRow}>
        <div className={styles.titleWrap}>
          <span className={styles.titleIcon}>
            <BookOpen size={22} />
          </span>
          <div>
            <h2 id="blog-mgmt-heading" className={styles.heading}>
              Blog Management
            </h2>
            <p className={styles.subtitle}>Share mindful stories with your community</p>
          </div>
        </div>
        <button type="button" className={styles.primaryBtn} onClick={startNew}>
          <Plus size={16} />
          New Post
        </button>
      </header>

      {notice && (
        <div className={cx(styles.toast, notice.type === "success" ? styles.toastSuccess : styles.toastError)} role="status">
          {notice.type === "success" ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
          <span>{notice.text}</span>
          <button type="button" className={styles.toastClose} onClick={() => setNotice(null)} aria-label="Dismiss message">
            <X size={15} />
          </button>
        </div>
      )}

      {/* ---------- Stats & charts ---------- */}
      {initialLoading ? (
        <div className={styles.loaderPanel}>
          <LotusLoader label="Gathering your stories…" />
          <div className={styles.kpiGrid}>
            {Array.from({ length: 4 }, (_, i) => (
              <span key={i} className={styles.skeleton} />
            ))}
          </div>
        </div>
      ) : (
        <>
          <div className={styles.kpiGrid}>
            <StatCard label="All Posts" value={blogs.length} icon={BookOpen} active={statusFilter === "ALL"} onClick={() => setStatusFilter("ALL")} />
            {STATUSES.map((s) => (
              <StatCard key={s.value} label={s.label} value={stats.count[s.value]} icon={s.icon} active={statusFilter === s.value} onClick={() => setStatusFilter(s.value)} />
            ))}
          </div>

          <div className={styles.chartsGrid}>
            <ChartCard wide title="Publishing Activity" icon={TrendingUp} empty={blogs.length === 0} emptyText="Create your first post to see activity.">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={stats.months} margin={{ top: 8, right: 8, left: -22, bottom: 0 }}>
                  <defs>
                    <linearGradient id={`${uid}-created`} x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" className={styles.stopPrimaryTop} />
                      <stop offset="100%" className={styles.stopPrimaryEnd} />
                    </linearGradient>
                    <linearGradient id={`${uid}-published`} x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" className={styles.stopWaterTop} />
                      <stop offset="100%" className={styles.stopWaterEnd} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="label" tickLine={false} axisLine={false} />
                  <YAxis tickLine={false} axisLine={false} allowDecimals={false} />
                  <Tooltip content={<ChartTooltip />} />
                  <Area name="Created" dataKey="created" type="monotone" stroke="var(--primary)" strokeWidth={2.5} fill={`url(#${uid}-created)`} />
                  <Area name="Published" dataKey="published" type="monotone" stroke="var(--water-deep)" strokeWidth={2.5} fill={`url(#${uid}-published)`} />
                </AreaChart>
              </ResponsiveContainer>
            </ChartCard>

            <ChartCard title="Status Mix" icon={PieIcon} empty={stats.statusData.length === 0} emptyText="No posts yet.">
              <DonutChart data={stats.statusData} centerLabel="posts" />
            </ChartCard>

            <ChartCard title="Top Tags" icon={Hash} empty={stats.tags.length === 0} emptyText="No tags used yet.">
              <HorizontalBars data={stats.tags} name="Posts" />
            </ChartCard>

            <ChartCard wide title="Posts by Category" icon={Layers} empty={stats.categories.length === 0} emptyText="No categories yet.">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stats.categories} margin={{ top: 8, right: 8, left: -22, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="name" tickLine={false} axisLine={false} tickFormatter={(v: string) => truncate(v)} />
                  <YAxis tickLine={false} axisLine={false} allowDecimals={false} />
                  <Tooltip content={<ChartTooltip />} cursor={false} />
                  <Bar dataKey="value" name="Posts" radius={[6, 6, 0, 0]} maxBarSize={40}>
                    {stats.categories.map((c, i) => (
                      <Cell key={c.name} fill={PALETTE[i % PALETTE.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </ChartCard>
          </div>
        </>
      )}

      {/* ---------- Editor ---------- */}
      <form ref={formRef} onSubmit={handleSave} noValidate className={styles.editorCard}>
        {(saving || uploading) && (
          <div className={styles.overlay}>
            <LotusLoader compact label={saving ? "Saving your post…" : "Compressing & uploading…"} />
          </div>
        )}

        <div className={styles.editorHead}>
          <h3 className={styles.subHeading}>
            {editingId ? <Pencil size={18} /> : <PenLine size={18} />}
            {editingId ? "Edit Blog Post" : "Create New Blog Post"}
          </h3>
          <div className={styles.tabs} role="tablist" aria-label="Editor sections">
            {TABS.map(({ value, label, icon: Icon }) => (
              <button
                key={value}
                type="button"
                role="tab"
                aria-selected={tab === value}
                className={cx(styles.tab, tab === value && styles.tabActive)}
                onClick={() => openTab(value)}
              >
                <Icon size={15} />
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Write */}
        <div className={styles.panel} hidden={tab !== "write"}>
          <div className={styles.twoCol}>
            <Field label="Title" htmlFor={`${uid}-title`}>
              <input id={`${uid}-title`} type="text" placeholder="A mindful morning routine" value={form.title} onChange={(e) => handleTitleChange(e.target.value)} className={styles.input} />
            </Field>
            <Field label="URL Slug" htmlFor={`${uid}-slug`}>
              <input id={`${uid}-slug`} type="text" placeholder="auto-generated-from-title" value={form.slug} onChange={(e) => setField("slug", e.target.value)} className={styles.input} />
            </Field>
          </div>

          <Field label="Excerpt" htmlFor={`${uid}-excerpt`}>
            <textarea id={`${uid}-excerpt`} placeholder="Short description shown in blog lists" value={form.excerpt} onChange={(e) => setField("excerpt", e.target.value)} rows={2} className={styles.input} />
          </Field>

          <div className={styles.twoCol}>
            <Field label="Featured Image">
              {form.featuredImage ? (
                <div className={styles.thumbWrap}>
                  <img src={form.featuredImage} alt="Featured preview" className={styles.thumb} />
                  <button type="button" className={styles.thumbRemove} onClick={() => setField("featuredImage", "")} aria-label="Remove featured image">
                    <X size={14} />
                  </button>
                </div>
              ) : (
                <label
                  className={cx(styles.dropzone, dragging && styles.dropActive)}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragging(true);
                  }}
                  onDragLeave={() => setDragging(false)}
                  onDrop={handleDrop}
                >
                  <UploadCloud size={26} />
                  <span className={styles.dropText}>Drop an image or click to upload</span>
                  <small>Auto-compressed to WebP & saved to Google Drive</small>
                  <input type="file" accept="image/*" hidden onChange={pickImage("featured")} />
                </label>
              )}
            </Field>

            <div className={styles.stack}>
              <Field label="Category" htmlFor={`${uid}-cat`}>
                <select id={`${uid}-cat`} value={form.categoryId} onChange={(e) => setField("categoryId", e.target.value)} className={styles.input}>
                  <option value="">Select Category</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </Field>
              <div className={styles.inlineRow}>
                <input type="text" placeholder="New category name" value={newCategoryName} onChange={(e) => setNewCategoryName(e.target.value)} className={styles.input} aria-label="New category name" />
                <button type="button" onClick={handleCreateCategory} className={styles.secondaryBtn}>
                  <FolderPlus size={15} />
                  Add
                </button>
              </div>
              <Field label="Tags / Keywords" htmlFor={`${uid}-tags`}>
                <input id={`${uid}-tags`} type="text" placeholder="meditation, breathwork, calm" value={form.tagsText} onChange={(e) => setField("tagsText", e.target.value)} className={styles.input} />
              </Field>
              {tags.length > 0 && (
                <div className={styles.chips}>
                  {tags.map((t) => (
                    <span key={t} className={styles.chip}>
                      <Tag size={12} />
                      {t}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className={styles.toolbar} role="toolbar" aria-label="Formatting">
            {TOOLS.map(({ icon: Icon, label, cmd, value }, i) => (
              <React.Fragment key={label}>
                {(i === 2 || i === 5 || i === 8) && <span className={styles.sep} />}
                <button type="button" className={styles.toolBtn} title={label} aria-label={label} onMouseDown={(e) => e.preventDefault()} onClick={() => execCmd(cmd, value)}>
                  <Icon size={16} />
                </button>
              </React.Fragment>
            ))}
            <button
              type="button"
              className={styles.toolBtn}
              title="Insert link"
              aria-label="Insert link"
              onClick={() => {
                const url = window.prompt("Enter link URL:");
                if (url) execCmd("createLink", url);
              }}
            >
              <Link2 size={16} />
            </button>
            <label className={styles.toolBtn} title="Insert image" aria-label="Insert image">
              <ImagePlus size={16} />
              <input type="file" accept="image/*" hidden onChange={pickImage("content")} />
            </label>
          </div>

          <div className={styles.markdownImport} aria-label="Import Markdown content">
            <div className={styles.markdownImportActions}>
              <button type="button" className={styles.secondaryBtn} onClick={() => markdownFileRef.current?.click()}>
                <FileUp size={15} />
                Import .md file
              </button>
              <input ref={markdownFileRef} type="file" accept=".md,.markdown,text/markdown" hidden onChange={handleMarkdownFile} aria-label="Choose a Markdown file" />
              <button type="button" className={styles.secondaryBtn} aria-expanded={showMarkdownPaste} onClick={() => setShowMarkdownPaste((visible) => !visible)}>
                <ClipboardPaste size={15} />
                Paste Markdown
              </button>
              <span className={styles.markdownHint}>Import a .md file or paste Markdown; headings, links and lists are formatted for you.</span>
            </div>
            {showMarkdownPaste && (
              <div className={styles.markdownPastePanel}>
                <label htmlFor={`${uid}-markdown-paste`} className={styles.label}>Paste Markdown content</label>
                <textarea
                  id={`${uid}-markdown-paste`}
                  className={styles.input}
                  rows={8}
                  value={markdownPaste}
                  onChange={(event) => setMarkdownPaste(event.target.value)}
                  placeholder={"# Article heading\n\nPaste your Markdown here…"}
                  spellCheck
                />
                <div className={styles.markdownPasteActions}>
                  <button type="button" className={styles.primaryBtn} onClick={() => void handleMarkdownPaste()} disabled={!markdownPaste.trim()}>
                    <ClipboardPaste size={15} />
                    Format and insert
                  </button>
                  <button type="button" className={styles.secondaryBtn} onClick={() => { setShowMarkdownPaste(false); setMarkdownPaste(""); }}>
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>

          <div ref={editorRef} contentEditable suppressContentEditableWarning className={cx(styles.editor, styles.prose)} data-placeholder="Start writing your story…" onInput={syncWords} role="textbox" aria-multiline="true" aria-label="Blog content editor" />
          <p className={styles.editorMeta}>
            {wordCount} words · ~{Math.max(1, Math.round(wordCount / 200))} min read
          </p>
        </div>

        {/* SEO */}
        <div className={styles.panel} hidden={tab !== "seo"}>
          <div className={styles.seoPanel}>
            <div className={styles.seoTop}>
              <svg className={styles.ring} viewBox="0 0 44 44" aria-hidden="true">
                <circle cx="22" cy="22" r="18" pathLength="100" className={styles.ringTrack} />
                <circle cx="22" cy="22" r="18" pathLength="100" strokeDasharray={`${seo.pct} 100`} className={styles.ringValue} />
              </svg>
              <div>
                <strong>
                  SEO Score: {seo.passed}/{seo.checks.length}
                </strong>
                <p className={styles.hint}>OpenGraph & search preview</p>
              </div>
            </div>

            <div className={styles.ogCard}>
              {form.featuredImage ? (
                <img src={form.featuredImage} alt={seo.effTitle} className={styles.ogImg} />
              ) : (
                <span className={styles.ogImg}>
                  <ImageIcon size={22} />
                </span>
              )}
              <div className={styles.ogBody}>
                <span className={styles.ogUrl}>www.samachitta.com/blog/{form.slug || "your-slug"}</span>
                <strong className={styles.ogTitle}>{seo.effTitle}</strong>
                <p className={styles.ogDesc}>{seo.effDesc}</p>
              </div>
            </div>

            <ul className={styles.seoList}>
              {seo.checks.map((c) => (
                <li key={c.label} className={c.ok ? styles.seoOk : styles.seoWarn}>
                  {c.ok ? <CheckCircle2 size={14} /> : <AlertCircle size={14} />}
                  {c.label}
                </li>
              ))}
            </ul>
          </div>

          <Field label="SEO Meta Title" htmlFor={`${uid}-mt`} hint={<Counter value={form.metaTitle.length} min={30} max={60} />}>
            <input id={`${uid}-mt`} type="text" placeholder="Recommended 30–60 characters" value={form.metaTitle} onChange={(e) => setField("metaTitle", e.target.value)} className={styles.input} />
          </Field>
          <Field label="SEO Meta Description" htmlFor={`${uid}-md`} hint={<Counter value={form.metaDescription.length} min={70} max={155} />}>
            <textarea id={`${uid}-md`} rows={2} placeholder="Recommended 70–155 characters" value={form.metaDescription} onChange={(e) => setField("metaDescription", e.target.value)} className={styles.input} />
          </Field>
          <Field label="Canonical URL" htmlFor={`${uid}-cu`}>
            <input id={`${uid}-cu`} type="url" placeholder="https://…" value={form.canonicalUrl} onChange={(e) => setField("canonicalUrl", e.target.value)} className={styles.input} />
          </Field>
        </div>

        {/* Publish */}
        <div className={styles.panel} hidden={tab !== "publish"}>
          <Field label="Status">
            <div className={styles.statusPills} role="radiogroup" aria-label="Publishing status">
              {STATUSES.map(({ value, label, icon: Icon }) => (
                <button
                  key={value}
                  type="button"
                  role="radio"
                  aria-checked={form.status === value}
                  className={cx(styles.pill, form.status === value && styles.pillActive)}
                  onClick={() => setField("status", value)}
                >
                  <Icon size={15} />
                  {label}
                </button>
              ))}
            </div>
          </Field>
          {form.status === "SCHEDULED" && (
            <Field label="Publish on" htmlFor={`${uid}-sch`}>
              <input id={`${uid}-sch`} type="datetime-local" value={form.scheduledAt} onChange={(e) => setField("scheduledAt", e.target.value)} className={styles.input} />
            </Field>
          )}
          <p className={styles.summary}>
            {form.status === "PUBLISHED" && "This post will be visible to everyone as soon as you save."}
            {form.status === "DRAFT" && "Drafts stay private — only admins can see them."}
            {form.status === "SCHEDULED" && "The post goes live automatically at the chosen time."}
          </p>
        </div>

        {/* Preview */}
        <div className={styles.panel} hidden={tab !== "preview"}>
          <article className={styles.previewCard}>
            {form.featuredImage && <img src={form.featuredImage} alt="" className={styles.previewHero} />}
            <h2>{form.title || "Untitled Blog"}</h2>
            <p className={styles.muted}>{form.excerpt}</p>
            <div className={styles.prose} dangerouslySetInnerHTML={{ __html: previewHtml }} />
          </article>
        </div>

        <div className={styles.actionsRow}>
          <button type="submit" disabled={saving} className={styles.primaryBtn}>
            {saving ? <Loader2 size={16} className={styles.spin} /> : <Save size={16} />}
            {saving ? "Saving..." : editingId ? "Update Blog" : "Save Blog Post"}
          </button>
          {(editingId || form.title) && (
            <button type="button" onClick={resetForm} className={styles.secondaryBtn}>
              <RotateCcw size={15} />
              {editingId ? "Cancel Edit" : "Reset"}
            </button>
          )}
        </div>
      </form>

      {/* ---------- Blog list ---------- */}
      <div className={styles.filters}>
        <label className={styles.searchBox}>
          <Search size={16} />
          <input type="search" placeholder="Search blogs by title…" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search blogs" />
          {search && (
            <button type="button" className={styles.clearBtn} onClick={() => setSearch("")} aria-label="Clear search">
              <X size={14} />
            </button>
          )}
        </label>
        <select value={catFilter} onChange={(e) => setCatFilter(e.target.value)} className={styles.input} aria-label="Filter by category">
          <option value="ALL">All Categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <select value={sort} onChange={(e) => setSort(e.target.value)} className={styles.input} aria-label="Sort blogs">
          {SORTS.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </select>
      </div>

      {initialLoading ? (
        <div className={styles.skeletonList}>
          {Array.from({ length: 3 }, (_, i) => (
            <span key={i} className={cx(styles.skeleton, styles.skeletonRow)} />
          ))}
        </div>
      ) : rows.length === 0 ? (
        <div className={styles.emptyState}>
          <BookOpen size={28} />
          <p>{blogs.length === 0 ? "No blogs yet — write your first post above." : "No blogs match your filters."}</p>
          {hasFilters && (
            <button type="button" className={styles.secondaryBtn} onClick={clearFilters}>
              <RotateCcw size={15} />
              Clear filters
            </button>
          )}
        </div>
      ) : (
        <>
          <div className={styles.list}>
            {rows.map((b) => {
              const meta = STATUSES.find((s) => s.value === b.status)!;
              return (
                <article key={b.id} className={cx(styles.blogCard, editingId === b.id && styles.blogEditing)}>
                  {b.featuredImage ? (
                    <img src={b.featuredImage} alt="" className={styles.blogThumb} loading="lazy" />
                  ) : (
                    <span className={styles.blogThumb}>
                      <ImageIcon size={22} />
                    </span>
                  )}
                  <div className={styles.blogInfo}>
                    <strong className={styles.blogTitle}>{b.title}</strong>
                    <span className={styles.blogMeta}>
                      <span className={cx(styles.badge, styles[meta.badge])}>
                        <meta.icon size={12} />
                        {meta.label}
                      </span>
                      <span>{b.category?.name || "Uncategorized"}</span>
                      <span>{formatDate(b.createdAt)}</span>
                    </span>
                    <span className={styles.subText}>/{b.slug}</span>
                  </div>
                  <div className={styles.rowActions}>
                    {b.status === "PUBLISHED" && (
                      <a href={`/blog/${b.slug}`} target="_blank" rel="noopener noreferrer" className={styles.iconBtn} aria-label="View blog">
                        <ExternalLink size={16} />
                      </a>
                    )}
                    <button type="button" onClick={() => handleEdit(b)} className={styles.iconBtn} aria-label="Edit blog">
                      <Pencil size={16} />
                    </button>
                    <button type="button" onClick={() => setDeleteTarget(b)} className={cx(styles.iconBtn, styles.deleteBtn)} aria-label="Delete blog">
                      <Trash2 size={16} />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>

          <nav className={styles.pager} aria-label="Blog pagination">
            <span className={styles.pageInfo}>
              {startIdx + 1}–{Math.min(startIdx + pageSize, filtered.length)} of {filtered.length}
            </span>
            <div className={styles.pagerControls}>
              <button type="button" className={styles.pageBtn} disabled={current === 1} onClick={() => setPage(current - 1)} aria-label="Previous page">
                <ChevronLeft size={16} />
              </button>
              <span className={styles.pageNumbers}>
                {pageItems(current, totalPages).map((p) =>
                  typeof p === "string" ? (
                    <span key={p} className={styles.gap}>
                      …
                    </span>
                  ) : (
                    <button key={p} type="button" className={cx(styles.pageBtn, p === current && styles.pageActive)} aria-current={p === current ? "page" : undefined} onClick={() => setPage(p)}>
                      {p}
                    </button>
                  ),
                )}
              </span>
              <span className={styles.pageCompact}>
                Page {current} / {totalPages}
              </span>
              <button type="button" className={styles.pageBtn} disabled={current === totalPages} onClick={() => setPage(current + 1)} aria-label="Next page">
                <ChevronRight size={16} />
              </button>
              <select value={pageSize} onChange={(e) => setPageSize(Number(e.target.value))} className={styles.pageSize} aria-label="Rows per page">
                {PAGE_SIZES.map((n) => (
                  <option key={n} value={n}>
                    {n} / page
                  </option>
                ))}
              </select>
            </div>
          </nav>
        </>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Blog Post"
        message={`Are you sure you want to delete "${deleteTarget?.title || "this blog"}" and its associated Google Drive images?`}
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </section>
  );
}