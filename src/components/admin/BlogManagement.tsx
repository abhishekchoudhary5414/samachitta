"use client";

import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart,
  ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import {
  AlertCircle, ArrowLeft, ArrowRight, BarChart3, Bold, BookOpen, CalendarClock, Check, CheckCircle2,
  ChevronLeft, ChevronRight, ClipboardPaste, Copy, CopyPlus, Download, ExternalLink, Eye, FileText, FileUp, FolderPlus,
  Heading2, Heading3, History, LayoutGrid, Monitor, RefreshCw, Rows3, Smartphone, Tablet, EyeOff, Send, CheckSquare, Square, Image as ImageIcon, ImagePlus, Italic, LibraryBig, Link2, List, ListOrdered,
  Lock, Pencil, PenLine, Plus, Quote, Redo2, Rocket, RotateCcw, Save, Search, SearchCheck, Trash2,
  Underline, Undo2, UploadCloud, Wand2, X, type LucideIcon,
} from "lucide-react";
import ConfirmModal from "@/components/ConfirmModal/ConfirmModal";
import { markdownToEditorHtml } from "@/lib/markdown-to-editor-html";
import { SITE_URL } from "@/lib/seo/config";
import styles from "./BlogManagement.module.css";

/* ---------- Types and constants ---------- */

type Status = "DRAFT" | "PUBLISHED" | "SCHEDULED";

interface BlogCategory { id: string; name: string; slug: string }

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
  createdAt: string;
  category: BlogCategory | null;
}

const EMPTY_FORM = {
  title: "", slug: "", excerpt: "", featuredImage: "", categoryId: "", tagsText: "",
  status: "PUBLISHED" as Status, scheduledAt: "", metaTitle: "", metaDescription: "", canonicalUrl: "",
};

const STATUSES: Array<{ value: Status; label: string; icon: LucideIcon; hint: string }> = [
  { value: "PUBLISHED", label: "Published", icon: CheckCircle2, hint: "Visible to everyone as soon as you save." },
  { value: "SCHEDULED", label: "Scheduled", icon: CalendarClock, hint: "Goes live at the time you choose." },
  { value: "DRAFT", label: "Draft", icon: FileText, hint: "Private. Only admins can see it." },
];

const STEPS: Array<{ label: string; icon: LucideIcon }> = [
  { label: "Write", icon: PenLine },
  { label: "SEO", icon: SearchCheck },
  { label: "Preview", icon: Eye },
  { label: "Post", icon: Rocket },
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

const PAGE_SIZES = [6, 12, 24];
const DRAFT_KEY = "blog-studio-draft";
const DEVICES: Array<{ value: "phone" | "tablet" | "full"; label: string; icon: LucideIcon }> = [
  { value: "phone", label: "Phone", icon: Smartphone },
  { value: "tablet", label: "Tablet", icon: Tablet },
  { value: "full", label: "Desktop", icon: Monitor },
];
const PALETTE = ["var(--primary)", "var(--water-deep)", "var(--accent)", "var(--secondary)", "var(--water)", "var(--sun)"];

/* ---------- Helpers ---------- */

const cx = (...c: Array<string | false | null | undefined>) => c.filter(Boolean).join(" ");
const slugify = (v: string) => v.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const escapeHtml = (v: string) => v.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const splitTags = (v: string) => v.split(",").map((t) => t.trim()).filter(Boolean);
const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });

/** ISO string to the local value expected by datetime-local */
const toLocalInput = (iso: string) => {
  const d = new Date(iso);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};

async function compressImage(file: File): Promise<File> {
  try {
    const img = await createImageBitmap(file);
    const scale = Math.min(1, 1600 / img.width);
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(img.width * scale);
    canvas.height = Math.round(img.height * scale);
    canvas.getContext("2d")?.drawImage(img, 0, 0, canvas.width, canvas.height);
    img.close();
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/webp", 0.82));
    return blob ? new File([blob], `${file.name.replace(/\.[^.]+$/, "")}.webp`, { type: "image/webp" }) : file;
  } catch {
    return file;
  }
}

/** Page numbers with gaps, e.g. 1 … 4 5 6 … 12 */
function pageItems(current: number, total: number): Array<number | string> {
  const pages = [...new Set([1, current - 1, current, current + 1, total])]
    .filter((p) => p >= 1 && p <= total)
    .sort((a, b) => a - b);
  return pages.flatMap((p, i) => (i && p - pages[i - 1] > 1 ? [`gap-${p}`, p] : [p]));
}

const csvCell = (v: string) => `"${(/^[=+\-@]/.test(v) ? `'${v}` : v).replace(/"/g, '""')}"`;

const toPayload = (b: BlogRow) => ({
  title: b.title, slug: b.slug, excerpt: b.excerpt, content: b.content, featuredImage: b.featuredImage,
  categoryId: b.categoryId, tags: b.tags, status: b.status, scheduledAt: b.scheduledAt,
  metaTitle: b.metaTitle || "", metaDescription: b.metaDescription || "", canonicalUrl: b.canonicalUrl || "",
});

const sendPost = (body: unknown, id?: string) =>
  fetch(id ? `/api/admin/blogs/${id}` : "/api/admin/blogs", {
    method: id ? "PATCH" : "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

/* ---------- Scenery ---------- */

type At = { x: number; y: number; s?: number };
const place = ({ x, y, s = 1 }: At) => `translate(${x} ${y}) scale(${s})`;

const Cloud = (at: At) => (
  <g transform={place(at)}>
    <path className={styles.cloud} d="M20 60a26 26 0 0 1 8-50 38 38 0 0 1 68-6 30 30 0 0 1 36 28 15 15 0 0 1-6 28Z" />
  </g>
);

const Bird = (at: At) => (
  <g transform={place(at)}><path className={styles.bird} d="M0 6q10-12 20 0q10-12 20 0" /></g>
);

const Butterfly = (at: At) => (
  <g transform={place(at)}>
    <g className={styles.float}>
      <g className={styles.flap}>
        <path className={styles.wing} d="M0 0C-18-22-30-4-14 4-24 14-8 22 0 6 8 22 24 14 14 4 30-4 18-22 0 0Z" />
      </g>
      <path className={styles.line} d="M0-4V12M0-4l-5-8M0-4l5-8" />
    </g>
  </g>
);

const Pine = (at: At) => (
  <g transform={place(at)}>
    <g className={styles.sway}>
      <path className={styles.trunk} d="M-5 0v-24h10V0Z" />
      <path className={styles.leafDark} d="M0-130l-28 46h13l-27 38h16L-58-18H58L26-46h16L15-84h13Z" />
    </g>
  </g>
);

const Tree = (at: At) => (
  <g transform={place(at)}>
    <path className={styles.trunk} d="M-9 0C-3-30-5-55-22-76l6-4L-3-60V-92h7v40l18-22 5 5C8-50 6-25 12 0Z" />
    <g className={styles.sway}>
      {[[-30, -90, 30], [28, -88, 32], [0, -122, 38], [-4, -88, 28]].map(([cx0, cy0, r]) => (
        <circle key={`${cx0}${cy0}`} cx={cx0} cy={cy0} r={r} className={styles.crown} />
      ))}
    </g>
  </g>
);

const Bamboo = (at: At) => (
  <g transform={place(at)}>
    <g className={styles.sway}>
      {[[0, 140], [18, 108], [-16, 90]].map(([x, h]) => (
        <g key={x} transform={`translate(${x} 0)`}>
          <path className={styles.stalk} d={`M0 0V${-h}`} />
          <path className={styles.leafDark} d={`M0 ${-h}q24-18 36-4-18 14-36 4ZM0 ${30 - h}q-24-18-36-4 18 14 36 4Z`} />
        </g>
      ))}
    </g>
  </g>
);

const Lotus = (at: At) => (
  <g transform={place(at)}>
    <g className={styles.float}>
      <ellipse cy="5" rx="30" ry="7" className={styles.pad} />
      {[-70, 70, -45, 45, -22, 22, 0].map((r) => (
        <path key={r} d="M0 0C-9-8-8-22 0-30 8-22 9-8 0 0Z" transform={`rotate(${r})`} className={styles.petal} />
      ))}
    </g>
  </g>
);

const Koi = (at: At) => (
  <g transform={place(at)}>
    <g className={styles.swim}>
      <path className={styles.koi} d="M-22 0C-8-12 16-10 26 0 16 10-8 12-22 0l-14 10 4-10-4-10Z" />
      <circle cx="17" cy="-2" r="2" className={styles.ink} />
    </g>
  </g>
);

const Meditator = (at: At) => (
  <g transform={place(at)}>
    {[78, 60].map((r) => <circle key={r} cy="-58" r={r} className={styles.breath} />)}
    <path className={styles.rock} d="M-70 16C-62-8-30-12 0-12s64 4 72 28Z" />
    <g className={styles.float}>
      <path className={styles.legs} d="M-52-4c6-18 30-20 52-14 22-6 46-4 52 14-22 12-82 12-104 0Z" />
      <path className={styles.robe} d="M-22-18c-3-30 4-50 22-54 18 4 25 24 22 54-14 7-30 7-44 0Z" />
      <path className={styles.arm} d="M-18-58q-20 26-22 40l28 6M18-58q20 26 22 40l-28 6" />
      <circle cx="-12" cy="-11" r="5" className={styles.skin} />
      <circle cx="12" cy="-11" r="5" className={styles.skin} />
      <path className={styles.skin} d="M-5-78h10v9H-5Z" />
      <circle cy="-90" r="15" className={styles.skin} />
      <path className={styles.hair} d="M-16-90c0-22 32-22 32 0-6-10-26-10-32 0Z" />
      <circle cy="-108" r="7" className={styles.hair} />
      <path className={styles.line} d="M-9-89q4 3 7 0M2-89q4 3 7 0M-4-82q4 3 8 0" />
    </g>
  </g>
);

/** Two compositions so nothing is ever cropped: narrow for phones, wide for larger screens */
function Scene({ children }: { children: (width: number) => React.ReactNode }) {
  return (
    <>
      {[480, 1200].map((w) => (
        <svg key={w} className={cx(styles.scene, w === 480 ? styles.narrow : styles.wide)} viewBox={`0 0 ${w} 300`} preserveAspectRatio="xMidYMax meet" aria-hidden="true">
          {children(w)}
        </svg>
      ))}
    </>
  );
}

const SkyScene = () => (
  <Scene>
    {(w) => (
      <>
        <g transform={`translate(${w * 0.76} 92)`}>
          {[80, 62, 46].map((r) => <circle key={r} r={r} className={styles.breath} />)}
          <circle r="32" className={styles.sun} />
        </g>
        <Cloud x={w * 0.05} y={40} />
        <Cloud x={w * 0.4} y={20} s={0.65} />
        <Bird x={w * 0.3} y={90} />
        <Bird x={w * 0.56} y={66} s={0.7} />
        <g transform={`scale(${w / 1200} 1)`}>
          <path className={styles.mountain} d="M0 300 210 120l130 110L560 80l220 170 170-130 250 180Z" />
          <path className={styles.snow} d="m560 80 52 40-24-4-20 18-22-16-30 8ZM210 120l38 32-20-4-18 14-22-14-18 6Z" />
          <path className={styles.hillFar} d="M0 250q200-70 420-20t420-10 360-10v90H0Z" />
          <path className={styles.hillNear} d="M0 280q300-45 600-10t600-12v42H0Z" />
        </g>
        <Pine x={w * 0.1} y={285} s={0.8} />
        <Pine x={w * 0.18} y={290} s={0.55} />
        <Meditator x={w * 0.5} y={278} />
        <Pine x={w * 0.88} y={285} s={0.75} />
        <Butterfly x={w * 0.66} y={190} />
      </>
    )}
  </Scene>
);

const GroundScene = () => (
  <Scene>
    {(w) => (
      <>
        <g transform={`scale(${w / 1200} 1)`}>
          <path className={styles.hillFar} d="M0 170q240-90 480-30t440-20 280 20v160H0Z" />
          <path className={styles.hillNear} d="M0 215q260-60 560-10t640-20v115H0Z" />
          <path className={styles.water} d="M0 245q600-35 1200 0v55H0Z" />
          {[262, 282].map((y) => <path key={y} className={styles.wave} d={`M0 ${y}q25-8 50 0${"t50 0".repeat(23)}`} />)}
        </g>
        <Tree x={w * 0.1} y={232} s={1.15} />
        <Bamboo x={w * 0.9} y={240} />
        <Pine x={w * 0.78} y={225} s={0.7} />
        <Lotus x={w * 0.3} y={270} />
        <Lotus x={w * 0.42} y={286} s={0.7} />
        <Lotus x={w * 0.7} y={272} s={0.9} />
        <Koi x={w * 0.54} y={275} />
        <Butterfly x={w * 0.24} y={130} s={0.8} />
        <Butterfly x={w * 0.68} y={150} s={0.6} />
      </>
    )}
  </Scene>
);

/* ---------- Small components ---------- */

const Sk = ({ className }: { className?: string }) => <span className={cx(styles.sk, className)} aria-hidden="true" />;

function CardSkeleton({ label }: { label: string }) {
  return (
    <div className={styles.card} role="status" aria-label={label}>
      <Sk className={styles.cover} />
      <div className={styles.cardBody}>
        <Sk className={styles.skTitle} />
        <Sk className={styles.skLine} />
        <Sk className={styles.skShort} />
      </div>
    </div>
  );
}

function Field({ label, htmlFor, note, children }: { label: string; htmlFor?: string; note?: string; children: React.ReactNode }) {
  return (
    <div className={styles.field}>
      <div className={styles.labelRow}>
        <label htmlFor={htmlFor}>{label}</label>
        {note && <small>{note}</small>}
      </div>
      {children}
    </div>
  );
}

function ChartCard({ title, empty, children }: { title: string; empty: boolean; children: React.ReactElement }) {
  return (
    <article className={styles.chartCard}>
      <h3>{title}</h3>
      {empty ? <p className={styles.muted}>Nothing to chart yet.</p> : (
        <div className={styles.chartBox}>
          <ResponsiveContainer width="100%" height="100%">{children}</ResponsiveContainer>
        </div>
      )}
    </article>
  );
}

/* ---------- Main component ---------- */

export default function BlogManagement() {
  const uid = useId().replace(/:/g, "");
  const topRef = useRef<HTMLElement>(null);
  const editorRef = useRef<HTMLDivElement>(null);
  const rangeRef = useRef<Range | null>(null);

  const [blogs, setBlogs] = useState<BlogRow[]>([]);
  const [categories, setCategories] = useState<BlogCategory[]>([]);
  const [loading, setLoading] = useState(true);

  const [view, setView] = useState<"library" | "composer">("library");
  const [insights, setInsights] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | Status>("ALL");
  const [catFilter, setCatFilter] = useState("ALL");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(PAGE_SIZES[0]);

  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [step, setStep] = useState(0);
  const [content, setContent] = useState({ words: 0, hasImage: false });
  const [previewHtml, setPreviewHtml] = useState("");
  const [showPaste, setShowPaste] = useState(false);
  const [paste, setPaste] = useState("");
  const [linkUrl, setLinkUrl] = useState<string | null>(null);
  const [newCategory, setNewCategory] = useState("");
  const [dragging, setDragging] = useState(false);

  const [busy, setBusy] = useState({ featured: false, inline: false, category: false, importing: false, saving: false });
  const [deleteTarget, setDeleteTarget] = useState<BlogRow | null>(null);
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const [flash, setFlash] = useState({ list: false, step: false });
  const [busyIds, setBusyIds] = useState<string[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [bulkDelete, setBulkDelete] = useState(false);
  const [layout, setLayout] = useState<"grid" | "rows">("grid");
  const [device, setDevice] = useState<(typeof DEVICES)[number]["value"]>("full");
  const [recovery, setRecovery] = useState<{ form: typeof EMPTY_FORM; html: string; editingId: string | null } | null>(null);
  const timers = useRef<Partial<Record<"list" | "step", number>>>({});

  const setField = <K extends keyof typeof EMPTY_FORM>(key: K, value: (typeof EMPTY_FORM)[K]) =>
    setForm((p) => ({ ...p, [key]: value }));
  const setFlag = (key: keyof typeof busy, value: boolean) => setBusy((p) => ({ ...p, [key]: value }));
  const notify = useCallback((ok: boolean, text: string) => setNotice({ ok, text }), []);
  /** Short skeleton between views, steps and pages */
  const pulse = useCallback((key: "list" | "step") => {
    window.clearTimeout(timers.current[key]);
    setFlash((p) => ({ ...p, [key]: true }));
    timers.current[key] = window.setTimeout(() => setFlash((p) => ({ ...p, [key]: false })), 450);
  }, []);
  const scrollTop = () => topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });

  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(null), 5000);
    return () => clearTimeout(t);
  }, [notice]);

  const loadData = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/blogs");
      if (!res.ok) throw new Error();
      const data = await res.json();
      setBlogs(data.blogs || []);
      setCategories(data.categories || []);
    } catch {
      notify(false, "Could not load posts. Refresh the page to try again.");
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => { loadData(); }, [loadData]);
  useEffect(() => {
    setPage(1);
    setSelected([]);
  }, [search, statusFilter, catFilter, sort, pageSize]);
  useEffect(() => pulse("list"), [search, statusFilter, catFilter, sort, pageSize, page, layout, view, pulse]);

  /* ----- Autosave and recovery ----- */

  useEffect(() => {
    try {
      const saved = localStorage.getItem(DRAFT_KEY);
      if (saved) setRecovery(JSON.parse(saved));
    } catch {
      /* storage unavailable */
    }
  }, []);

  useEffect(() => {
    if (!form.title && !content.words && !content.hasImage) return;
    const t = setTimeout(() => {
      try {
        localStorage.setItem(DRAFT_KEY, JSON.stringify({ form, editingId, html: editorRef.current?.innerHTML || "" }));
      } catch {
        /* storage full or unavailable */
      }
    }, 800);
    return () => clearTimeout(t);
  }, [form, content, editingId]);

  const dropDraft = () => {
    setRecovery(null);
    try {
      localStorage.removeItem(DRAFT_KEY);
    } catch {
      /* storage unavailable */
    }
  };

  /* ----- Editor ----- */

  const syncContent = () => {
    const html = editorRef.current?.innerHTML || "";
    const text = html.replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").trim();
    setContent({ words: text ? text.split(/\s+/).length : 0, hasImage: html.includes("<img") });
  };

  const setEditorHtml = (html: string) => {
    if (editorRef.current) editorRef.current.innerHTML = html;
    rangeRef.current = null;
    syncContent();
  };

  const saveRange = () => {
    const sel = window.getSelection();
    if (sel?.rangeCount && editorRef.current?.contains(sel.anchorNode)) rangeRef.current = sel.getRangeAt(0).cloneRange();
  };

  const exec = (cmd: string, value?: string) => {
    editorRef.current?.focus();
    if (rangeRef.current) {
      const sel = window.getSelection();
      sel?.removeAllRanges();
      sel?.addRange(rangeRef.current);
    }
    document.execCommand(cmd, false, value);
    saveRange();
    syncContent();
  };

  const insertLink = () => {
    if (linkUrl?.trim()) exec("createLink", linkUrl.trim());
    setLinkUrl(null);
  };

  const applyMarkdown = (markdown: string) => {
    const md = markdown.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
    if (!md.trim()) return notify(false, "The Markdown content is empty.");
    setEditorHtml(markdownToEditorHtml(md, "blog"));
    const title = md.match(/^#\s+(.+)$/m)?.[1]?.trim();
    if (title) setForm((p) => (p.title.trim() ? p : { ...p, title, slug: p.slug || slugify(title) }));
    setShowPaste(false);
    setPaste("");
    notify(true, "Markdown imported. Check the formatting before you continue.");
  };

  const importFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!/\.(md|markdown)$/i.test(file.name)) return notify(false, "Choose a .md or .markdown file.");
    if (file.size > 1024 * 1024) return notify(false, "Markdown files must be 1 MB or smaller.");
    setFlag("importing", true);
    try {
      applyMarkdown(await file.text());
    } catch {
      notify(false, "Could not read that Markdown file.");
    } finally {
      setFlag("importing", false);
    }
  };

  const upload = async (file: File, target: "featured" | "inline") => {
    setFlag(target, true);
    try {
      const compressed = await compressImage(file);
      const fd = new FormData();
      fd.append("file", compressed);
      fd.append("altText", form.title || compressed.name);
      if (editingId) fd.append("blogId", editingId);
      const res = await fetch("/api/admin/blogs/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) return notify(false, data.error || "Image upload failed.");
      if (target === "featured") setField("featuredImage", data.image.imageUrl);
      else exec("insertHTML", `<figure><img src="${escapeHtml(data.image.imageUrl)}" alt="${escapeHtml(form.title || "Blog image")}" loading="lazy" /></figure>`);
      notify(true, "Image uploaded to Google Drive.");
    } catch {
      notify(false, "Image upload failed. Try again.");
    } finally {
      setFlag(target, false);
    }
  };

  const pickImage = (target: "featured" | "inline") => (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (file) upload(file, target);
  };

  const addCategory = async () => {
    if (!newCategory.trim() || busy.category) return;
    setFlag("category", true);
    try {
      const res = await fetch("/api/admin/blogs/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newCategory.trim() }),
      });
      if (!res.ok) throw new Error();
      const { category } = await res.json();
      setCategories((p) => [...p, category]);
      setField("categoryId", category.id);
      setNewCategory("");
      notify(true, `Category "${category.name}" added.`);
    } catch {
      notify(false, "Could not create the category.");
    } finally {
      setFlag("category", false);
    }
  };

  /* ----- Steps ----- */

  const tags = useMemo(() => splitTags(form.tagsText), [form.tagsText]);

  const missing: Array<Array<{ id: string; label: string }>> = [
    [
      !form.title.trim() && { id: "title", label: "Title" },
      !form.slug.trim() && { id: "slug", label: "URL slug" },
      !form.excerpt.trim() && { id: "excerpt", label: "Excerpt" },
      !content.words && !content.hasImage && { id: "content", label: "Story content" },
    ],
    [
      !form.metaTitle.trim() && { id: "mt", label: "Meta title" },
      !form.metaDescription.trim() && { id: "md", label: "Meta description" },
      !!form.canonicalUrl && !/^https?:\/\/\S+$/.test(form.canonicalUrl) && { id: "cu", label: "Valid canonical URL" },
    ],
    [],
    [
      form.status === "SCHEDULED" && !(new Date(form.scheduledAt).getTime() > Date.now()) && { id: "sch", label: "A future date and time" },
    ],
  ].map((list) => list.filter(Boolean) as Array<{ id: string; label: string }>);

  const canReach = (i: number) => !!editingId || missing.slice(0, i).every((m) => !m.length);

  const goTo = (i: number) => {
    if (!canReach(i)) return;
    if (i === 2) setPreviewHtml(editorRef.current?.innerHTML || "");
    setStep(i);
    pulse("step");
    scrollTop();
  };

  const seoChecks = [
    { ok: form.metaTitle.length >= 30 && form.metaTitle.length <= 60, label: "Meta title is 30 to 60 characters" },
    { ok: form.metaDescription.length >= 70 && form.metaDescription.length <= 155, label: "Meta description is 70 to 155 characters" },
    { ok: !!form.featuredImage, label: "Featured image for social previews" },
    { ok: content.words >= 300, label: "Story has 300 words or more" },
    { ok: tags.length > 0, label: "At least one tag" },
  ];
  const seoScore = seoChecks.filter((c) => c.ok).length;

  const fillSeo = () =>
    setForm((p) => ({
      ...p,
      metaTitle: p.metaTitle || p.title.slice(0, 60),
      metaDescription: p.metaDescription || p.excerpt.slice(0, 155),
      canonicalUrl: p.canonicalUrl || (p.slug ? `${SITE_URL}/blog/${encodeURIComponent(p.slug)}` : ""),
    }));

  /* ----- Post actions ----- */

  const resetForm = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setEditorHtml("");
    setStep(0);
    setShowPaste(false);
    setPaste("");
    setLinkUrl(null);
    dropDraft();
  };

  const openComposer = () => {
    if (editingId) resetForm();
    setView("composer");
    pulse("step");
    scrollTop();
  };

  const editPost = (b: BlogRow) => {
    setRecovery(null);
    pulse("step");
    setEditingId(b.id);
    setForm({
      title: b.title,
      slug: b.slug,
      excerpt: b.excerpt,
      featuredImage: b.featuredImage || "",
      categoryId: b.categoryId || "",
      tagsText: b.tags.join(", "),
      status: b.status,
      scheduledAt: b.scheduledAt ? toLocalInput(b.scheduledAt) : "",
      metaTitle: b.metaTitle || "",
      metaDescription: b.metaDescription || "",
      canonicalUrl: b.canonicalUrl || "",
    });
    setEditorHtml(b.content);
    setStep(0);
    setView("composer");
    scrollTop();
  };

  const save = async (status: Status) => {
    setFlag("saving", true);
    try {
      const { tagsText, ...rest } = form;
      const res = await sendPost({
          ...rest,
          status,
          tags: splitTags(tagsText),
          content: editorRef.current?.innerHTML || "",
          featuredImage: form.featuredImage || null,
          categoryId: form.categoryId || null,
          scheduledAt: status === "SCHEDULED" ? new Date(form.scheduledAt).toISOString() : null,
        }, editingId ?? undefined);
      const data = await res.json();
      if (!res.ok) return notify(false, data.error || "Could not save the post.");
      notify(true, status === "PUBLISHED" ? "Post published." : status === "SCHEDULED" ? "Post scheduled." : "Draft saved.");
      resetForm();
      setView("library");
      scrollTop();
      setLoading(true);
      await loadData();
    } catch {
      notify(false, "Could not save the post. Try again.");
    } finally {
      setFlag("saving", false);
    }
  };

  const uploading = busy.featured || busy.inline || busy.importing;

  const handleShortcut = (e: React.KeyboardEvent) => {
    if (!(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== "s") return;
    e.preventDefault();
    if (busy.saving || uploading) return;
    if (editingId && missing.every((m) => !m.length)) save(form.status);
    else if (!editingId && form.title.trim() && form.slug.trim() && form.excerpt.trim()) save("DRAFT");
    else notify(false, "Fill in the required fields before saving.");
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (stepBusy || uploading || missing[step].length) return;
    if (step < 3) goTo(step + 1);
    else if (missing.every((m) => !m.length)) save(form.status);
    else notify(false, "Some earlier steps are incomplete. Check Write and SEO.");
  };

  const removePosts = async (ids: string[]) => {
    setBusyIds(ids);
    try {
      const results = await Promise.allSettled(ids.map(async (id) => {
        const res = await fetch(`/api/admin/blogs/${id}`, { method: "DELETE" });
        if (!res.ok) throw new Error();
      }));
      const failed = results.filter((r) => r.status === "rejected").length;
      if (editingId && ids.includes(editingId)) resetForm();
      setSelected([]);
      await loadData();
      notify(!failed, failed ? `${failed} of ${ids.length} could not be deleted.` : ids.length > 1 ? `${ids.length} posts deleted.` : "Post deleted.");
    } finally {
      setBusyIds([]);
    }
  };

  const runOnCard = async (id: string, task: () => Promise<Response>, done: string) => {
    setBusyIds([id]);
    try {
      const res = await task();
      if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error);
      await loadData();
      notify(true, done);
    } catch (e) {
      notify(false, (e as Error).message || "That did not work. Try again.");
    } finally {
      setBusyIds([]);
    }
  };

  const togglePublish = (b: BlogRow) => {
    const status: Status = b.status === "PUBLISHED" ? "DRAFT" : "PUBLISHED";
    runOnCard(b.id, () => sendPost({ ...toPayload(b), status, scheduledAt: null }, b.id), status === "DRAFT" ? "Post unpublished." : "Post published.");
  };

  const duplicate = (b: BlogRow) =>
    runOnCard(b.id, () => sendPost({
      ...toPayload(b), title: `${b.title} (copy)`, slug: `${b.slug}-copy-${Date.now().toString(36)}`,
      status: "DRAFT", scheduledAt: null, featuredImage: null, canonicalUrl: "",
    }), "Draft copy created.");

  const copyLink = async (slug: string) => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/blog/${slug}`);
      notify(true, "Link copied.");
    } catch {
      notify(false, "Could not copy the link.");
    }
  };

  const exportCsv = () => {
    const lines = [["Title", "Slug", "Status", "Category", "Tags", "Created"], ...filtered.map((b) =>
      [b.title, b.slug, b.status, b.category?.name || "", b.tags.join("; "), formatDate(b.createdAt)])];
    const url = URL.createObjectURL(new Blob([lines.map((l) => l.map(csvCell).join(",")).join("\n")], { type: "text/csv" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: "blog-posts.csv" });
    a.click();
    URL.revokeObjectURL(url);
  };

  const refresh = async () => {
    setLoading(true);
    await loadData();
  };

  const restoreDraft = () => {
    if (!recovery) return;
    setForm(recovery.form);
    setEditingId(recovery.editingId);
    setEditorHtml(recovery.html);
    setStep(0);
    setRecovery(null);
    setView("composer");
    pulse("step");
  };

  const toggleSelect = (id: string) => setSelected((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));

  /* ----- Derived data ----- */

  const stats = useMemo(() => {
    const count: Record<Status, number> = { PUBLISHED: 0, DRAFT: 0, SCHEDULED: 0 };
    const cats = new Map<string, number>();
    const tagMap = new Map<string, number>();
    const now = new Date();
    const months = Array.from({ length: 6 }, (_, i) => {
      const d = new Date(now.getFullYear(), now.getMonth() - 5 + i, 1);
      return { key: `${d.getFullYear()}-${d.getMonth()}`, label: d.toLocaleString(undefined, { month: "short" }), created: 0 };
    });
    blogs.forEach((b) => {
      count[b.status] += 1;
      const cat = b.category?.name || "Uncategorized";
      cats.set(cat, (cats.get(cat) || 0) + 1);
      b.tags.forEach((t) => tagMap.set(t, (tagMap.get(t) || 0) + 1));
      const d = new Date(b.createdAt);
      const month = months.find((m) => m.key === `${d.getFullYear()}-${d.getMonth()}`);
      if (month) month.created += 1;
    });
    const top = (m: Map<string, number>) =>
      [...m].map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value).slice(0, 6);
    return { count, months, categories: top(cats), tags: top(tagMap) };
  }, [blogs]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return blogs
      .filter((b) =>
        (!q || b.title.toLowerCase().includes(q)) &&
        (statusFilter === "ALL" || b.status === statusFilter) &&
        (catFilter === "ALL" || b.categoryId === catFilter))
      .sort((a, b) =>
        sort === "title"
          ? a.title.localeCompare(b.title)
          : (Date.parse(a.createdAt) - Date.parse(b.createdAt)) * (sort === "oldest" ? 1 : -1));
  }, [blogs, search, statusFilter, catFilter, sort]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const current = Math.min(page, totalPages);
  const rows = filtered.slice((current - 1) * pageSize, current * pageSize);
  const pageIds = rows.map((b) => b.id);
  const allSelected = !!pageIds.length && pageIds.every((id) => selected.includes(id));
  const listBusy = loading || flash.list;
  const stepBusy = busy.saving || flash.step;
  const statusData = STATUSES.map((s) => ({ name: s.label, value: stats.count[s.value] })).filter((d) => d.value);

  const finalLabel = editingId ? "Update post"
    : form.status === "PUBLISHED" ? "Publish post"
    : form.status === "SCHEDULED" ? "Schedule post" : "Save draft";

  const ringBars = (data: Array<{ name: string; value: number }>) => (
    <BarChart data={data} layout="vertical">
      <XAxis type="number" hide allowDecimals={false} />
      <YAxis type="category" dataKey="name" width={90} tickLine={false} axisLine={false} />
      <Tooltip cursor={false} />
      <Bar dataKey="value" name="Posts" radius={8} maxBarSize={18}>
        {data.map((d, i) => <Cell key={d.name} fill={PALETTE[i % PALETTE.length]} />)}
      </Bar>
    </BarChart>
  );

  const input = (id: string, value: string, onChange: (v: string) => void, placeholder: string) => (
    <input id={`${uid}-${id}`} className={styles.input} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
  );

  /* ---------- Render ---------- */

  return (
    <section ref={topRef} className={styles.section} aria-labelledby={`${uid}-heading`}>
      <div className={styles.hero}>
        <header className={styles.header}>
          <div>
            <h2 id={`${uid}-heading`}>Blog studio</h2>
            <p>Share mindful stories with your community.</p>
          </div>
          <nav className={styles.switch} aria-label="Blog sections">
            <button type="button" className={cx(view === "library" && styles.on)} onClick={() => setView("library")}>
              <LibraryBig size={17} /> Posts
            </button>
            <button type="button" className={cx(view === "composer" && styles.on)} onClick={openComposer}>
              <Plus size={17} /> {editingId ? "New post" : "Add blog"}
            </button>
            {editingId && view === "library" && (
              <button type="button" onClick={() => setView("composer")}><Pencil size={17} /> Resume edit</button>
            )}
          </nav>
        </header>
        <SkyScene />
      </div>

      <div className={styles.shell}>
        {recovery && view === "library" && (
          <div className={styles.banner}>
            <History size={20} />
            <span>Unsaved work found: <strong>{recovery.form.title || "Untitled post"}</strong></span>
            <button type="button" className={styles.primaryBtn} onClick={restoreDraft}>Restore</button>
            <button type="button" className={styles.ghostBtn} onClick={dropDraft}>Delete it</button>
          </div>
        )}

        {notice && (
          <div className={cx(styles.toast, !notice.ok && styles.toastError)} role="status">
            {notice.ok ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
            <span>{notice.text}</span>
            <button type="button" className={styles.iconBtn} onClick={() => setNotice(null)} aria-label="Dismiss"><X size={16} /></button>
          </div>
        )}

        {/* ===== Library ===== */}
        <div hidden={view !== "library"} className={styles.stack}>
          <div className={styles.stats}>
            {loading ? Array.from({ length: 4 }, (_, i) => <Sk key={i} className={styles.skStat} />) : (
              [{ value: "ALL" as const, label: "All posts", icon: BookOpen }, ...STATUSES].map(({ value, label, icon: Icon }) => (
                <button key={value} type="button" className={cx(styles.stat, statusFilter === value && styles.on)} aria-pressed={statusFilter === value} onClick={() => setStatusFilter(value)}>
                  <Icon size={20} />
                  <strong>{value === "ALL" ? blogs.length : stats.count[value]}</strong>
                  <span>{label}</span>
                </button>
              ))
            )}
          </div>

          <button type="button" className={styles.ghostBtn} aria-expanded={insights} onClick={() => setInsights((v) => !v)}>
            <BarChart3 size={16} /> {insights ? "Hide insights" : "Show insights"}
          </button>

          {insights && (
            <div className={styles.charts}>
              {loading ? Array.from({ length: 4 }, (_, i) => <Sk key={i} className={styles.skChart} />) : (
                <>
                  <ChartCard title="Posts created" empty={!blogs.length}>
                    <AreaChart data={stats.months} margin={{ left: -24, right: 8, top: 8 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} />
                      <XAxis dataKey="label" tickLine={false} axisLine={false} />
                      <YAxis allowDecimals={false} tickLine={false} axisLine={false} />
                      <Tooltip />
                      <Area dataKey="created" name="Created" type="monotone" stroke="var(--primary)" fill="var(--primary-glow)" />
                    </AreaChart>
                  </ChartCard>
                  <ChartCard title="Status mix" empty={!statusData.length}>
                    <PieChart>
                      <Pie data={statusData} dataKey="value" nameKey="name" innerRadius="55%" outerRadius="85%" paddingAngle={3}>
                        {statusData.map((d, i) => <Cell key={d.name} fill={PALETTE[i]} />)}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ChartCard>
                  <ChartCard title="Top tags" empty={!stats.tags.length}>{ringBars(stats.tags)}</ChartCard>
                  <ChartCard title="Categories" empty={!stats.categories.length}>{ringBars(stats.categories)}</ChartCard>
                </>
              )}
            </div>
          )}

          <div className={styles.filters}>
            <label className={styles.search}>
              <Search size={17} />
              <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by title" aria-label="Search posts" />
            </label>
            <select className={styles.input} value={catFilter} onChange={(e) => setCatFilter(e.target.value)} aria-label="Category">
              <option value="ALL">All categories</option>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <select className={styles.input} value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort">
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
              <option value="title">Title A to Z</option>
            </select>
          </div>

          <div className={styles.tools}>
            <button type="button" className={styles.ghostBtn} onClick={() => setSelected(allSelected ? [] : pageIds)} disabled={!rows.length}>
              {allSelected ? <CheckSquare size={16} /> : <Square size={16} />} Select page
            </button>
            {selected.length > 0 && (
              <button type="button" className={cx(styles.ghostBtn, styles.danger)} onClick={() => setBulkDelete(true)} disabled={!!busyIds.length}>
                <Trash2 size={16} /> Delete {selected.length}
              </button>
            )}
            <span className={styles.spacer} />
            <button type="button" className={styles.iconBtn} onClick={refresh} disabled={loading} title="Refresh" aria-label="Refresh posts"><RefreshCw size={17} /></button>
            <button type="button" className={styles.iconBtn} onClick={exportCsv} disabled={!filtered.length} title="Export CSV" aria-label="Export CSV"><Download size={17} /></button>
            <button type="button" className={styles.iconBtn} onClick={() => setLayout(layout === "grid" ? "rows" : "grid")} title="Change layout" aria-label="Change layout">
              {layout === "grid" ? <Rows3 size={17} /> : <LayoutGrid size={17} />}
            </button>
          </div>

          {listBusy ? (
            <div className={cx(styles.grid, layout === "rows" && styles.rows)}>{Array.from({ length: Math.min(rows.length || 3, 6) }, (_, i) => <CardSkeleton key={i} label="Loading posts" />)}</div>
          ) : !rows.length ? (
            <div className={styles.empty}>
              <BookOpen size={32} />
              <p>{blogs.length ? "No posts match your filters." : "No posts yet. Write your first story."}</p>
              <button type="button" className={styles.primaryBtn} onClick={blogs.length ? () => { setSearch(""); setStatusFilter("ALL"); setCatFilter("ALL"); } : openComposer}>
                {blogs.length ? <><RotateCcw size={16} /> Clear filters</> : <><Plus size={16} /> Add blog</>}
              </button>
            </div>
          ) : (
            <div className={cx(styles.grid, layout === "rows" && styles.rows)}>
              {rows.map((b) => {
                if (busyIds.includes(b.id)) return <CardSkeleton key={b.id} label="Updating post" />;
                const meta = STATUSES.find((s) => s.value === b.status)!;
                return (
                  <article key={b.id} className={cx(styles.card, selected.includes(b.id) && styles.picked)}>
                    <div className={styles.cover}>
                      {b.featuredImage ? <img src={b.featuredImage} alt="" loading="lazy" /> : <ImageIcon size={28} />}
                      <span className={styles.badge}><meta.icon size={13} /> {meta.label}</span>
                      <button type="button" className={styles.pick} onClick={() => toggleSelect(b.id)} aria-pressed={selected.includes(b.id)} aria-label={`Select ${b.title}`}>
                        {selected.includes(b.id) ? <CheckSquare size={18} /> : <Square size={18} />}
                      </button>
                    </div>
                    <div className={styles.cardBody}>
                      <h3>{b.title}</h3>
                      <p className={styles.muted}>{b.category?.name || "Uncategorized"}, {formatDate(b.createdAt)}</p>
                      <div className={styles.cardActions}>
                        <button type="button" className={styles.ghostBtn} onClick={() => editPost(b)} disabled={busy.saving || uploading}><Pencil size={15} /> Edit</button>
                        {b.status === "PUBLISHED" && (
                          <>
                            <a className={styles.iconBtn} href={`/blog/${b.slug}`} target="_blank" rel="noopener noreferrer" title="View" aria-label="View post"><ExternalLink size={17} /></a>
                            <button type="button" className={styles.iconBtn} onClick={() => copyLink(b.slug)} title="Copy link" aria-label="Copy link"><Copy size={17} /></button>
                          </>
                        )}
                        <button type="button" className={styles.iconBtn} onClick={() => togglePublish(b)} disabled={!!busyIds.length} title={b.status === "PUBLISHED" ? "Unpublish" : "Publish now"} aria-label={b.status === "PUBLISHED" ? "Unpublish" : "Publish now"}>
                          {b.status === "PUBLISHED" ? <EyeOff size={17} /> : <Send size={17} />}
                        </button>
                        <button type="button" className={styles.iconBtn} onClick={() => duplicate(b)} disabled={!!busyIds.length} title="Duplicate" aria-label="Duplicate post"><CopyPlus size={17} /></button>
                        <button type="button" className={cx(styles.iconBtn, styles.danger)} onClick={() => setDeleteTarget(b)} disabled={!!busyIds.length} title="Delete" aria-label="Delete post"><Trash2 size={17} /></button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {!loading && filtered.length > 0 && (
            <nav className={styles.pager} aria-label="Pagination">
              <span className={styles.muted}>{(current - 1) * pageSize + 1}–{Math.min(current * pageSize, filtered.length)} of {filtered.length}</span>
              <div className={styles.pages}>
                <button type="button" className={styles.iconBtn} disabled={current === 1} onClick={() => setPage(current - 1)} aria-label="Previous page"><ChevronLeft size={18} /></button>
                {pageItems(current, totalPages).map((p) => typeof p === "string" ? <span key={p}>…</span> : (
                  <button key={p} type="button" className={cx(styles.iconBtn, p === current && styles.on)} aria-current={p === current ? "page" : undefined} onClick={() => setPage(p)}>{p}</button>
                ))}
                <button type="button" className={styles.iconBtn} disabled={current === totalPages} onClick={() => setPage(current + 1)} aria-label="Next page"><ChevronRight size={18} /></button>
              </div>
              <select className={styles.input} value={pageSize} onChange={(e) => setPageSize(Number(e.target.value))} aria-label="Posts per page">
                {PAGE_SIZES.map((n) => <option key={n} value={n}>{n} per page</option>)}
              </select>
            </nav>
          )}
        </div>

        {/* ===== Composer ===== */}
        <form hidden={view !== "composer"} className={styles.composer} onSubmit={handleSubmit} onKeyDown={handleShortcut} noValidate>
          <ol className={styles.steps}>
            {STEPS.map(({ label, icon: Icon }, i) => {
              const done = i < step && !missing[i].length;
              return (
                <li key={label} className={cx(done && styles.done, i === step && styles.on)}>
                  <button type="button" onClick={() => goTo(i)} disabled={!canReach(i) || busy.saving} aria-current={i === step ? "step" : undefined}>
                    <span>{done ? <Check size={18} /> : canReach(i) ? <Icon size={18} /> : <Lock size={16} />}</span>
                    {label}
                  </button>
                </li>
              );
            })}
          </ol>

          {stepBusy && (
            <div className={styles.panel} role="status" aria-label={busy.saving ? "Saving post" : "Loading step"}>
              <Sk className={styles.skHero} />
              <Sk className={styles.skTitle} />
              <Sk className={styles.skLine} />
              <Sk className={styles.skShort} />
            </div>
          )}

          {/* Step 1: Write (stays mounted so the editor keeps its content) */}
          <div className={styles.panel} hidden={step !== 0 || stepBusy}>
            <Field label="Title" htmlFor={`${uid}-title`}>
              {input("title", form.title, (v) => setForm((p) => ({ ...p, title: v, slug: editingId ? p.slug : slugify(v) })), "A mindful morning routine")}
            </Field>
            <Field label="URL slug" htmlFor={`${uid}-slug`}>
              {input("slug", form.slug, (v) => setField("slug", v), "a-mindful-morning-routine")}
            </Field>
            <Field label="Excerpt" htmlFor={`${uid}-excerpt`}>
              <textarea id={`${uid}-excerpt`} className={styles.input} rows={3} value={form.excerpt} onChange={(e) => setField("excerpt", e.target.value)} placeholder="Short description shown in blog lists" />
            </Field>

            <Field label="Featured image">
              {busy.featured ? (
                <div role="status" aria-label="Uploading image"><Sk className={styles.skHero} /></div>
              ) : form.featuredImage ? (
                <div className={styles.featured}>
                  <img src={form.featuredImage} alt="Featured preview" />
                  <button type="button" className={styles.iconBtn} onClick={() => setField("featuredImage", "")} aria-label="Remove image"><X size={16} /></button>
                </div>
              ) : (
                <label
                  className={cx(styles.drop, dragging && styles.on)}
                  onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
                  onDragLeave={() => setDragging(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDragging(false);
                    const file = e.dataTransfer.files?.[0];
                    if (file?.type.startsWith("image/")) upload(file, "featured");
                  }}
                >
                  <UploadCloud size={30} />
                  <span>Tap or drop an image to upload</span>
                  <input type="file" accept="image/*" className={styles.srOnly} onChange={pickImage("featured")} />
                </label>
              )}
            </Field>

            <div className={styles.two}>
              <Field label="Category" htmlFor={`${uid}-cat`}>
                {busy.category ? (
                  <div role="status" aria-label="Adding category"><Sk className={styles.skInput} /></div>
                ) : (
                  <select id={`${uid}-cat`} className={styles.input} value={form.categoryId} onChange={(e) => setField("categoryId", e.target.value)}>
                    <option value="">Select a category</option>
                    {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                )}
              </Field>
              <Field label="New category" htmlFor={`${uid}-newcat`}>
                <div className={styles.row}>
                  <input id={`${uid}-newcat`} className={styles.input} value={newCategory} onChange={(e) => setNewCategory(e.target.value)}
                    onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addCategory(); } }} placeholder="Breathwork" />
                  <button type="button" className={styles.ghostBtn} onClick={addCategory} disabled={busy.category || !newCategory.trim()}><FolderPlus size={16} /> Add</button>
                </div>
              </Field>
            </div>

            <Field label="Tags" htmlFor={`${uid}-tags`} note="Separate with commas">
              {input("tags", form.tagsText, (v) => setField("tagsText", v), "meditation, breathwork, calm")}
              {tags.length > 0 && <div className={styles.chips}>{tags.map((t, i) => <span key={`${t}-${i}`}>{t}</span>)}</div>}
            </Field>

            <Field label="Story" note={`${content.words} words, about ${Math.max(1, Math.round(content.words / 200))} min read`}>
              <div className={styles.editorWrap}>
                <div className={styles.toolbar} role="toolbar" aria-label="Formatting">
                  {TOOLS.map(({ icon: Icon, label, cmd, value }) => (
                    <button key={label} type="button" className={styles.iconBtn} title={label} aria-label={label} onMouseDown={(e) => e.preventDefault()} onClick={() => exec(cmd, value)}>
                      <Icon size={17} />
                    </button>
                  ))}
                  <button type="button" className={styles.iconBtn} title="Insert link" aria-label="Insert link" onMouseDown={(e) => e.preventDefault()} onClick={() => { saveRange(); setLinkUrl(""); }}><Link2 size={17} /></button>
                  <label className={styles.iconBtn} title="Insert image">
                    <ImagePlus size={17} />
                    <input type="file" accept="image/*" className={styles.srOnly} onChange={pickImage("inline")} disabled={busy.inline} aria-label="Insert image" />
                  </label>
                  <label className={styles.iconBtn} title="Import Markdown file">
                    <FileUp size={17} />
                    <input type="file" accept=".md,.markdown,text/markdown" className={styles.srOnly} onChange={importFile} aria-label="Import Markdown file" />
                  </label>
                  <button type="button" className={styles.iconBtn} title="Paste Markdown" aria-label="Paste Markdown" aria-expanded={showPaste} onClick={() => setShowPaste((v) => !v)}><ClipboardPaste size={17} /></button>
                </div>

                {linkUrl !== null && (
                  <div className={styles.drawer}>
                    <input className={styles.input} type="url" autoFocus value={linkUrl} onChange={(e) => setLinkUrl(e.target.value)}
                      onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); insertLink(); } }} placeholder="Select text, then paste a link" aria-label="Link URL" />
                    <button type="button" className={styles.ghostBtn} onClick={insertLink}><Link2 size={15} /> Add link</button>
                  </div>
                )}
                {showPaste && (
                  <div className={styles.drawer}>
                    <textarea className={styles.input} rows={6} value={paste} onChange={(e) => setPaste(e.target.value)} placeholder="Paste Markdown here" aria-label="Markdown content" />
                    <button type="button" className={styles.ghostBtn} onClick={() => applyMarkdown(paste)} disabled={!paste.trim()}><Check size={15} /> Format and insert</button>
                  </div>
                )}

                {busy.importing && <div className={styles.drawer} role="status" aria-label="Importing file"><Sk className={styles.skLine} /><Sk className={styles.skShort} /></div>}
                <div
                  id={`${uid}-content`} ref={editorRef} contentEditable suppressContentEditableWarning
                  className={cx(styles.editor, styles.prose)} data-placeholder="Start writing your story"
                  onInput={() => { syncContent(); saveRange(); }} onKeyUp={saveRange} onMouseUp={saveRange} onBlur={saveRange}
                  role="textbox" aria-multiline="true" aria-label="Story content"
                />
                {busy.inline && <div className={styles.drawer} role="status" aria-label="Uploading image"><Sk className={styles.skHero} /></div>}
              </div>
            </Field>
          </div>

          {/* Step 2: SEO */}
          {step === 1 && !stepBusy && (
            <div className={styles.panel}>
              <div className={styles.score}>
                <div>
                  <strong>SEO score {seoScore} of {seoChecks.length}</strong>
                  <progress value={seoScore} max={seoChecks.length} />
                </div>
                <button type="button" className={styles.ghostBtn} onClick={fillSeo}><Wand2 size={16} /> Fill from post</button>
              </div>
              <Field label="Meta title" htmlFor={`${uid}-mt`} note={`${form.metaTitle.length}/60`}>
                {input("mt", form.metaTitle, (v) => setField("metaTitle", v), "30 to 60 characters")}
              </Field>
              <Field label="Meta description" htmlFor={`${uid}-md`} note={`${form.metaDescription.length}/155`}>
                <textarea id={`${uid}-md`} className={styles.input} rows={3} value={form.metaDescription} onChange={(e) => setField("metaDescription", e.target.value)} placeholder="70 to 155 characters" />
              </Field>
              <Field label="Canonical URL" htmlFor={`${uid}-cu`} note="Optional">
                {input("cu", form.canonicalUrl, (v) => setField("canonicalUrl", v), "https://")}
              </Field>
              <div className={styles.serp}>
                <small>www.samachitta.com/blog/{form.slug}</small>
                <strong>{form.metaTitle || form.title}</strong>
                <p>{form.metaDescription || form.excerpt}</p>
              </div>
              <ul className={styles.checks}>
                {seoChecks.map((c) => (
                  <li key={c.label} className={cx(c.ok && styles.done)}>
                    {c.ok ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />} {c.label}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Step 3: Preview */}
          {step === 2 && !stepBusy && (
            <>
            <div className={styles.devices} role="group" aria-label="Preview size">
              {DEVICES.map(({ value, label, icon: Icon }) => (
                <button key={value} type="button" className={cx(styles.ghostBtn, device === value && styles.on)} aria-pressed={device === value} onClick={() => setDevice(value)}><Icon size={16} /> {label}</button>
              ))}
            </div>
            <article className={cx(styles.panel, styles.preview, styles[device])}>
              {form.featuredImage && <img src={form.featuredImage} alt="" />}
              <h1>{form.title}</h1>
              <p className={styles.muted}>{form.excerpt}</p>
              <div className={styles.prose} dangerouslySetInnerHTML={{ __html: previewHtml }} />
            </article>
            </>
          )}

          {/* Step 4: Post */}
          {step === 3 && !stepBusy && (
            <div className={styles.panel}>
              <div className={styles.options} role="radiogroup" aria-label="Publishing status">
                {STATUSES.map(({ value, label, icon: Icon, hint }) => (
                  <button key={value} type="button" role="radio" aria-checked={form.status === value} className={cx(styles.option, form.status === value && styles.on)} onClick={() => setField("status", value)}>
                    <Icon size={22} />
                    <strong>{label}</strong>
                    <span>{hint}</span>
                  </button>
                ))}
              </div>
              {form.status === "SCHEDULED" && (
                <Field label="Publish on" htmlFor={`${uid}-sch`}>
                  <input id={`${uid}-sch`} type="datetime-local" className={styles.input} value={form.scheduledAt} onChange={(e) => setField("scheduledAt", e.target.value)} />
                </Field>
              )}
            </div>
          )}

          <footer className={styles.actions}>
            {missing[step].length > 0 && (
              <div className={styles.missing} role="status">
                <AlertCircle size={16} />
                <span>Still needed:</span>
                {missing[step].map((m) => (
                  <button key={m.id} type="button" onClick={() => document.getElementById(`${uid}-${m.id}`)?.focus()}>{m.label}</button>
                ))}
              </div>
            )}
            <div className={styles.actionRow}>
              {step > 0 ? (
                <button type="button" className={styles.ghostBtn} onClick={() => goTo(step - 1)} disabled={busy.saving}><ArrowLeft size={16} /> Back</button>
              ) : (
                <button type="button" className={styles.ghostBtn} onClick={() => { resetForm(); setView("library"); }} disabled={uploading || busy.saving}><X size={16} /> {editingId ? "Cancel" : "Discard"}</button>
              )}
              {!editingId && step < 3 && (
                <button type="button" className={styles.ghostBtn} onClick={() => save("DRAFT")} disabled={busy.saving || uploading || !form.title.trim() || !form.slug.trim() || !form.excerpt.trim()}>
                  <Save size={16} /> Save draft
                </button>
              )}
              <button key={step < 3 ? "next" : "finish"} type="submit" className={styles.primaryBtn} disabled={stepBusy || uploading || missing[step].length > 0}>
                {missing[step].length > 0 && <Lock size={15} />}
                {step < 3 ? <>Next: {STEPS[step + 1].label} <ArrowRight size={16} /></> : <><Rocket size={16} /> {finalLabel}</>}
              </button>
            </div>
          </footer>
        </form>
      </div>

      <div className={styles.ground}><GroundScene /></div>

      <ConfirmModal
        open={!!deleteTarget}
        title="Delete blog post"
        message={`Delete "${deleteTarget?.title ?? ""}" and its Google Drive images?`}
        loading={false}
        onConfirm={() => { const id = deleteTarget?.id; setDeleteTarget(null); if (id) removePosts([id]); }}
        onCancel={() => setDeleteTarget(null)}
      />
      <ConfirmModal
        open={bulkDelete}
        title="Delete selected posts"
        message={`Delete ${selected.length} selected posts and their Google Drive images?`}
        loading={false}
        onConfirm={() => { setBulkDelete(false); removePosts(selected); }}
        onCancel={() => setBulkDelete(false)}
      />
    </section>
  );
}