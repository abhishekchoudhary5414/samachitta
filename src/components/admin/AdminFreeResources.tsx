"use client";

import { useCallback, useEffect, useMemo, useState, type ChangeEvent, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { ArrowDownToLine, BarChart3, BookOpen, Check, ChevronLeft, ChevronRight, Eye, FileText, Flower2, FolderTree, Heart, Info, Leaf, Library, Pencil, PlayCircle, Plus, RefreshCw, Search, Sparkles, Sprout, Trash2, Upload, X, type LucideIcon } from "lucide-react";
import styles from "./AdminFreeResources.module.css";
import ConfirmModal from "@/components/ConfirmModal/ConfirmModal";
import PdfResourceBuilder from "@/components/admin/PdfResourceBuilder/index";

/* ---------- Types ---------- */
type Section = "overview" | "resources" | "create" | "categories";
type CreateMode = "choose" | "manual" | "pdf";
type UploadKind = "file" | "thumbnail";
type UploadResult = Record<string, string | number | boolean>;

type Category = { id: string; name: string; slug: string; isActive: boolean; _count?: { resources: number } };
type Resource = { id: string; title: string; slug: string; shortDescription: string; detailedDescription: string; resourceType: string; author: string | null; benefits: string[]; usageInstructions: string | null; tags: string[]; categoryId: string; category: { id: string; name: string }; thumbnailDriveId: string | null; thumbnailUrl: string | null; fileDriveId: string | null; videoUrl: string | null; videoSource: string | null; originalFileName: string | null; mimeType: string | null; fileSize: string | null; pageCount: number | null; durationSeconds: number | null; isDownloadable: boolean; isFeatured: boolean; status: string; displayOrder: number; metaTitle: string | null; metaDescription: string | null; primaryKeyword: string | null; secondaryKeywords: string[]; imageAltText: string | null; ogTitle: string | null; ogDescription: string | null; canonicalUrl: string | null; isIndexable: boolean; viewCount: number; downloadCount: number; likeCount: number; createdAt: string; updatedAt: string };
type Analytics = { summary: { total: number; published: number; drafts: number; pdfs: number; videos: number; views: number; downloads: number; likes: number }; identityBreakdown: { guests: { views: number; downloads: number; likes: number }; students: { views: number; downloads: number; likes: number } }; engagement: Array<{ date: string; views: number; downloads: number; likes: number }>; popular: Array<{ id: string; title: string; slug?: string; viewCount: number }>; downloaded: Array<{ id: string; title: string; slug?: string; downloadCount: number }>; liked: Array<{ id: string; title: string; slug?: string; likeCount: number }>; categories: Array<{ id: string; name: string; views: number; downloads: number; likes: number; resourceCount: number }> };

type ResourceForm = { title: string; slug: string; shortDescription: string; detailedDescription: string; categoryId: string; resourceType: string; author: string; benefits: string; usageInstructions: string; tags: string; fileDriveId: string; thumbnailDriveId: string; thumbnailUrl: string; videoUrl: string; videoSource: string; originalFileName: string; mimeType: string; fileSize: string; pageCount: string; durationSeconds: string; isDownloadable: boolean; isFeatured: boolean; status: string; displayOrder: string; metaTitle: string; metaDescription: string; primaryKeyword: string; secondaryKeywords: string; imageAltText: string; ogTitle: string; ogDescription: string; canonicalUrl: string; isIndexable: boolean };
type TextKey = { [K in keyof ResourceForm]: ResourceForm[K] extends string ? K : never }[keyof ResourceForm];
type FlagKey = { [K in keyof ResourceForm]: ResourceForm[K] extends boolean ? K : never }[keyof ResourceForm];
type FieldEvent = ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>;

/* ---------- Constants ---------- */
const blankForm: ResourceForm = { title: "", slug: "", shortDescription: "", detailedDescription: "", categoryId: "", resourceType: "PDF", author: "", benefits: "", usageInstructions: "", tags: "", fileDriveId: "", thumbnailDriveId: "", thumbnailUrl: "", videoUrl: "", videoSource: "DRIVE", originalFileName: "", mimeType: "", fileSize: "", pageCount: "", durationSeconds: "", isDownloadable: true, isFeatured: false, status: "DRAFT", displayOrder: "0", metaTitle: "", metaDescription: "", primaryKeyword: "", secondaryKeywords: "", imageAltText: "", ogTitle: "", ogDescription: "", canonicalUrl: "", isIndexable: true };
const blankCategory = { name: "", slug: "", description: "", displayOrder: "0" };
const kinds = ["PDF", "VIDEO", "WORKBOOK", "WORKSHEET", "EBOOK"];
/** Optional text fields that are sent as null when empty. */
const NULLABLE = ["fileSize", "author", "usageInstructions", "thumbnailDriveId", "thumbnailUrl", "fileDriveId", "videoUrl", "originalFileName", "mimeType", "metaTitle", "metaDescription", "primaryKeyword", "imageAltText", "ogTitle", "ogDescription", "canonicalUrl"] as const;

const TABS: ReadonlyArray<{ id: Section; label: string; Icon: LucideIcon }> = [
  { id: "resources", label: "Resources", Icon: Library },
  { id: "create", label: "Add resources", Icon: Plus },
];
const STATS: ReadonlyArray<{ key: keyof Analytics["summary"]; label: string; Icon: LucideIcon }> = [
  { key: "total", label: "Total resources", Icon: FileText },
  { key: "published", label: "Published", Icon: Check },
  { key: "drafts", label: "Draft", Icon: Pencil },
  { key: "pdfs", label: "PDFs", Icon: BookOpen },
  { key: "videos", label: "Videos", Icon: PlayCircle },
  { key: "views", label: "Views", Icon: Eye },
  { key: "downloads", label: "Downloads", Icon: ArrowDownToLine },
  { key: "likes", label: "Likes", Icon: Heart },
];
const METRICS = [{ key: "views", label: "Views" }, { key: "downloads", label: "Downloads" }, { key: "likes", label: "Likes" }] as const;

/* ---------- Helpers ---------- */
const slugify = (text: string) => text.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const lines = (text: string) => text.split("\n").map((item) => item.trim()).filter(Boolean);
const commaValues = (text: string) => text.split(",").map((item) => item.trim()).filter(Boolean);
const formatDate = (value: string) => new Date(value).toLocaleDateString();
const cx = (...names: Array<string | false | undefined>) => names.filter(Boolean).join(" ");
const jsonInit = (method: string, body: unknown): RequestInit => ({ method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
const readJson = async <T,>(response: Response) => (await response.json().catch(() => ({}))) as T & { error?: string };

const imageMime = (file: File) => {
  const name = file.name.toLowerCase();
  return file.type || (name.endsWith(".png") ? "image/png" : name.endsWith(".jpg") || name.endsWith(".jpeg") ? "image/jpeg" : "image/webp");
};
const fileMime = (file: File) => (file.name.toLowerCase().endsWith(".pdf") ? "application/pdf" : file.type || "application/octet-stream");

function sendChunk(uploadId: string, chunk: Blob, offset: number, total: number, onProgress: (progress: number) => void) {
  return new Promise<UploadResult>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PATCH", `/api/admin/free-resources/upload/${uploadId}`);
    xhr.setRequestHeader("Content-Type", "application/octet-stream");
    xhr.setRequestHeader("Content-Range", `bytes ${offset}-${offset + chunk.size - 1}/${total}`);
    xhr.upload.onprogress = (event) => { if (event.lengthComputable) onProgress(Math.round(((offset + event.loaded) / total) * 100)); };
    xhr.onerror = () => reject(new Error("Upload network error."));
    xhr.onload = () => {
      let result: UploadResult & { error?: string };
      try { result = JSON.parse(xhr.responseText || "{}"); } catch { result = {}; }
      if (xhr.status < 200 || xhr.status >= 300) reject(new Error(result.error || "Upload failed."));
      else resolve(result);
    };
    xhr.send(chunk);
  });
}

async function uploadFile(file: File, kind: UploadKind, type: string, onProgress: (progress: number) => void): Promise<UploadResult> {
  if (kind === "file" && type !== "VIDEO") {
    onProgress(5);
    const body = new FormData();
    body.set("file", file);
    body.set("kind", "file");
    body.set("resourceType", type);
    const response = await fetch("/api/admin/free-resources/upload-direct", { method: "POST", body });
    const result = await readJson<UploadResult>(response);
    if (!response.ok) throw new Error(result.error || "Could not upload the PDF.");
    onProgress(100);
    return result;
  }
  const start = await fetch("/api/admin/free-resources/upload", jsonInit("POST", { fileName: file.name, mimeType: kind === "thumbnail" ? imageMime(file) : fileMime(file), totalBytes: file.size, kind, resourceType: type }));
  const session = await readJson<{ uploadId?: string; chunkBytes?: number }>(start);
  const uploadId = session.uploadId;
  if (!start.ok || !uploadId) throw new Error(session.error || "Could not begin the Drive upload.");
  const chunkSize = session.chunkBytes || 8 * 1024 * 1024;
  try {
    for (let offset = 0; offset < file.size;) {
      const end = Math.min(file.size, offset + chunkSize);
      const data = await sendChunk(uploadId, file.slice(offset, end), offset, file.size, onProgress);
      if (data.complete === true || data.complete === "true") { onProgress(100); return data; }
      offset = Number(data.uploadedBytes) || end;
    }
    throw new Error("Drive upload ended without a completed file response.");
  } catch (error) {
    await fetch(`/api/admin/free-resources/upload/${uploadId}`, { method: "DELETE" }).catch(() => undefined);
    throw error;
  }
}

const toForm = (item: Resource): ResourceForm => ({
  title: item.title, slug: item.slug, shortDescription: item.shortDescription, detailedDescription: item.detailedDescription, categoryId: item.categoryId, resourceType: item.resourceType, author: item.author || "", benefits: item.benefits.join("\n"), usageInstructions: item.usageInstructions || "", tags: item.tags.join(", "), fileDriveId: item.fileDriveId || "", thumbnailDriveId: item.thumbnailDriveId || "", thumbnailUrl: item.thumbnailUrl || "", videoUrl: item.videoUrl || "", videoSource: item.videoSource || "DRIVE", originalFileName: item.originalFileName || "", mimeType: item.mimeType || "", fileSize: item.fileSize || "", pageCount: item.pageCount?.toString() || "", durationSeconds: item.durationSeconds?.toString() || "", isDownloadable: item.isDownloadable, isFeatured: item.isFeatured, status: item.status, displayOrder: item.displayOrder.toString(), metaTitle: item.metaTitle || "", metaDescription: item.metaDescription || "", primaryKeyword: item.primaryKeyword || "", secondaryKeywords: item.secondaryKeywords.join(", "), imageAltText: item.imageAltText || "", ogTitle: item.ogTitle || "", ogDescription: item.ogDescription || "", canonicalUrl: item.canonicalUrl || "", isIndexable: item.isIndexable,
});

/** Runs an async loader after mount / when it changes (deferred so state updates never happen synchronously in the effect). */
function useDeferred(task: () => Promise<unknown>) {
  useEffect(() => {
    const timer = window.setTimeout(() => { void task(); }, 0);
    return () => window.clearTimeout(timer);
  }, [task]);
}

/* ---------- Small presentational pieces ---------- */
function Field({ label, full, inline, children }: { label: string; full?: boolean; inline?: boolean; children: ReactNode }) {
  return <label className={cx(full && styles.full, inline && styles.check)}>{inline ? <>{children}<span>{label}</span></> : <><span>{label}</span>{children}</>}</label>;
}

function Banner({ kind, message, onClose }: { kind: "success" | "error"; message: string; onClose: () => void }) {
  const Icon = kind === "success" ? Check : Info;
  return <p className={cx(styles.banner, styles[kind])} role={kind === "error" ? "alert" : "status"}><Icon size={17} />{message}<button type="button" onClick={onClose} aria-label="Dismiss"><X size={15} /></button></p>;
}

/* ---------- Animated nature scenery (decorative) ---------- */
/** Seamless wave: 16 half-periods (2400 units). The CSS shifts it by exactly 1200 units per loop. */
const wave = (amplitude: number) => `M0 0 q75 ${-amplitude} 150 0${" t150 0".repeat(15)} V140 H0Z`;
const WAVES = { back: wave(22), mid: wave(16), front: wave(26) };

const RAYS = Array.from({ length: 12 }, (_, index) => index * 30);
const PETALS = [-50, 50, -25, 25, 0];
const BAMBOO = [
  { x: 1096, height: 190, tone: styles.swayB },
  { x: 1126, height: 236, tone: styles.swayA },
  { x: 1158, height: 172, tone: styles.swayC },
];
const FLOATERS: LucideIcon[] = [Leaf, Sparkles, Flower2, Leaf, Sprout, Sparkles];

function Cloud({ x, y, scale = 1, tone }: { x: number; y: number; scale?: number; tone: string }) {
  return (
    <g className={tone}>
      <g transform={`translate(${x} ${y}) scale(${scale})`}>
        <use href="#nb-cloud" className={styles.cloudShade} y="6" />
        <use href="#nb-cloud" className={styles.cloudBody} />
      </g>
    </g>
  );
}

function RoundTree({ x, y, scale = 1, tone }: { x: number; y: number; scale?: number; tone: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <g className={cx(styles.sway, tone)}>
        <rect className={styles.trunk} x="-5" y="-34" width="10" height="34" rx="3" />
        <circle className={styles.leafB} cx="-16" cy="-40" r="19" />
        <circle className={styles.leafB} cx="16" cy="-40" r="19" />
        <circle className={styles.leafA} cx="0" cy="-56" r="26" />
      </g>
    </g>
  );
}

function Pine({ x, y, scale = 1, tone }: { x: number; y: number; scale?: number; tone: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <g className={cx(styles.sway, tone)}>
        <rect className={styles.trunk} x="-4" y="-18" width="8" height="18" rx="2" />
        <path className={styles.leafB} d="M0 -96 L26 -50 H-26Z" />
        <path className={styles.leafA} d="M0 -74 L32 -26 H-32Z" />
        <path className={styles.leafB} d="M0 -52 L38 -10 H-38Z" />
      </g>
    </g>
  );
}

function Meditator() {
  return (
    <g transform="translate(902 268)">
      <path className={styles.rockDark} d="M-82 26 Q-74 2 -36 6 L48 6 Q82 4 92 26Z" />
      <path className={styles.rock} d="M-70 22 Q-62 4 -30 8 L40 8 Q70 6 78 22Z" />
      <g className={styles.breathe}>
        <circle className={styles.aura} cx="0" cy="-76" r="34" />
        <path className={styles.legs} d="M-52 2 Q-32 -18 0 -12 Q32 -18 52 2 Q32 16 0 12 Q-32 16 -52 2Z" />
        <path className={styles.robe} d="M-26 -6 Q-24 -60 0 -64 Q24 -60 26 -6Z" />
        <path className={styles.arm} d="M-23 -52 Q-46 -26 -34 -4" />
        <path className={styles.arm} d="M23 -52 Q46 -26 34 -4" />
        <circle className={styles.skin} cx="-34" cy="-2" r="5.5" />
        <circle className={styles.skin} cx="34" cy="-2" r="5.5" />
        <circle className={styles.skin} cx="0" cy="-76" r="13" />
        <path className={styles.hair} d="M-13 -78 Q-12 -92 0 -92 Q12 -92 13 -78 Q6 -84 0 -84 Q-6 -84 -13 -78Z" />
      </g>
    </g>
  );
}

function Lotus({ x, y, scale = 1, tone }: { x: number; y: number; scale?: number; tone: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <g className={cx(styles.bob, tone)}>
        <ellipse className={styles.pad} rx="36" ry="8" />
        {PETALS.map((angle) => <ellipse key={angle} className={styles.petal} cx="0" cy="-16" rx="7" ry="16" transform={`rotate(${angle})`} />)}
        <circle className={styles.lotusCore} cy="-5" r="4" />
      </g>
    </g>
  );
}

function Grass({ x, y, tone }: { x: number; y: number; tone: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <g className={cx(styles.sway, tone)}>
        <path className={styles.blade} d="M0 0 Q-4 -16 -11 -25 M0 0 Q0 -22 2 -32 M0 0 Q5 -16 13 -23" />
      </g>
    </g>
  );
}

/** Decorative, non-interactive animated scenery: sky/meditator at the top, lake/lotus/bamboo at the bottom. */
function NatureBackdrop() {
  return (
    <div className={styles.backdrop} aria-hidden="true">
      <svg className={styles.sky} viewBox="0 0 1200 380" preserveAspectRatio="xMaxYMin slice" focusable="false">
        <defs>
          <linearGradient id="nb-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" className={styles.skyTop} />
            <stop offset="1" className={styles.skyBottom} />
          </linearGradient>
          <g id="nb-cloud">
            <circle cx="38" cy="46" r="22" />
            <circle cx="70" cy="32" r="28" />
            <circle cx="108" cy="44" r="22" />
            <rect x="28" y="46" width="94" height="24" rx="12" />
          </g>
        </defs>

        <rect width="1200" height="380" fill="url(#nb-sky)" />

        <g transform="translate(960 108)">
          <circle className={styles.sunHalo} r="98" />
          <circle className={styles.sunHaloInner} r="68" />
          <g className={styles.rays}>
            {RAYS.map((angle) => <line key={angle} className={styles.ray} y1="-56" y2="-72" transform={`rotate(${angle})`} />)}
          </g>
          <circle className={styles.sun} r="40" />
        </g>

        <Cloud x={70} y={36} tone={styles.driftA} />
        <Cloud x={520} y={82} scale={0.75} tone={styles.driftB} />
        <Cloud x={760} y={28} scale={1.1} tone={styles.driftC} />

        <g className={styles.birds}>
          <path className={styles.bird} d="M0 0 q6 -7 12 0 q6 -7 12 0" transform="translate(0 70)" />
          <path className={styles.bird} d="M0 0 q5 -6 10 0 q5 -6 10 0" transform="translate(34 86)" />
          <path className={styles.bird} d="M0 0 q4 -5 8 0 q4 -5 8 0" transform="translate(-26 92)" />
        </g>

        <path className={styles.hillFar} d="M0 250 C140 190 260 230 380 205 S620 170 760 215 S1040 190 1200 230 V380 H0Z" />
        <path className={styles.hillMid} d="M0 300 C160 250 300 290 460 265 S760 240 900 285 S1100 270 1200 290 V380 H0Z" />

        <RoundTree x={70} y={292} tone={styles.swayA} />
        <Pine x={190} y={282} scale={0.9} tone={styles.swayB} />
        <Pine x={238} y={286} scale={0.7} tone={styles.swayC} />
        <RoundTree x={520} y={268} scale={0.7} tone={styles.swayC} />
        <Pine x={1090} y={288} scale={0.85} tone={styles.swayA} />
        <Meditator />

        <path className={styles.hillNear} d="M0 345 C200 315 420 350 620 330 S980 310 1200 340 V380 H0Z" />
      </svg>

      <svg className={styles.ground} viewBox="0 0 1200 300" preserveAspectRatio="xMidYMax slice" focusable="false">
        <path className={styles.hillFar} d="M0 150 C150 90 320 140 480 110 S780 70 940 120 S1130 110 1200 90 V300 H0Z" />
        <path className={styles.hillMid} d="M0 190 C180 140 340 180 520 155 S860 130 1020 170 S1150 165 1200 150 V300 H0Z" />

        <g transform="translate(0 192)"><g className={styles.waveSlow}><path className={styles.waterBack} d={WAVES.back} /></g></g>
        <g transform="translate(0 212)"><g className={styles.waveReverse}><path className={styles.waterMid} d={WAVES.mid} /></g></g>

        <Lotus x={430} y={232} tone={styles.bobA} />
        <Lotus x={640} y={240} scale={1.2} tone={styles.bobB} />
        <Lotus x={800} y={228} scale={0.85} tone={styles.bobC} />

        <g transform="translate(0 238)">
          <g className={styles.waveFast}>
            <path className={styles.waterFront} d={WAVES.front} />
            <path className={styles.foam} d={WAVES.front} />
          </g>
        </g>

        <path className={styles.bank} d="M0 228 C80 212 180 238 262 262 L304 300 H0Z" />
        <path className={styles.bank} d="M1200 222 C1120 208 1020 236 940 262 L898 300 H1200Z" />

        <g transform="translate(92 256)">
          <ellipse className={styles.rock} rx="46" ry="14" />
          <ellipse className={styles.rockDark} cy="-19" rx="34" ry="11" />
          <ellipse className={styles.rock} cy="-36" rx="22" ry="8" />
        </g>

        {BAMBOO.map(({ x, height, tone }) => (
          <g key={x} transform={`translate(${x} 264)`}>
            <g className={cx(styles.sway, tone)}>
              <rect className={styles.bamboo} x="-4" y={-height} width="8" height={height} rx="3" />
              {[0.3, 0.55, 0.8].map((step) => <rect key={step} className={styles.node} x="-5" y={-height * step} width="10" height="3" rx="1" />)}
              <path className={styles.bambooLeaf} d="M0 0 q22 -8 36 4 q-20 9 -36 -4Z" transform={`translate(4 ${-height * 0.78})`} />
              <path className={styles.bambooLeaf} d="M0 0 q-22 -8 -36 4 q20 9 36 -4Z" transform={`translate(-4 ${-height * 0.58})`} />
            </g>
          </g>
        ))}

        <Grass x={36} y={266} tone={styles.swayA} />
        <Grass x={150} y={278} tone={styles.swayC} />
        <Grass x={214} y={290} tone={styles.swayB} />
        <Grass x={960} y={284} tone={styles.swayB} />
        <Grass x={1040} y={270} tone={styles.swayA} />
        <Grass x={1186} y={286} tone={styles.swayC} />
      </svg>

      <div className={styles.floaters}>
        {FLOATERS.map((Icon, index) => <Icon key={index} className={styles.floater} size={22} />)}
      </div>
    </div>
  );
}

/* ---------- Component ---------- */
export default function AdminFreeResources({ initialSubtab = "list" }: { initialSubtab?: string } = {}) {
  const initialSection: Section = initialSubtab === "categories" ? "categories" : initialSubtab === "create" || initialSubtab === "create_pdf" ? "create" : initialSubtab === "overview" ? "overview" : "resources";
  const [section, setSection] = useState<Section>(initialSection);
  const [analyticsRange, setAnalyticsRange] = useState("30d");
  const [analytics, setAnalytics] = useState<Analytics | null>(null);
  const [resources, setResources] = useState<Resource[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [selected, setSelected] = useState<string[]>([]);
  const [editing, setEditing] = useState<Resource | null>(null);
  const [creating, setCreating] = useState(false);
  const [createMode, setCreateMode] = useState<CreateMode>("choose");
  const [form, setForm] = useState(blankForm);
  const [categoryForm, setCategoryForm] = useState(blankCategory);
  const [saving, setSaving] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [uploading, setUploading] = useState("");
  const [uploadProgress, setUploadProgress] = useState(0);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [deleteResource, setDeleteResource] = useState<Resource | null>(null);
  const [deleteCategoryTarget, setDeleteCategoryTarget] = useState<Category | null>(null);
  const [deleting, setDeleting] = useState(false);

  const isFormOpen = editing !== null || creating;
  const isVideo = form.resourceType === "VIDEO";

  const loadCategories = useCallback(async () => {
    const response = await fetch("/api/admin/free-resources/categories", { cache: "no-store" });
    if (response.ok) setCategories((await response.json() as { categories: Category[] }).categories);
  }, []);
  const loadResources = useCallback(async () => {
    try {
      const params = new URLSearchParams({ page: String(page), limit: "15", ...(search ? { q: search } : {}), ...(statusFilter ? { status: statusFilter } : {}), ...(typeFilter ? { type: typeFilter } : {}) });
      const response = await fetch(`/api/admin/free-resources?${params}`, { cache: "no-store" });
      if (!response.ok) throw new Error("Could not load resources.");
      const data = await response.json() as { resources: Resource[]; total: number; pages: number };
      setResources(data.resources); setTotal(data.total); setPages(Math.max(1, data.pages));
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Could not load resources."); }
  }, [page, search, statusFilter, typeFilter]);
  const loadAnalytics = useCallback(async () => {
    const response = await fetch(`/api/admin/free-resources/analytics?range=${analyticsRange}`, { cache: "no-store" });
    if (response.ok) setAnalytics(await response.json() as Analytics);
  }, [analyticsRange]);

  useDeferred(loadResources);
  useDeferred(loadAnalytics);
  useDeferred(loadCategories);

  const reload = useCallback(() => Promise.all([loadResources(), loadAnalytics()]), [loadResources, loadAnalytics]);
  const refresh = async () => { setRefreshing(true); try { await Promise.all([reload(), loadCategories()]); } finally { setRefreshing(false); } };

  const update = <K extends keyof ResourceForm>(key: K, value: ResourceForm[K]) => setForm((current) => ({ ...current, [key]: value }));
  const text = (key: TextKey) => ({ value: form[key], onChange: (event: FieldEvent) => update(key, event.target.value) });
  const flag = (key: FlagKey) => ({ checked: form[key], onChange: (event: ChangeEvent<HTMLInputElement>) => update(key, event.target.checked) });

  const closeForm = () => { setEditing(null); setCreating(false); setForm(blankForm); };
  const openForm = (item: Resource | null) => {
    setEditing(item); setCreating(!item); setSection(item ? "resources" : "create"); setCreateMode("manual"); setError(""); setNotice("");
    setForm(item ? toForm(item) : { ...blankForm, categoryId: categories.find((category) => category.isActive)?.id || "" });
  };

  const returnToCreateMethods = () => {
    setEditing(null);
    setCreating(false);
    setCreateMode("choose");
    setSection("create");
  };

  const upload = async (event: ChangeEvent<HTMLInputElement>, kind: UploadKind) => {
    const source = event.target.files?.[0];
    if (!source) return;
    setUploading(kind); setUploadProgress(0); setError("");
    try {
      const data = await uploadFile(source, kind, form.resourceType, setUploadProgress);
      if (kind === "thumbnail") setForm((current) => ({ ...current, thumbnailDriveId: String(data.driveFileId), thumbnailUrl: String(data.url), imageAltText: current.imageAltText || current.title }));
      else setForm((current) => ({ ...current, fileDriveId: String(data.driveFileId), originalFileName: String(data.fileName), mimeType: String(data.mimeType), fileSize: String(data.fileSize) }));
      setNotice(`${kind === "thumbnail" ? "Thumbnail" : "Resource file"} uploaded to Google Drive.`);
    } catch (reason) { setError(reason instanceof Error ? reason.message : "File upload failed."); }
    finally { setUploading(""); event.target.value = ""; }
  };

  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(""); setNotice("");
    if (!isVideo && !form.fileDriveId) { setError("Upload the PDF/resource file before saving it."); return; }
    setSaving(true);
    const body = {
      ...form,
      ...Object.fromEntries(NULLABLE.map((key) => [key, form[key] || null])),
      isDownloadable: isVideo ? false : form.isDownloadable,
      benefits: lines(form.benefits), tags: commaValues(form.tags), secondaryKeywords: commaValues(form.secondaryKeywords),
      pageCount: form.pageCount ? Number(form.pageCount) : null, durationSeconds: form.durationSeconds ? Number(form.durationSeconds) : null,
      displayOrder: Number(form.displayOrder) || 0,
    };
    try {
      const response = await fetch(editing ? `/api/admin/free-resources/${editing.id}` : "/api/admin/free-resources", jsonInit(editing ? "PATCH" : "POST", body));
      const data = await readJson<object>(response);
      if (!response.ok) throw new Error(data.error || "Resource could not be saved.");
      setNotice(editing ? "Resource updated." : "Resource created."); closeForm(); setSection("resources");
      await reload();
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Resource could not be saved."); }
    finally { setSaving(false); }
  };

  const openPdfBuilder = () => {
    window.sessionStorage.setItem("free_resources_pdf_seed", JSON.stringify({
      title: form.title,
      slug: form.slug,
      subtitle: "",
      shortDescription: form.shortDescription,
      author: form.author,
      categoryId: form.categoryId,
      tags: form.tags,
      markdown: form.detailedDescription,
      coverDriveId: form.thumbnailDriveId,
      thumbnailDriveId: form.thumbnailDriveId,
    }));
    setEditing(null);
    setCreating(false);
    setCreateMode("pdf");
    setError("");
    setNotice("");
    window.dispatchEvent(new CustomEvent("free-resources-subtab", { detail: "create_pdf" }));
  };

  const openManualCreate = () => {
    if (createMode === "pdf" && !window.confirm("Switch to existing-file resource creation? Your PDF draft is autosaved.")) return;
    openForm(null);
  };

  useEffect(() => {
    if (section !== "create") return;
    const handlePdfMode = (event: Event) => {
      if ((event as CustomEvent<string>).detail === "create_pdf") setCreateMode("pdf");
    };
    window.addEventListener("free-resources-subtab", handlePdfMode);
    return () => window.removeEventListener("free-resources-subtab", handlePdfMode);
  }, [section]);

  const changeStatus = async (item: Resource, status: string) => {
    const response = await fetch(`/api/admin/free-resources/${item.id}`, jsonInit("PATCH", { status }));
    if (!response.ok) { setError("Could not update resource status."); return; }
    await reload(); setNotice(`Resource ${status.toLowerCase()}.`);
  };
  const remove = async (item: Resource) => {
    setDeleting(true);
    setError("");
    try {
      const response = await fetch(`/api/admin/free-resources/${item.id}`, { method: "DELETE" });
      if (!response.ok) { setError("Could not delete resource."); return; }
      await reload(); setNotice("Resource deleted.");
    } finally {
      setDeleting(false);
      setDeleteResource(null);
    }
  };
  const bulkStatus = async (status: string) => {
    const responses = await Promise.all(selected.map((id) => fetch(`/api/admin/free-resources/${id}`, jsonInit("PATCH", { status }))));
    if (responses.some((response) => !response.ok)) setError("Some resources could not be updated.");
    setSelected([]); await reload();
  };

  const createCategory = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault(); setError("");
    const response = await fetch("/api/admin/free-resources/categories", jsonInit("POST", { ...categoryForm, displayOrder: Number(categoryForm.displayOrder) || 0 }));
    const data = await readJson<object>(response);
    if (!response.ok) { setError(data.error || "Category could not be created."); return; }
    setCategoryForm(blankCategory); await loadCategories(); setNotice("Category created.");
  };
  const toggleCategory = async (category: Category) => {
    const response = await fetch(`/api/admin/free-resources/categories/${category.id}`, jsonInit("PATCH", { isActive: !category.isActive }));
    if (response.ok) await loadCategories(); else setError("Could not update category.");
  };
  const deleteCategory = async (category: Category) => {
    setDeleting(true);
    setError("");
    try {
      const response = await fetch(`/api/admin/free-resources/categories/${category.id}`, { method: "DELETE" });
      const data = await readJson<object>(response);
      if (!response.ok) setError(data.error || "Could not delete category.");
      else {
        await loadCategories();
        setNotice("Category deleted.");
      }
    } finally {
      setDeleting(false);
      setDeleteCategoryTarget(null);
    }
  };

  const maxEngagement = useMemo(() => Math.max(1, ...(analytics?.engagement ?? []).flatMap((item) => [item.views, item.downloads, item.likes])), [analytics]);
  const rankings = useMemo(() => analytics ? [
    { title: "Most viewed", Icon: Eye, rows: analytics.popular.map((row) => ({ id: row.id, title: row.title, slug: row.slug, value: row.viewCount })) },
    { title: "Most downloaded", Icon: ArrowDownToLine, rows: analytics.downloaded.map((row) => ({ id: row.id, title: row.title, slug: row.slug, value: row.downloadCount })) },
    { title: "Most liked", Icon: Heart, rows: analytics.liked.map((row) => ({ id: row.id, title: row.title, slug: row.slug, value: row.likeCount })) },
  ] : [], [analytics]);

  useEffect(() => {
    const applySubtab = (value: string) => {
      if (value === "create") {
        setSection("create");
        setCreateMode("choose");
        setEditing(null);
        setCreating(false);
      }
      else if (value === "categories") { setSection("categories"); closeForm(); }
      else if (value === "create_pdf") { setSection("create"); setCreateMode("pdf"); setEditing(null); setCreating(false); }
      else if (value === "overview") { setSection("overview"); closeForm(); }
      else if (value === "list") { setSection("resources"); closeForm(); }
    };
    if (initialSubtab !== "list") applySubtab(initialSubtab);
    const listener = (event: Event) => applySubtab((event as CustomEvent<string>).detail);
    window.addEventListener("free-resources-subtab", listener);
    return () => window.removeEventListener("free-resources-subtab", listener);
  }, [initialSubtab]);

  const createPdfResource = () => {
    if (!form.title.trim() && !form.shortDescription.trim() && !form.detailedDescription.trim()) {
      window.sessionStorage.setItem("free_resources_subtab", "create_pdf");
      window.dispatchEvent(new CustomEvent("free-resources-subtab", { detail: "create_pdf" }));
      return;
    }
    window.sessionStorage.setItem("free_resources_pdf_seed", JSON.stringify({
      title: form.title,
      slug: form.slug,
      shortDescription: form.shortDescription,
      author: form.author,
      categoryId: form.categoryId,
      tags: form.tags,
      markdown: form.detailedDescription,
      coverDriveId: form.thumbnailDriveId,
    }));
    window.sessionStorage.setItem("free_resources_subtab", "create_pdf");
    window.dispatchEvent(new CustomEvent("free-resources-subtab", { detail: "create_pdf" }));
  };

  return <section className={styles.panel}>
    <NatureBackdrop />
    <div className={styles.body}>
      <header className={styles.header}>
        <div className={styles.heroCopy}>
          <span className={styles.eyebrow}><Leaf size={14} /> Free library</span>
          <h1>Free Resources</h1>
          <p>Create, organize and review public learning resources.</p>
        </div>
        <div className={styles.headerActions}>
          <button type="button" className={styles.secondary} onClick={() => void refresh()} disabled={refreshing}><RefreshCw size={16} className={refreshing ? styles.spin : undefined} /> Refresh</button>
        </div>
      </header>

      {notice && <Banner kind="success" message={notice} onClose={() => setNotice("")} />}
      {error && <Banner kind="error" message={error} onClose={() => setError("")} />}

      <nav className={styles.tabs} aria-label="Free resource management">
        {TABS.map(({ id, label, Icon }) => <button type="button" key={id} onClick={() => {
          if (id === "create") returnToCreateMethods();
          else { setSection("resources"); closeForm(); }
        }} aria-current={(id === "create" ? section === "create" : section !== "create") ? "page" : undefined}><Icon size={16} />{label}</button>)}
      </nav>

      {section === "create" && createMode === "choose" && <section className={styles.methodChooser} aria-labelledby="resource-method-heading">
        <div className={styles.methodChooserHeading}>
          <span className={styles.eyebrow}><Plus size={14} /> Add to your library</span>
          <h2 id="resource-method-heading">How would you like to add a resource?</h2>
          <p>Choose a method to get started. You can add a ready-made file or create a new branded PDF.</p>
        </div>
        <div className={styles.methodGrid}>
          <button type="button" className={styles.methodCard} onClick={openManualCreate}>
            <span className={styles.methodIcon}><Upload size={22} /></span>
            <span className={styles.methodCopy}>
              <strong>Upload an existing resource</strong>
              <span>Add a PDF, workbook, worksheet, eBook, or video file.</span>
              <span className={styles.methodAction}>Continue with upload <ChevronRight size={16} /></span>
            </span>
          </button>
          <button type="button" className={styles.methodCard} onClick={openPdfBuilder}>
            <span className={styles.methodIcon}><FileText size={22} /></span>
            <span className={styles.methodCopy}>
              <strong>Create a PDF resource</strong>
              <span>Write and design a resource, then generate a branded PDF.</span>
              <span className={styles.methodAction}>Open PDF builder <ChevronRight size={16} /></span>
            </span>
          </button>
        </div>
      </section>}

      {section === "overview" && <div className={styles.content}>
        <div className={styles.overviewTop}>
          <div><h2>Engagement overview</h2><p>Engagement data from published free resource records.</p></div>
          <label>Date range<select value={analyticsRange} onChange={(event) => setAnalyticsRange(event.target.value)}><option value="today">Today</option><option value="7d">Last 7 days</option><option value="30d">Last 30 days</option><option value="90d">Last 90 days</option><option value="all">All time</option></select></label>
        </div>

        <div className={styles.stats}>
          {STATS.map(({ key, label, Icon }) => <article key={key}><span className={styles.statIcon}><Icon size={19} /></span><span>{label}</span><strong>{analytics?.summary[key] ?? "—"}</strong></article>)}
        </div>

        {analytics && (
          <div className={styles.chartCard}>
            <div className={styles.cardTitle}><Heart size={18} /><h3>Guest and student activity</h3></div>
            <div className={styles.categoryStats}>
              <article>
                <strong>Guests</strong>
                <span>{analytics.identityBreakdown.guests.views} views · {analytics.identityBreakdown.guests.downloads} downloads · {analytics.identityBreakdown.guests.likes} likes</span>
              </article>
              <article>
                <strong>Students</strong>
                <span>{analytics.identityBreakdown.students.views} views · {analytics.identityBreakdown.students.downloads} downloads · {analytics.identityBreakdown.students.likes} likes</span>
              </article>
            </div>
          </div>
        )}

        <div className={styles.chartCard}>
          <div className={styles.cardTitle}><BarChart3 size={18} /><h3>Resource engagement over time</h3></div>
          {analytics?.engagement.length
            ? <div className={styles.engagementList}>{analytics.engagement.slice(-14).map((item) => <div key={item.date} className={styles.engagementRow}><time>{item.date}</time>{METRICS.map(({ key, label }) => <label key={key} className={styles[key]}><span>{label}</span><progress max={maxEngagement} value={item[key]} /></label>)}</div>)}</div>
            : <p className={styles.muted}>No engagement events for the selected period.</p>}
        </div>

        <div className={styles.analyticsGrid}>
          {rankings.map(({ title, Icon, rows }) => <article className={styles.chartCard} key={title}>
            <div className={styles.cardTitle}><Icon size={18} /><h3>{title}</h3></div>
            {rows.length ? <ol className={styles.rankList}>{rows.map((row) => <li key={row.id}>{row.slug ? <Link href={`/free-resources/${encodeURIComponent(row.slug)}`} target="_blank">{row.title}</Link> : <span>{row.title}</span>}<strong>{row.value}</strong></li>)}</ol> : <p className={styles.muted}>Nothing to show yet.</p>}
          </article>)}
        </div>

        <div className={styles.chartCard}>
          <div className={styles.cardTitle}><FolderTree size={18} /><h3>Category engagement</h3></div>
          <div className={styles.categoryStats}>{analytics?.categories.map((category) => <article key={category.id}><strong>{category.name}</strong><span>{category.resourceCount} resources</span><span>{category.views} views · {category.downloads} downloads · {category.likes} likes</span></article>)}</div>
        </div>
      </div>}

      {(section === "resources" || (section === "create" && createMode === "manual")) && <div className={styles.content}>
        {isFormOpen ? <form className={styles.form} onSubmit={save}>
          <div className={styles.formHeading}>
            <div><h2>{editing ? "Edit resource" : "Create a resource"}</h2><p>Upload an existing PDF, workbook, worksheet, eBook, or video, or use the PDF builder to create a branded resource.</p></div>
            <button type="button" className={styles.secondary} onClick={returnToCreateMethods}>All add methods</button>
          </div>

          <fieldset>
            <legend><FileText size={16} /> Basic information</legend>
            <div className={styles.formGrid}>
              <Field label="Title *"><input required maxLength={180} {...text("title")} onChange={(event) => { const title = event.target.value; setForm((current) => ({ ...current, title, ...(current.slug === "" || current.slug === slugify(current.title) ? { slug: slugify(title) } : {}) })); }} /></Field>
              <Field label="URL slug *"><input required maxLength={120} {...text("slug")} onChange={(event) => update("slug", slugify(event.target.value))} /></Field>
              <Field label="Category *"><select required {...text("categoryId")}><option value="">Choose a category</option>{categories.filter((category) => category.isActive).map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select></Field>
              <Field label="Resource type *"><select {...text("resourceType")}>{kinds.map((kind) => <option key={kind} value={kind}>{kind}</option>)}</select></Field>
              <Field label="Short description *" full><textarea required maxLength={320} rows={2} {...text("shortDescription")} /></Field>
              <Field label="Detailed description *" full><textarea required rows={5} {...text("detailedDescription")} /></Field>
              <Field label="Author"><input maxLength={120} {...text("author")} /></Field>
              <Field label="Tags, comma separated"><input {...text("tags")} /></Field>
              <Field label="Benefits, one per line" full><textarea rows={3} {...text("benefits")} /></Field>
              <Field label="Usage instructions" full><textarea rows={3} {...text("usageInstructions")} /></Field>
            </div>
          </fieldset>

          <fieldset>
            <legend><Upload size={16} /> Files and media</legend>
            <div className={styles.formGrid}>
              <Field label="Thumbnail upload (original image)"><input type="file" accept="image/png,image/jpeg,image/webp" disabled={Boolean(uploading)} onChange={(event) => void upload(event, "thumbnail")} /></Field>
              <Field label={isVideo ? "Video file upload" : "PDF / resource file upload"}><input type="file" accept={isVideo ? "video/mp4,video/webm,video/quicktime" : ".pdf,application/pdf"} disabled={Boolean(uploading)} onChange={(event) => void upload(event, "file")} /></Field>
              {uploading && <div className={cx(styles.uploading, styles.full)} role="status"><span><Upload size={17} /> Uploading {uploading}: {uploadProgress}%</span><progress max={100} value={uploadProgress} /></div>}
              {form.thumbnailUrl && <p className={styles.fileInfo}><Check size={15} /> Thumbnail uploaded.</p>}
              {form.originalFileName && <p className={styles.fileInfo}><Check size={15} /> File: {form.originalFileName} · {Math.max(1, Math.round(Number(form.fileSize) / 1048576))} MB</p>}
              {isVideo ? <>
                <Field label="Video source"><select {...text("videoSource")}><option value="DRIVE">Google Drive upload</option><option value="YOUTUBE">YouTube video</option></select></Field>
                {form.videoSource === "YOUTUBE" && <Field label="YouTube URL"><input type="url" placeholder="https://www.youtube.com/watch?v=…" {...text("videoUrl")} /></Field>}
                <Field label="Duration (seconds)"><input type="number" min="0" {...text("durationSeconds")} /></Field>
              </> : <>
                <Field label="PDF page count"><input type="number" min="0" {...text("pageCount")} /></Field>
                <Field label="Allow free downloads (enabled by default)" inline><input type="checkbox" {...flag("isDownloadable")} /></Field>
              </>}
            </div>
          </fieldset>

          <fieldset>
            <legend><Search size={16} /> Visibility and search</legend>
            <div className={styles.formGrid}>
              <Field label="Status"><select {...text("status")}><option value="DRAFT">Draft</option><option value="PUBLISHED">Published</option></select></Field>
              <Field label="Display order"><input type="number" min="0" {...text("displayOrder")} /></Field>
              <Field label="Featured resource" inline><input type="checkbox" {...flag("isFeatured")} /></Field>
              <Field label="Allow indexing" inline><input type="checkbox" {...flag("isIndexable")} /></Field>
              <Field label="Meta title"><input maxLength={180} {...text("metaTitle")} /></Field>
              <Field label="Primary keyword"><input {...text("primaryKeyword")} /></Field>
              <Field label="Meta description" full><textarea maxLength={320} rows={2} {...text("metaDescription")} /></Field>
              <Field label="Secondary keywords"><input placeholder="Separate with commas" {...text("secondaryKeywords")} /></Field>
              <Field label="Image alt text"><input {...text("imageAltText")} /></Field>
              <Field label="Open Graph title"><input {...text("ogTitle")} /></Field>
              <Field label="Canonical URL"><input type="url" placeholder="Optional absolute URL" {...text("canonicalUrl")} /></Field>
              <Field label="Open Graph description" full><textarea rows={2} {...text("ogDescription")} /></Field>
            </div>
          </fieldset>

          <div className={styles.formActions}>
            <button type="submit" className={styles.primary} disabled={saving || Boolean(uploading)}>{saving ? "Saving…" : form.status === "PUBLISHED" ? "Save and publish" : "Save as draft"}</button>
            {form.slug && <Link className={styles.secondary} href={`/free-resources/${encodeURIComponent(form.slug)}`} target="_blank"><Eye size={16} /> Preview</Link>}
            <button type="button" className={styles.secondary} onClick={createPdfResource}><FileText size={16} /> Create PDF in Builder</button>
          </div>
        </form> : <>
          <div className={styles.resourceToolbar}>
            <div className={styles.resourceToolbarHeading}>
              <div>
                <h2>All resources</h2>
                <p>{total} {total === 1 ? "resource" : "resources"} found</p>
              </div>
              <div className={styles.resourceHeadingActions}>
                <div className={styles.resourceUtilityActions}>
                  <button type="button" onClick={() => { setSection("overview"); closeForm(); }}><BarChart3 size={15} /> Analytics</button>
                  <button type="button" onClick={() => { setSection("categories"); closeForm(); }}><FolderTree size={15} /> Categories</button>
                </div>
                <label className={styles.selectAll}>
                  <input type="checkbox" checked={resources.length > 0 && selected.length === resources.length} onChange={(event) => setSelected(event.target.checked ? resources.map((item) => item.id) : [])} />
                  Select page
                </label>
              </div>
            </div>
            <div className={styles.listTools}>
              <div className={styles.search}><Search size={17} /><input aria-label="Search resources" placeholder="Search resources" value={search} onChange={(event) => { setPage(1); setSearch(event.target.value); }} /></div>
              <select aria-label="Filter by status" value={statusFilter} onChange={(event) => { setPage(1); setStatusFilter(event.target.value); }}><option value="">All statuses</option><option value="PUBLISHED">Published</option><option value="DRAFT">Draft</option></select>
              <select aria-label="Filter by type" value={typeFilter} onChange={(event) => { setPage(1); setTypeFilter(event.target.value); }}><option value="">All types</option>{kinds.map((kind) => <option key={kind}>{kind}</option>)}</select>
            </div>
            {selected.length > 0 && <div className={styles.bulk} role="region" aria-label="Bulk actions">
              <span><strong>{selected.length}</strong> selected</span>
              <button type="button" onClick={() => void bulkStatus("PUBLISHED")}>Publish</button>
              <button type="button" onClick={() => void bulkStatus("DRAFT")}>Unpublish</button>
              <button type="button" onClick={() => setSelected([])}>Clear</button>
            </div>}
          </div>

          <div className={styles.tableWrap}>
            <table>
              <thead><tr><th><span className={styles.srOnly}>Select</span></th><th>Resource</th><th>Category / type</th><th>Engagement</th><th>Status</th><th>Dates</th><th>Actions</th></tr></thead>
              <tbody>{resources.map((item) => <tr key={item.id}>
                <td data-label="Select"><input aria-label={`Select ${item.title}`} type="checkbox" checked={selected.includes(item.id)} onChange={(event) => setSelected((current) => event.target.checked ? [...current, item.id] : current.filter((value) => value !== item.id))} /></td>
                <td data-label="Resource"><div className={styles.cell}><strong>{item.title}</strong><span>{item.slug}</span></div></td>
                <td data-label="Category"><div className={styles.cell}>{item.category.name}<span>{item.resourceType}</span></div></td>
                <td data-label="Engagement"><div className={styles.metrics}><span><Eye size={14} /> {item.viewCount}</span><span><ArrowDownToLine size={14} /> {item.downloadCount}</span><span><Heart size={14} /> {item.likeCount}</span></div></td>
                <td data-label="Status"><span className={item.status === "PUBLISHED" ? styles.published : styles.draft}>{item.status}</span></td>
                <td data-label="Dates"><div className={styles.cell}>{formatDate(item.createdAt)}<span>Updated {formatDate(item.updatedAt)}</span></div></td>
                <td data-label="Actions"><div className={styles.rowActions}>
                  <Link href={`/free-resources/${encodeURIComponent(item.slug)}`} target="_blank" aria-label={`View ${item.title}`}><Eye size={16} /></Link>
                  <button type="button" onClick={() => openForm(item)} aria-label={`Edit ${item.title}`}><Pencil size={16} /></button>
                  <button type="button" onClick={() => void changeStatus(item, item.status === "PUBLISHED" ? "DRAFT" : "PUBLISHED")} aria-label={item.status === "PUBLISHED" ? `Unpublish ${item.title}` : `Publish ${item.title}`}><Check size={16} /></button>
                  <button type="button" onClick={() => setDeleteResource(item)} aria-label={`Delete ${item.title}`}><Trash2 size={16} /></button>
                </div></td>
              </tr>)}</tbody>
            </table>
            {!resources.length && <p className={styles.empty}><Sprout size={22} />No resources match these filters.</p>}
          </div>

          <div className={styles.pagination}>
            <span>{total} resources · page {page} of {pages}</span>
            <button type="button" disabled={page <= 1} onClick={() => setPage((value) => value - 1)}><ChevronLeft size={17} /> Previous</button>
            <button type="button" disabled={page >= pages} onClick={() => setPage((value) => value + 1)}>Next <ChevronRight size={17} /></button>
          </div>
        </>}
      </div>}

      {section === "create" && createMode === "pdf" && <div className={styles.createPdfWorkspace}>
        <button type="button" className={styles.secondary} onClick={returnToCreateMethods}><ChevronLeft size={16} /> All add methods</button>
        <PdfResourceBuilder categories={categories.filter((category) => category.isActive)} />
      </div>}

      {section === "categories" && <div className={styles.content}>
        <form className={styles.categoryForm} onSubmit={createCategory}>
          <h2>Add category</h2>
          <div className={styles.formGrid}>
            <Field label="Name *"><input required value={categoryForm.name} onChange={(event) => setCategoryForm((current) => ({ ...current, name: event.target.value, ...(current.slug === "" || current.slug === slugify(current.name) ? { slug: slugify(event.target.value) } : {}) }))} /></Field>
            <Field label="Slug *"><input required value={categoryForm.slug} onChange={(event) => setCategoryForm((current) => ({ ...current, slug: slugify(event.target.value) }))} /></Field>
            <Field label="Description"><textarea value={categoryForm.description} onChange={(event) => setCategoryForm((current) => ({ ...current, description: event.target.value }))} /></Field>
            <Field label="Display order"><input type="number" min="0" value={categoryForm.displayOrder} onChange={(event) => setCategoryForm((current) => ({ ...current, displayOrder: event.target.value }))} /></Field>
          </div>
          <button className={styles.primary} type="submit"><Plus size={17} /> Create category</button>
        </form>

        <div className={styles.categoryList}>
          {categories.map((category) => <article key={category.id}>
            <span className={styles.categoryIcon}><Leaf size={18} /></span>
            <div className={styles.categoryName}><strong>{category.name}</strong><span>/{category.slug} · {category._count?.resources ?? 0} resource(s)</span></div>
            <span className={category.isActive ? styles.published : styles.draft}>{category.isActive ? "Active" : "Inactive"}</span>
            <div className={styles.rowActions}>
              <button type="button" onClick={() => void toggleCategory(category)}>{category.isActive ? "Deactivate" : "Activate"}</button>
              <button type="button" onClick={() => setDeleteCategoryTarget(category)} aria-label={`Delete ${category.name}`}><Trash2 size={16} /></button>
            </div>
          </article>)}
          {!categories.length && <p className={styles.empty}><Sprout size={22} />Create the first category to organize resources.</p>}
        </div>
      </div>}

      <ConfirmModal
        open={deleteResource !== null}
        title="Delete free resource"
        message={`Delete “${deleteResource?.title || "this resource"}” and its stored Drive files? This cannot be undone.`}
        loading={deleting}
        onConfirm={() => { if (deleteResource) void remove(deleteResource); }}
        onCancel={() => setDeleteResource(null)}
      />

      <ConfirmModal
        open={deleteCategoryTarget !== null}
        title="Delete category"
        message={`Delete category “${deleteCategoryTarget?.name || "this category"}”? Resources in this category may need to be reassigned.`}
        loading={deleting}
        onConfirm={() => { if (deleteCategoryTarget) void deleteCategory(deleteCategoryTarget); }}
        onCancel={() => setDeleteCategoryTarget(null)}
      />
    </div>
  </section>;
}