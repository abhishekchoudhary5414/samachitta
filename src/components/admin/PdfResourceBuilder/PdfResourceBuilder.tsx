"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ClipboardEvent as ReactClipboardEvent,
  type DragEvent,
  type KeyboardEvent,
} from "react";
import Image from "next/image";
import {
  AlertCircle,
  Archive,
  ArrowDownToLine,
  ArrowLeft,
  ArrowRight,
  Bold,
  CalendarClock,
  Check,
  CheckCircle2,
  ClipboardPaste,
  Code2,
  Copy,
  Eye,
  FileDown,
  FileText,
  FileUp,
  Flower2,
  Heading1,
  Heading2,
  Heading3,
  ImagePlus,
  Italic,
  List,
  ListOrdered,
  ListTree,
  LoaderCircle,
  Maximize2,
  Minimize2,
  Minus,
  PenLine,
  Pencil,
  Plus,
  Quote,
  Redo2,
  RotateCcw,
  Save,
  Search,
  Send,
  Table2,
  Trash2,
  Undo2,
  Upload,
  Wand2,
  X,
  type LucideIcon,
} from "lucide-react";
import {
  DEFAULT_PDF_SETTINGS,
  parseResourceMarkdown,
  type PdfSettings,
  type PdfTemplate,
} from "../../../lib/pdf-resource-builder";
import {
  resourceHtmlToMarkdown,
  type MarkdownBlock,
} from "../../../lib/pdf-resource-markdown";
import { markdownToEditorHtml } from "../../../lib/markdown-to-editor-html";
import { compressResourceImage } from "../../../lib/resource-image-compression";
import { PDF_TEMPLATE_OPTIONS } from "./pdfTemplates";
import styles from "./PdfResourceBuilder.module.css";

/* ---------- Types ---------- */
type Category = { id: string; name: string; slug: string };
type ImageRef = {
  driveFileId: string;
  alt: string;
  caption: string;
  width: "full" | "half";
  align: "center" | "left" | "right";
};
type Draft = {
  id?: string;
  title: string;
  slug: string;
  subtitle: string;
  shortDescription: string;
  author: string;
  categoryId: string;
  tags: string;
  markdown: string;
  template: PdfTemplate;
  settings: PdfSettings;
  status: string;
  isDownloadable: boolean;
  isFeatured: boolean;
  coverDriveId: string;
  thumbnailDriveId: string;
  fileDriveId?: string | null;
  images: ImageRef[];
};
type Doc = Omit<Draft, "id" | "tags"> & {
  id: string;
  tags: string[];
  category: Category;
  pageCount: number | null;
  updatedAt: string;
  scheduledAt: string | null;
  versions?: Array<{ id: string; version: number }>;
};

/* ---------- Constants ---------- */
const API = "/api/admin/pdf-resources";
const LOGO = "/logo/logo.svg";
const WORD_GOAL = 600;
const SEO_STOP_WORDS = new Set([
  "a",
  "an",
  "and",
  "for",
  "from",
  "how",
  "in",
  "of",
  "on",
  "the",
  "to",
  "with",
]);
const MD_FILE = /\.(md|markdown)$/i;
const MD_ACCEPT = ".md,.markdown,text/markdown";
const IMAGE_TYPES = "image/png,image/jpeg,image/webp";
const IMAGE_TYPE_SET = new Set(IMAGE_TYPES.split(","));
const STATUSES = [
  "DRAFT",
  "GENERATED",
  "SCHEDULED",
  "PUBLISHED",
  "UNPUBLISHED",
  "ARCHIVED",
];
const STEPS: Array<[string, LucideIcon]> = [
  ["Content", PenLine],
  ["SEO check", Search],
  ["Preview", Eye],
  ["Publish", Send],
];
const TOOLS: Array<[string, LucideIcon]> = [
  ["Heading 1", Heading1],
  ["Heading 2", Heading2],
  ["Heading 3", Heading3],
  ["Bold", Bold],
  ["Italic", Italic],
  ["Bulleted list", List],
  ["Numbered list", ListOrdered],
  ["Quote", Quote],
  ["Code block", Code2],
  ["Insert table", Table2],
  ["Insert page break", Minus],
];
const COMMANDS: Record<string, [string, string?]> = {
  "Heading 1": ["formatBlock", "h1"],
  "Heading 2": ["formatBlock", "h2"],
  "Heading 3": ["formatBlock", "h3"],
  Bold: ["bold"],
  Italic: ["italic"],
  "Bulleted list": ["insertUnorderedList"],
  "Numbered list": ["insertOrderedList"],
  Quote: ["formatBlock", "blockquote"],
  "Code block": ["formatBlock", "pre"],
  "Insert table": [
    "insertHTML",
    "<table><tbody><tr><th>Heading</th><th>Heading</th></tr><tr><td>Cell</td><td>Cell</td></tr></tbody></table>",
  ],
  "Insert page break": ["insertHTML", '<hr data-pagebreak="true" />'],
};
const TEXT_FIELDS = [
  ["subtitle", "Subtitle"],
  ["author", "Author"],
  ["tags", "Tags, comma separated"],
] as const;
const SELECTS = [
  ["pageSize", "Page size", ["a4", "a5", "letter"]],
  ["orientation", "Orientation", ["portrait", "landscape"]],
  ["fontFamily", "Font family", ["helvetica", "times", "courier"]],
] as const;
const NUMBERS = [
  ["fontSize", "Font size", 8, 24, 1],
  ["headingSize", "Heading size", 14, 48, 1],
  ["lineSpacing", "Line spacing", 1, 2.5, 0.1],
  ["margin", "Page margin", 20, 72, 1],
] as const;
const TOGGLES = [
  "coverPage",
  "header",
  "footer",
  "pageNumbers",
  "tableOfContents",
  "watermark",
  "closingPage",
] as const;

/* ---------- Helpers ---------- */
export const slugify = (t: string) =>
  t
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
const splitTags = (t: string) =>
  t
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean);
const countWords = (t: string) => t.split(/\s+/).filter(Boolean).length;
const toLocalDateTimeInput = (value: string) => {
  const date = new Date(value);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000)
    .toISOString()
    .slice(0, 16);
};
const escapeHtml = (v: string) =>
  v.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const inline = (v: string) =>
  escapeHtml(v)
    .replace(
      /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g,
      '<a href="$2" rel="noopener noreferrer">$1</a>',
    )
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/\*(.+?)\*/g, "<em>$1</em>");
const normalizeMarkdown = (value: string) =>
  value
    .replace(/^\uFEFF/, "")
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .map((line) => line.trimEnd())
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
const toPlainText = (value: string) =>
  value
    .replace(/!\[([^\]]*)\]\([^)]+\)/g, "$1")
    .replace(/\[([^\]]+)\]\((https?:\/\/[^)]+)\)/g, "$1 ($2)")
    .replace(/^\s{0,3}#{1,6}\s+/gm, "")
    .replace(/^\s*>\s?/gm, "")
    .replace(/^\s*[-*+]\s+/gm, "")
    .replace(/^\s*\d+[.)]\s+/gm, "")
    .replace(/(\*\*|__|~~|`|\*|_)/g, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

const blankDraft = (categoryId = ""): Draft => ({
  title: "",
  slug: "",
  subtitle: "",
  shortDescription: "",
  author: "",
  categoryId,
  tags: "",
  markdown: "",
  template: "classic",
  settings: { ...DEFAULT_PDF_SETTINGS, watermark: true },
  status: "DRAFT",
  isDownloadable: true,
  isFeatured: false,
  coverDriveId: "",
  thumbnailDriveId: "",
  images: [],
});
const draftFromDoc = (d: Doc): Draft => ({
  id: d.id,
  title: d.title,
  slug: d.slug,
  subtitle: d.subtitle || "",
  shortDescription: d.shortDescription,
  author: d.author || "",
  categoryId: d.categoryId,
  tags: d.tags.join(", "),
  markdown: d.markdown,
  template: d.template,
  settings: { ...DEFAULT_PDF_SETTINGS, ...d.settings },
  status: d.status,
  isDownloadable: d.isDownloadable,
  isFeatured: d.isFeatured,
  coverDriveId: d.coverDriveId || "",
  thumbnailDriveId: d.thumbnailDriveId || "",
  fileDriveId: d.fileDriveId,
  images: d.images ?? [],
});
/** Server fields never trigger an autosave. */
const snapshot = (d: Draft) =>
  JSON.stringify(d, (k, v) =>
    ["id", "status", "fileDriveId"].includes(k) ? undefined : v,
  );

/** SEO rules. The first tag is treated as the focus keyword. */
function seoChecks(d: Draft): Array<[string, boolean]> {
  const tags = splitTags(d.tags);
  const key = (tags[0] || "").toLowerCase();
  const has = (text: string) => !!key && text.toLowerCase().includes(key);
  const body = d.markdown.replace(/```[\s\S]*?```/g, "");
  const intro = body
    .split("\n")
    .filter((l) => l.trim() && !l.startsWith("#"))
    .join(" ")
    .split(/\s+/)
    .slice(0, 100)
    .join(" ");
  return [
    [
      "Title is 30 to 60 characters",
      d.title.length >= 30 && d.title.length <= 60,
    ],
    [
      "Description is 120 to 160 characters",
      d.shortDescription.length >= 120 && d.shortDescription.length <= 160,
    ],
    ["Slug is short (up to 60 characters)", !!d.slug && d.slug.length <= 60],
    ["At least 3 tags (first tag is the focus keyword)", tags.length >= 3],
    ["Focus keyword is in the title", has(d.title)],
    ["Focus keyword is in the description", has(d.shortDescription)],
    ["Focus keyword is in the slug", !!key && d.slug.includes(slugify(key))],
    ["Focus keyword is in the first 100 words", has(intro)],
    [
      "Content has exactly one H1 heading",
      (body.match(/^# /gm) || []).length === 1,
    ],
    [
      "Content has at least two H2 headings",
      (body.match(/^## /gm) || []).length >= 2,
    ],
    [`Content has ${WORD_GOAL} words or more`, countWords(body) >= WORD_GOAL],
    ["Content includes a link", /\[[^\]]+\]\(https?:\/\//.test(body)],
    ["Every image has alt text", d.images.every((i) => i.alt.trim())],
    ["Resource thumbnail is added", !!d.coverDriveId],
  ];
}

function fromMarkdown(base: Draft, markdown: string, fileName: string): Draft {
  const title =
    base.title ||
    markdown
      .match(/^#\s+(.+)$/m)?.[1]
      .replace(/[*_`]/g, "")
      .trim() ||
    fileName.replace(MD_FILE, "").replace(/[-_]+/g, " ");
  const paragraph = markdown
    .split("\n")
    .map((l) => l.trim())
    .find((l) => l && !/^([#>|!<`-]|\*\s|\d+\.)/.test(l));
  return {
    ...base,
    markdown,
    title,
    slug: base.slug || slugify(title),
    shortDescription:
      base.shortDescription ||
      paragraph?.replace(/[*_`[\]]/g, "").slice(0, 160) ||
      `${title}: a SamaChitta guide.`,
  };
}

async function request<T extends object>(
  url: string,
  method = "GET",
  body?: object | FormData,
): Promise<T> {
  const form = body instanceof FormData;
  const res = await fetch(url, {
    method,
    cache: "no-store",
    body: form ? body : body && JSON.stringify(body),
    headers: body && !form ? { "content-type": "application/json" } : undefined,
  });
  const result = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok)
    throw new Error(result.error || "Request failed. Please try again.");
  return result;
}

/* ---------- Graphics ---------- */
/** SVG donut chart, also used by the admin analytics screen. */
export function Donut({
  title,
  slices,
  center,
  max,
}: {
  title: string;
  slices: Array<{ label: string; value: number }>;
  center: string | number;
  max?: number;
}) {
  const total =
    max ??
    Math.max(
      1,
      slices.reduce((n, s) => n + s.value, 0),
    );
  const segments = slices.map((slice, index) => {
    const size = (slice.value / total) * 100;
    const start = slices
      .slice(0, index)
      .reduce((sum, previous) => sum + (previous.value / total) * 100, 0);
    return { slice, index, size, offset: 25 - start };
  });
  return (
    <figure className={styles.donut}>
      <svg
        viewBox="0 0 42 42"
        role="img"
        aria-label={`${title}: ${slices.map((s) => `${s.label} ${s.value}`).join(", ")}`}
      >
        <circle className={styles.donutTrack} cx="21" cy="21" r="16" />
        {segments.map(({ slice, index, size, offset }) => {
          return (
            <circle
              key={slice.label}
              className={styles[`tone${index % 5}`]}
              cx="21"
              cy="21"
              r="16"
              pathLength={100}
              strokeDasharray={`${size} ${100 - size}`}
              strokeDashoffset={offset}
            >
              <title>{`${slice.label}: ${slice.value}`}</title>
            </circle>
          );
        })}
        <text className={styles.donutValue} x="21" y="21">
          {center}
        </text>
      </svg>
      <figcaption>
        <strong>{title}</strong>
        <ul>
          {slices.map((s, i) => (
            <li key={s.label}>
              <svg viewBox="0 0 10 10" aria-hidden="true">
                <circle
                  className={styles[`tone${i % 5}`]}
                  cx="5"
                  cy="5"
                  r="2.5"
                />
              </svg>
              {s.label}: {s.value}
            </li>
          ))}
        </ul>
      </figcaption>
    </figure>
  );
}

const CoverArt = () => (
  <svg
    className={styles.coverArt}
    viewBox="0 0 600 160"
    preserveAspectRatio="xMidYMax slice"
    aria-hidden="true"
  >
    <path
      className={styles.ridgeFar}
      d="M0 96L48 70 79 82 132 34 158 52 176 46 236 92 289 61 318 72 372 22 401 47 423 41 486 88 531 66 600 90V160H0Z"
    />
    <path
      className={styles.ridgeNear}
      d="M0 126C74 98 121 116 178 104S292 82 356 108S496 128 600 100V160H0Z"
    />
    <path
      className={styles.waterLine}
      d="M70 138H190M250 148H410M440 136H540"
    />
  </svg>
);

/* ---------- Builder ---------- */
export default function PdfResourceBuilder({
  categories,
}: {
  categories: Category[];
}) {
  const [documents, setDocuments] = useState<Doc[]>([]);
  const [draft, setDraft] = useState<Draft>(() =>
    blankDraft(categories[0]?.id),
  );
  const [newDraftSeed, setNewDraftSeed] = useState<Draft | null>(null);
  const [editing, setEditing] = useState(false);
  const [activeStep, setActiveStep] = useState(0);
  const [busy, setBusy] = useState<
    "" | "save" | "generate" | "cover" | "image"
  >("");
  const [notice, setNotice] = useState({ text: "", error: false });
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("");
  const [sort, setSort] = useState<"recent" | "title" | "pages">("recent");
  const [paste, setPaste] = useState({
    open: false,
    name: "Pasted content",
    size: null as number | null,
    original: "",
    formatted: false,
  });
  const [pastedMarkdown, setPastedMarkdown] = useState("");
  const [pendingReplaceMode, setPendingReplaceMode] = useState<
    "plain" | "formatted" | null
  >(null);
  const [confirmClose, setConfirmClose] = useState(false);
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);
  const [insertMode, setInsertMode] = useState<"cursor" | "append" | "replace">(
    "cursor",
  );
  const [cursorPosition, setCursorPosition] = useState(0);
  const [previewMode, setPreviewMode] = useState<
    "editor" | "split" | "preview"
  >("split");
  const [exactPdf, setExactPdf] = useState({
    visible: false,
    snapshot: "",
    key: 0,
  });
  const [find, setFind] = useState({ open: false, text: "", replace: "" });
  const [scheduleInput, setScheduleInput] = useState("");
  const [fullscreen, setFullscreen] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [history, setHistory] = useState<{ past: string[]; next: string[] }>({
    past: [],
    next: [],
  });
  const [lastSaved, setLastSaved] = useState("");
  const [savedSnapshot, setSavedSnapshot] = useState("");
  const [generatedSnapshot, setGeneratedSnapshot] = useState("");
  const editorRef = useRef<HTMLDivElement>(null);
  const editorRangeRef = useRef<Range | null>(null);
  const editorMarkdownRef = useRef<string | null>(null);
  const editorNodeRef = useRef<HTMLDivElement | null>(null);

  const locked = ["PUBLISHED", "SCHEDULED", "ARCHIVED"].includes(draft.status);
  const working = busy === "save" || busy === "generate";
  const pdfUrl = draft.id && draft.fileDriveId ? `${API}/${draft.id}/pdf` : "";
  const exactIsCurrent =
    Boolean(pdfUrl) && exactPdf.snapshot === snapshot(draft);
  const template =
    PDF_TEMPLATE_OPTIONS.find((t) => t.id === draft.template) ??
    PDF_TEMPLATE_OPTIONS[0];
  const words = countWords(draft.markdown);
  const outline = Array.from(
    draft.markdown
      .replace(/```[\s\S]*?```/g, "")
      .matchAll(/^(#{1,3})\s+(.+)$/gm),
    (m) => ({
      level: m[1].length,
      text: m[2].replace(/[*_`]/g, ""),
    }),
  );

  useEffect(() => {
    const editor = editorRef.current;
    if (!editing || !editor) return;
    if (
      editorNodeRef.current !== editor ||
      editorMarkdownRef.current !== draft.markdown
    ) {
      editor.innerHTML = markdownToEditorHtml(draft.markdown, "resource");
      editorMarkdownRef.current = draft.markdown;
      editorNodeRef.current = editor;
    }
  }, [activeStep, draft.markdown, editing, previewMode]);

  const say = (text: string) => setNotice({ text, error: false });
  const fail = useCallback(
    (reason: unknown) =>
      setNotice({
        text: reason instanceof Error ? reason.message : String(reason),
        error: true,
      }),
    [],
  );
  const update = <K extends keyof Draft>(key: K, value: Draft[K]) =>
    setDraft((d) => ({ ...d, [key]: value }));
  const updateTitle = (title: string) =>
    setDraft((d) => ({
      ...d,
      title,
      slug: !d.slug || d.slug === slugify(d.title) ? slugify(title) : d.slug,
    }));
  const setSetting = (
    key: keyof PdfSettings,
    value: string | number | boolean,
  ) => setDraft((d) => ({ ...d, settings: { ...d.settings, [key]: value } }));

  const load = useCallback(async () => {
    try {
      const params = new URLSearchParams({
        ...(query && { q: query }),
        ...(filter && { status: filter }),
      });
      setDocuments(
        (await request<{ documents: Doc[] }>(`${API}?${params}`)).documents,
      );
    } catch (e) {
      fail(e);
    }
  }, [filter, query, fail]);
  useEffect(() => {
    const t = window.setTimeout(() => void load(), 250);
    return () => window.clearTimeout(t);
  }, [load]);

  /** Resets every piece of editor state for the draft being opened. */
  const openEditor = useCallback(
    (
      next: Draft,
      saved = snapshot(next),
      scheduledAt: string | null = null,
    ) => {
      setNewDraftSeed(null);
      setDraft(next);
      setSavedSnapshot(saved);
      setEditing(true);
      setActiveStep(0);
      setScheduleInput(scheduledAt ? toLocalDateTimeInput(scheduledAt) : "");
      setHistory({ past: [], next: [] });
      setLastSaved("");
      setGeneratedSnapshot("");
      setExactPdf({
        visible: false,
        snapshot: next.fileDriveId ? snapshot(next) : "",
        key: 0,
      });
      setNotice({ text: "", error: false });
    },
    [],
  );
  const openNew = () =>
    openEditor(newDraftSeed ?? blankDraft(categories[0]?.id));

  useEffect(() => {
    const applyView = (view: string | null) => {
      sessionStorage.removeItem("free_resources_subtab");
      if (view === "categories" || view === "list") {
        setNewDraftSeed(null);
        setEditing(false);
        setActiveStep(0);
        return;
      }
      if (view !== "create" && view !== "create_pdf") return;
      const next = blankDraft(categories[0]?.id);
      if (view === "create_pdf") {
        try {
          Object.assign(
            next,
            JSON.parse(
              sessionStorage.getItem("free_resources_pdf_seed") || "{}",
            ),
            {
              status: "DRAFT",
              isFeatured: false,
              fileDriveId: null,
              images: [],
            },
          );
        } catch {
          /* Open a clean draft. */
        }
        sessionStorage.removeItem("free_resources_pdf_seed");
      }
      openEditor(next);
      if (view === "create_pdf") setNewDraftSeed(next);
    };
    applyView(sessionStorage.getItem("free_resources_subtab"));
    const handler = (e: Event) => applyView((e as CustomEvent<string>).detail);
    window.addEventListener("free-resources-subtab", handler);
    return () => window.removeEventListener("free-resources-subtab", handler);
  }, [categories, openEditor]);

  const saveDraft = useCallback(
    async (data: Draft, quiet = false) => {
      if (
        ![data.title, data.slug, data.categoryId, data.shortDescription].every(
          (v) => v.trim(),
        )
      ) {
        if (!quiet)
          fail("Add title, slug, description, and category before saving.");
        return null;
      }
      setBusy("save");
      try {
        const { document: saved } = await request<{ document: Doc }>(
          API,
          "POST",
          {
            ...data,
            tags: splitTags(data.tags),
            coverDriveId: data.coverDriveId || null,
            thumbnailDriveId: data.thumbnailDriveId || null,
          },
        );
        setDraft((d) => ({ ...d, id: saved.id }));
        setSavedSnapshot(snapshot(data));
        setLastSaved(new Date().toLocaleTimeString());
        if (!quiet) setNotice({ text: "Draft saved.", error: false });
        await load();
        return saved;
      } catch (e) {
        if (!quiet) fail(e);
        return null;
      } finally {
        setBusy("");
      }
    },
    [load, fail],
  );

  const generate = async (data: Draft) => {
    const saved = await saveDraft(data);
    if (!saved) return null;
    setBusy("generate");
    try {
      const { document: r } = await request<{
        document: Doc & { fileSize: string };
      }>(`${API}/generate`, "POST", { id: saved.id });
      setDraft((d) => ({ ...d, status: r.status, fileDriveId: r.fileDriveId }));
      setGeneratedSnapshot(snapshot(data));
      say(
        `PDF generated: ${r.pageCount} pages, ${Math.max(1, Math.round(Number(r.fileSize) / 1024))} KB`,
      );
      await load();
      return r;
    } catch (e) {
      fail(e);
      return null;
    } finally {
      setBusy("");
    }
  };
  const displayExactPdf = async () => {
    if (!exactIsCurrent && !(locked && pdfUrl) && !(await generate(draft)))
      return;
    setExactPdf((p) => ({
      visible: true,
      snapshot: snapshot(draft),
      key: p.key + 1,
    }));
  };

  useEffect(() => {
    if (!editing || !draft.id || locked || busy) return;
    const t = window.setTimeout(() => {
      if (snapshot(draft) !== savedSnapshot) void saveDraft(draft, true);
    }, 1800);
    return () => window.clearTimeout(t);
  }, [draft, editing, locked, busy, saveDraft, savedSnapshot]);
  useEffect(() => {
    const guard = (e: BeforeUnloadEvent) => {
      if (editing && snapshot(draft) !== savedSnapshot) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", guard);
    return () => window.removeEventListener("beforeunload", guard);
  }, [draft, editing, savedSnapshot]);

  const closeEditor = (discard = false) => {
    if (snapshot(draft) !== savedSnapshot && !discard) {
      setConfirmClose(true);
      return;
    }
    setEditing(false);
    setFullscreen(false);
    setConfirmClose(false);
    void load();
  };
  const openExisting = async (id: string, copy = false) => {
    try {
      const response = await request<{ document: Doc }>(`${API}/${id}`);
      const d = draftFromDoc(response.document);
      if (copy)
        openEditor(
          {
            ...d,
            id: undefined,
            fileDriveId: null,
            title: `${d.title} copy`,
            slug: `${d.slug}-copy`,
            status: "DRAFT",
            isFeatured: false,
            coverDriveId: d.coverDriveId || d.thumbnailDriveId,
          },
          "",
        );
      else openEditor(d, snapshot(d), response.document.scheduledAt);
    } catch (e) {
      fail(e);
    }
  };
  const setStatus = async (
    id: string,
    status: string,
    done: string,
    scheduledAt?: string,
  ) => {
    try {
      await request(`${API}/${id}`, "PATCH", {
        status,
        ...(scheduledAt ? { scheduledAt } : {}),
      });
      setDraft((d) => (d.id === id ? { ...d, status } : d));
      setScheduleInput(
        status === "SCHEDULED" && scheduledAt
          ? toLocalDateTimeInput(scheduledAt)
          : "",
      );
      say(done);
      await load();
    } catch (e) {
      fail(e);
    }
  };
  const validateContent = () => {
    const problem =
      (draft.title.trim().length < 2 &&
        "Add a resource title before continuing.") ||
      (draft.slug.trim().length < 2 && "Add a URL slug before continuing.") ||
      (!draft.categoryId && "Choose a category before continuing.") ||
      (draft.shortDescription.trim().length < 5 &&
        "Add a short description before continuing.") ||
      (!draft.markdown.trim() && "Add content before continuing.");
    if (problem) fail(problem);
    return !problem;
  };
  const goToStep = (target: number) => {
    if (target < 0 || target >= STEPS.length) return;
    if (target > 1 && !validateContent()) return;
    setActiveStep(target);
  };
  const saveAsDraft = async () => {
    if (locked || working || !validateContent()) return;
    const saved = await saveDraft({ ...draft, status: "DRAFT" });
    if (saved) await setStatus(saved.id, "DRAFT", "Draft saved.");
  };
  const publish = async (scheduled: boolean) => {
    if (locked || working || !validateContent()) return;
    const at = new Date(scheduleInput);
    if (
      scheduled &&
      (!scheduleInput || Number.isNaN(at.getTime()) || at <= new Date())
    ) {
      fail("Choose a future date and time to schedule publication.");
      return;
    }
    const generatedId =
      draft.id &&
      draft.fileDriveId &&
      generatedSnapshot === snapshot(draft)
        ? draft.id
        : (await generate(draft))?.id;
    if (!generatedId) return;
    if (scheduled)
      await setStatus(
        generatedId,
        "SCHEDULED",
        `PDF scheduled for ${at.toLocaleString()}.`,
        at.toISOString(),
      );
    else
      await setStatus(
        generatedId,
        "PUBLISHED",
        "PDF published to Free Resources.",
      );
  };
  const remove = async (doc: Doc) => {
    try {
      await request(`${API}/${doc.id}`, "DELETE");
      setDeleteTargetId(null);
      await load();
    } catch (e) {
      fail(e);
    }
  };

  /* ---------- Editor ---------- */
  const changeMarkdown = (markdown: string) => {
    setHistory((h) => ({
      past: [...h.past.slice(-49), draft.markdown],
      next: [],
    }));
    update("markdown", markdown);
  };
  const saveEditorRange = () => {
    const selection = window.getSelection();
    if (
      selection?.rangeCount &&
      editorRef.current?.contains(selection.anchorNode)
    )
      editorRangeRef.current = selection.getRangeAt(0).cloneRange();
  };
  const syncEditorMarkdown = () => {
    const editor = editorRef.current;
    if (!editor) return;
    const markdown = resourceHtmlToMarkdown(editor.innerHTML);
    if (markdown === editorMarkdownRef.current) return;
    editorMarkdownRef.current = markdown;
    if (markdown !== draft.markdown) changeMarkdown(markdown);
  };
  /** Restores the last caret position, then runs a rich text command. */
  const runCommand = (command: string, value?: string) => {
    const editor = editorRef.current;
    if (!editor || locked) return;
    editor.focus();
    const range = editorRangeRef.current;
    if (range && editor.contains(range.commonAncestorContainer)) {
      const selection = window.getSelection();
      selection?.removeAllRanges();
      selection?.addRange(range);
    }
    document.execCommand(command, false, value);
    saveEditorRange();
    syncEditorMarkdown();
  };
  const applyTool = (title: string) => runCommand(...COMMANDS[title]);
  const currentCursorPosition = () => {
    const editor = editorRef.current;
    const selection = window.getSelection();
    if (!editor || !selection?.rangeCount) return draft.markdown.length;
    const range = selection.getRangeAt(0);
    if (!editor.contains(range.startContainer)) return draft.markdown.length;
    const before = document.createRange();
    before.selectNodeContents(editor);
    before.setEnd(range.startContainer, range.startOffset);
    const contents = document.createElement("div");
    contents.append(before.cloneContents());
    return resourceHtmlToMarkdown(contents.innerHTML).length;
  };
  const travel = (back: boolean) => {
    const from = back ? history.past : history.next;
    if (!from.length) return;
    const rest = from.slice(0, -1);
    setHistory(
      back
        ? { past: rest, next: [...history.next, draft.markdown] }
        : { past: [...history.past, draft.markdown], next: rest },
    );
    update("markdown", from[from.length - 1]);
  };
  const onEditorPaste = (event: ReactClipboardEvent<HTMLDivElement>) => {
    const pastedImage =
      Array.from(event.clipboardData.items)
        .find(
          (item) =>
            item.kind === "file" && IMAGE_TYPE_SET.has(item.type),
        )
        ?.getAsFile() ||
      Array.from(event.clipboardData.files).find((file) =>
        IMAGE_TYPE_SET.has(file.type),
      );

    if (pastedImage) {
      event.preventDefault();
      if (busy) {
        fail("Wait for the current upload to finish before adding another image.");
        return;
      }
      saveEditorRange();
      void uploadImage(pastedImage, "content");
      return;
    }

    event.preventDefault();
    const text = event.clipboardData.getData("text/plain");
    runCommand(
      "insertHTML",
      `<p>${escapeHtml(text.replace(/\r\n?/g, "\n")).replace(/\n/g, "<br>")}</p>`,
    );
  };
  const onShortcut = (e: KeyboardEvent<HTMLDivElement>) => {
    if (!e.ctrlKey && !e.metaKey) return;
    const key = e.key.toLowerCase();
    if (!["s", "b", "i", "enter"].includes(key)) return;
    e.preventDefault();
    if (key === "b") applyTool("Bold");
    else if (key === "i") applyTool("Italic");
    else if (key === "enter") applyTool("Insert page break");
    else if (!locked && !working) void saveDraft(draft);
  };

  /* ---------- Import and paste ---------- */
  const openPastePanel = (
    name = "Pasted content",
    content = "",
    size: number | null = null,
  ) => {
    let position = currentCursorPosition();
    if (!editing) {
      const next = newDraftSeed ?? blankDraft(categories[0]?.id);
      openEditor(next, "");
      position = next.markdown.length;
    }
    setActiveStep(0);
    setPaste({ open: true, name, size, original: content, formatted: false });
    setPastedMarkdown(content);
    setPendingReplaceMode(null);
    setInsertMode("cursor");
    setCursorPosition(position);
  };
  const closePastePanel = () => setPaste((p) => ({ ...p, open: false }));
  const importMarkdown = async (file?: File) => {
    if (!file || working) return;
    if (editing && locked)
      return fail(
        "Unpublish or restore this document before replacing its content.",
      );
    if (!MD_FILE.test(file.name))
      return fail("Choose a .md or .markdown file.");
    if (file.size > 1024 * 1024)
      return fail("Markdown files must be 1 MB or smaller.");
    try {
      openPastePanel(file.name, await file.text(), file.size);
    } catch (error) {
      fail(error);
    }
  };
  const pasteFromClipboard = async () => {
    try {
      openPastePanel("Pasted content", await navigator.clipboard.readText());
    } catch {
      fail("Clipboard access is blocked. Press Ctrl+V instead.");
    }
  };
  const commitPaste = (mode: "plain" | "formatted", confirmed = false) => {
    if (working || locked) return;
    const content =
      mode === "plain"
        ? toPlainText(pastedMarkdown)
        : normalizeMarkdown(pastedMarkdown);
    if (!content) return fail("Add content before inserting it.");
    const existing = editing ? draft.markdown : "";
    if (insertMode === "replace" && existing.trim() && !confirmed) {
      setPendingReplaceMode(mode);
      return;
    }
    let markdown = content;
    if (insertMode === "append" && existing)
      markdown = `${existing.trimEnd()}\n\n${content}`;
    else if (insertMode === "cursor" && existing) {
      const position = Math.max(0, Math.min(cursorPosition, existing.length));
      const prefix = existing.slice(0, position);
      const suffix = existing.slice(position);
      markdown = `${prefix}${prefix ? "\n\n" : ""}${content}${suffix ? "\n\n" : ""}${suffix}`;
    }
    const base = editing
      ? draft
      : (newDraftSeed ?? blankDraft(categories[0]?.id));
    const next = fromMarkdown(base, markdown, paste.name);
    if (editing) {
      setHistory((h) => ({
        past: [...h.past.slice(-49), draft.markdown],
        next: [],
      }));
      setDraft(next);
    } else openEditor(next, "");
    closePastePanel();
    setPendingReplaceMode(null);
    setPastedMarkdown("");
  };
  const replaceAll = () => {
    if (!find.text) return;
    const next = draft.markdown.split(find.text).join(find.replace);
    if (next !== draft.markdown) changeMarkdown(next);
  };
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const file = e.clipboardData?.files[0];
      if (file && MD_FILE.test(file.name)) {
        e.preventDefault();
        void importMarkdown(file);
        return;
      }
      if (
        (e.target as HTMLElement).closest?.(
          'input, textarea, select, [contenteditable="true"]',
        )
      )
        return;
      const text = e.clipboardData?.getData("text/plain");
      if (text) {
        e.preventDefault();
        openPastePanel("Pasted content", text);
      }
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  });
  const dropHandlers = {
    onDragOver: (e: DragEvent) => {
      if (e.dataTransfer.types.includes("Files")) {
        e.preventDefault();
        setDragging(true);
      }
    },
    onDragLeave: (e: DragEvent) => {
      if (!e.currentTarget.contains(e.relatedTarget as Node | null))
        setDragging(false);
    },
    onDrop: (e: DragEvent) => {
      e.preventDefault();
      setDragging(false);
      void importMarkdown(e.dataTransfer.files[0]);
    },
  };
  const downloadMarkdown = () => {
    const url = URL.createObjectURL(
      new Blob([draft.markdown], { type: "text/markdown" }),
    );
    Object.assign(document.createElement("a"), {
      href: url,
      download: `${draft.slug || "guide"}.md`,
    }).click();
    URL.revokeObjectURL(url);
  };

  /* ---------- Images ---------- */
  const updateImage = (i: number, patch: Partial<ImageRef>) =>
    setDraft((d) => ({
      ...d,
      images: d.images.map((img, n) => (n === i ? { ...img, ...patch } : img)),
    }));
  const removeImage = (id: string) => {
    const pattern = new RegExp(
      `!?\\[[^\\]]*\\]\\(drive:${id.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\)`,
      "g",
    );
    setDraft((d) => ({
      ...d,
      images: d.images.filter((img) => img.driveFileId !== id),
      markdown: d.markdown.replace(pattern, ""),
    }));
  };
  const uploadImage = async (
    file: File | undefined,
    usage: "cover" | "content",
    input?: HTMLInputElement,
  ) => {
    if (!file) return;
    setBusy(usage === "cover" ? "cover" : "image");
    try {
      const body = new FormData();
      body.set("file", await compressResourceImage(file));
      body.set("usage", usage);
      const { driveFileId, alt = "" } = await request<{
        driveFileId?: string;
        alt?: string;
      }>(`${API}/images`, "POST", body);
      if (!driveFileId) throw new Error("Image upload failed.");
      if (usage === "cover") {
        setDraft((d) => ({
          ...d,
          coverDriveId: driveFileId,
          thumbnailDriveId: d.thumbnailDriveId || driveFileId,
        }));
      } else {
        setDraft((d) => ({
          ...d,
          images: [
            ...d.images,
            { driveFileId, alt, caption: "", width: "full", align: "center" },
          ],
        }));
        runCommand(
          "insertHTML",
          `<figure><img data-drive-id="${escapeHtml(driveFileId)}" src="/api/free-resources/assets/${encodeURIComponent(driveFileId)}" alt="${escapeHtml(alt)}" /></figure>`,
        );
      }
    } catch (err) {
      fail(err);
    } finally {
      setBusy("");
      if (input) input.value = "";
    }
  };
  const removeCoverImage = () =>
    setDraft((d) => ({
      ...d,
      coverDriveId: "",
      thumbnailDriveId:
        d.thumbnailDriveId === d.coverDriveId ? "" : d.thumbnailDriveId,
    }));

  const previewHtml = useMemo(
    () =>
      parseResourceMarkdown(draft.markdown)
        .map((b: MarkdownBlock) => {
          const text = inline(b.text || "");
          switch (b.type) {
            case "heading":
              return `<h${b.level}>${text}</h${b.level}>`;
            case "quote":
              return `<blockquote>${text}</blockquote>`;
            case "rule":
            case "pagebreak":
              return "<hr>";
            case "code":
              return `<pre><code>${escapeHtml(b.text || "")}</code></pre>`;
            case "image":
              return `<img src="/api/free-resources/assets/${encodeURIComponent(b.src || "")}" alt="${escapeHtml(b.alt || "")}">`;
            case "table":
              return `<table>${(b.rows || []).map((row: string[], i: number) => `<tr>${row.map((c) => `<${i ? "td" : "th"}>${inline(c)}</${i ? "td" : "th"}>`).join("")}</tr>`).join("")}</table>`;
            case "list":
              return `<p>• ${text}</p>`;
            default:
              return `<p>${text}</p>`;
          }
        })
        .join(""),
    [draft.markdown],
  );

  const checks = seoChecks(draft);
  const passed = checks.filter(([, ok]) => ok).length;
  const score = Math.round((passed / checks.length) * 100);
  /** Fills gaps from the resource content without inventing claims. */
  const autofillSeo = () => {
    setDraft((d) => {
      const content = d.markdown.replace(/```[\s\S]*?```/g, "");
      const titleFromContent =
        content.match(/^#\s+(.+)$/m)?.[1]?.trim() ||
        content.match(/^##?\s+(.+)$/m)?.[1]?.trim() ||
        "";
      const title = d.title.trim() || toPlainText(titleFromContent);
      const plainText = toPlainText(content).replace(/\s+/g, " ").trim();
      const descriptionIsOptimized =
        d.shortDescription.length >= 120 && d.shortDescription.length <= 160;
      const suggestedDescription =
        plainText.length > 160
          ? plainText.slice(0, 160).replace(/\s+\S*$/, "").trim()
          : plainText;
      const headings = Array.from(
        content.matchAll(/^#{1,3}\s+(.+)$/gm),
        (match) => toPlainText(match[1]).trim(),
      );
      const titleKeywords = (title.match(/[a-z0-9]{3,}/gi) || []).filter(
        (word) => !SEO_STOP_WORDS.has(word.toLowerCase()),
      );
      const focusKeyword = titleKeywords.slice(0, 2).join(" ");
      const tags = splitTags(d.tags);
      const tagKeys = new Set(tags.map((tag) => tag.toLowerCase()));
      for (const candidate of [
        focusKeyword,
        title,
        ...headings,
        ...titleKeywords.slice(2),
      ]) {
        if (tags.length >= 3) break;
        const normalizedCandidate = candidate.replace(/\s+/g, " ").trim();
        const tag =
          normalizedCandidate.length > 40
            ? normalizedCandidate.slice(0, 40).replace(/\s+\S*$/, "")
            : normalizedCandidate;
        const key = tag.toLowerCase();
        if (tag && !tagKeys.has(key)) {
          tags.push(tag);
          tagKeys.add(key);
        }
      }

      return {
        ...d,
        title,
        slug: d.slug || slugify(title).slice(0, 60).replace(/-$/, ""),
        shortDescription:
          descriptionIsOptimized || suggestedDescription.length < 5
            ? d.shortDescription
            : suggestedDescription,
        tags: tags.join(", "),
      };
    });
    say("SEO fields filled from your content. Review them before saving.");
  };

  /* ---------- Document dashboard ---------- */
  const sorted = [...documents].sort((a, b) =>
    sort === "title"
      ? a.title.localeCompare(b.title)
      : sort === "pages"
        ? (b.pageCount || 0) - (a.pageCount || 0)
        : b.updatedAt.localeCompare(a.updatedAt),
  );
  const statusSlices = [
    ["Published", "PUBLISHED"],
    ["Drafts", "DRAFT"],
    ["Scheduled", "SCHEDULED"],
    ["Generated", "GENERATED"],
    ["Other", ""],
  ].map(([label, status]) => ({
    label,
    value: documents.filter((d) =>
      status
        ? d.status === status
        : ["UNPUBLISHED", "ARCHIVED"].includes(d.status),
    ).length,
  }));
  const longest = [...documents]
    .sort((a, b) => (b.pageCount || 0) - (a.pageCount || 0))
    .slice(0, 5);
  const maxPages = Math.max(1, ...longest.map((d) => d.pageCount || 0));
  const metrics: Array<[string, number, LucideIcon]> = [
    ["Documents", documents.length, FileText],
    ["Published", statusSlices[0].value, Send],
    ["Drafts", statusSlices[1].value, PenLine],
    [
      "PDF versions",
      documents.reduce(
        (n, d) => n + (d.versions?.length || (d.fileDriveId ? 1 : 0)),
        0,
      ),
      Copy,
    ],
  ];
  const actions = (
    doc: Doc,
  ): Array<[string, LucideIcon, () => void] | false> => {
    const live = doc.status === "PUBLISHED";
    const scheduled = doc.status === "SCHEDULED";
    const archived = doc.status === "ARCHIVED";
    const move = (status: string, done: string) => () =>
      void setStatus(doc.id, status, done);
    return [
      !live && !scheduled && ["Edit", Pencil, () => void openExisting(doc.id)],
      ["Duplicate", Copy, () => void openExisting(doc.id, true)],
      live && [
        "Unpublish",
        Undo2,
        move("UNPUBLISHED", "Document unpublished."),
      ],
      scheduled && [
        "Cancel schedule",
        X,
        move("DRAFT", "Scheduled publication cancelled."),
      ],
      !live &&
        !!doc.fileDriveId && [
          "Publish",
          Send,
          move("PUBLISHED", "Published to Free Resources."),
        ],
      !live &&
        !archived && [
          "Archive",
          Archive,
          move("ARCHIVED", "Document archived."),
        ],
      archived && [
        "Restore",
        RotateCcw,
        move("DRAFT", "Document restored to draft."),
      ],
    ];
  };

  return (
    <section className={styles.wrap}>
      <header className={styles.head}>
        <span className={styles.headIcon}>
          <Flower2 size={24} />
        </span>
        <div>
          <h2>PDF Resource Builder</h2>
          <p>Write, design, preview, and publish a mindful SamaChitta guide.</p>
        </div>
      </header>

      <nav className={styles.segmented} aria-label="PDF resource sections">
        <button
          type="button"
          aria-pressed={!editing}
          onClick={() => editing && closeEditor()}
        >
          <FileText size={16} /> Documents
        </button>
        <button
          type="button"
          aria-pressed={editing}
          onClick={() => !editing && openNew()}
        >
          <Plus size={16} /> {draft.id && editing ? "Edit PDF" : "Add PDF"}
        </button>
      </nav>

      {notice.text && (
        <p
          className={notice.error ? styles.error : styles.notice}
          role={notice.error ? "alert" : "status"}
        >
          {notice.error ? <AlertCircle size={16} /> : <Check size={16} />}
          <span>{notice.text}</span>
          <button type="button" onClick={() => say("")} aria-label="Dismiss">
            <X size={15} />
          </button>
        </p>
      )}

      {!editing ? (
        <>
          <div className={styles.metrics}>
            {metrics.map(([label, value, Icon]) => (
              <article key={label}>
                <Icon size={20} />
                <strong>{value}</strong>
                <span>{label}</span>
              </article>
            ))}
          </div>

          {documents.length > 0 && (
            <div className={styles.charts}>
              <Donut
                title="Status mix"
                slices={statusSlices}
                center={documents.length}
              />
              <figure className={styles.bars}>
                <figcaption>Longest guides (pages)</figcaption>
                {longest.map((d) => (
                  <div key={d.id}>
                    <span>{d.title}</span>
                    <svg
                      viewBox="0 0 100 8"
                      preserveAspectRatio="none"
                      aria-hidden="true"
                    >
                      <rect
                        className={styles.barTrack}
                        width="100"
                        height="8"
                      />
                      <rect
                        className={styles.barFill}
                        width={((d.pageCount || 0) / maxPages) * 100}
                        height="8"
                      />
                    </svg>
                    <strong>{d.pageCount || 0}</strong>
                  </div>
                ))}
              </figure>
            </div>
          )}

          <div className={styles.controls}>
            <label className={styles.search}>
              <Search size={16} />
              <input
                aria-label="Search PDF documents"
                placeholder="Search PDF documents"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </label>
            <select
              aria-label="Filter document status"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
            >
              <option value="">All statuses</option>
              {STATUSES.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
            <select
              aria-label="Sort documents"
              value={sort}
              onChange={(e) => setSort(e.target.value as typeof sort)}
            >
              <option value="recent">Recently updated</option>
              <option value="title">Title A to Z</option>
              <option value="pages">Most pages</option>
            </select>
          </div>

          <div className={styles.docList}>
            {sorted.map((doc) => (
              <article className={styles.docCard} key={doc.id}>
                <div className={styles.docTop}>
                  <FileText size={20} />
                  <span className={styles.badge} data-status={doc.status}>
                    {doc.status}
                  </span>
                </div>
                <strong>{doc.title}</strong>
                <span className={styles.meta}>
                  {doc.category.name}, {doc.pageCount || 0} pages, updated{" "}
                  {new Date(doc.updatedAt).toLocaleDateString()}
                </span>
                <div className={styles.docActions}>
                  {actions(doc).map(
                    (action) =>
                      action &&
                      (() => {
                        const [label, Icon, run] = action;
                        return (
                          <button type="button" key={label} onClick={run}>
                            <Icon size={15} /> {label}
                          </button>
                        );
                      })(),
                  )}
                  {doc.fileDriveId && (
                    <>
                      <a
                        href={`${API}/${doc.id}/pdf`}
                        target="_blank"
                        rel="noreferrer"
                        aria-label={`Preview ${doc.title}`}
                      >
                        <Eye size={15} />
                      </a>
                      <a
                        href={`${API}/${doc.id}/pdf?download=1`}
                        download={`${doc.slug}.pdf`}
                        aria-label={`Download ${doc.title}`}
                      >
                        <ArrowDownToLine size={15} />
                      </a>
                    </>
                  )}
                  {doc.versions?.map((v) => (
                    <a
                      key={v.id}
                      href={`${API}/${doc.id}/versions?version=${v.id}`}
                      aria-label={`Download version ${v.version} of ${doc.title}`}
                    >
                      v{v.version}
                    </a>
                  ))}
                  <button
                    type="button"
                    className={styles.danger}
                    onClick={() => setDeleteTargetId(doc.id)}
                    aria-label={`Delete ${doc.title}`}
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
                {deleteTargetId === doc.id && (
                  <div
                    className={styles.confirm}
                    role="group"
                    aria-label={`Confirm deleting ${doc.title}`}
                  >
                    <span>Delete this document?</span>
                    <button
                      type="button"
                      className={styles.danger}
                      onClick={() => void remove(doc)}
                    >
                      Delete
                    </button>
                    <button
                      type="button"
                      className={styles.secondary}
                      onClick={() => setDeleteTargetId(null)}
                    >
                      Cancel
                    </button>
                  </div>
                )}
              </article>
            ))}
          </div>
          {!documents.length && (
            <div className={styles.empty}>
              <Flower2 size={30} />
              <p>No PDF resources found. Create your first mindful guide.</p>
              <button
                type="button"
                className={styles.primary}
                onClick={openNew}
              >
                <Plus size={16} /> Create PDF resource
              </button>
            </div>
          )}
        </>
      ) : (
        <>
          <div className={styles.topActions}>
            {confirmClose && (
              <div
                className={styles.confirm}
                role="group"
                aria-label="Unsaved changes"
              >
                <span>Discard unsaved changes?</span>
                <button
                  type="button"
                  className={styles.secondary}
                  onClick={() => setConfirmClose(false)}
                >
                  Keep editing
                </button>
                <button
                  type="button"
                  className={styles.danger}
                  onClick={() => closeEditor(true)}
                >
                  Discard
                </button>
              </div>
            )}
            <span className={styles.badge} data-status={draft.status}>
              {draft.status}
            </span>
            <span className={styles.saveState}>
              {busy === "save"
                ? "Saving…"
                : lastSaved
                  ? `Saved ${lastSaved}`
                  : "Autosave starts after first save"}
            </span>
            {(draft.status === "ARCHIVED" || draft.status === "SCHEDULED") &&
              draft.id && (
                <button
                  type="button"
                  className={styles.secondary}
                  onClick={() =>
                    void setStatus(
                      draft.id!,
                      "DRAFT",
                      "The document is now a draft.",
                    )
                  }
                >
                  <RotateCcw size={16} />{" "}
                  {draft.status === "ARCHIVED"
                    ? "Restore draft"
                    : "Cancel schedule"}
                </button>
              )}
            <button
              type="button"
              className={styles.secondary}
              onClick={() => void saveAsDraft()}
              disabled={working || locked}
            >
              <Save size={16} /> Save draft
            </button>
            {pdfUrl && (
              <>
                <a
                  className={styles.secondary}
                  href={pdfUrl}
                  target="_blank"
                  rel="noreferrer"
                >
                  <Eye size={16} /> Preview PDF
                </a>
                <a
                  className={styles.secondary}
                  href={`${pdfUrl}?download=1`}
                  download={`${draft.slug}.pdf`}
                >
                  <ArrowDownToLine size={16} /> Download
                </a>
              </>
            )}
            {draft.status === "PUBLISHED" && draft.id && (
              <button
                type="button"
                className={styles.secondary}
                onClick={() =>
                  void setStatus(
                    draft.id!,
                    "UNPUBLISHED",
                    "Document unpublished.",
                  )
                }
              >
                <Undo2 size={16} /> Unpublish
              </button>
            )}
          </div>

          <nav className={styles.workflow} aria-label="PDF resource steps">
            {STEPS.map(([label, Icon], index) => (
              <button
                type="button"
                key={label}
                data-done={index < activeStep}
                aria-current={activeStep === index ? "step" : undefined}
                onClick={() => goToStep(index)}
              >
                <Icon size={18} />
                <span>{label}</span>
              </button>
            ))}
          </nav>

          {activeStep === 0 && (
            <div
              className={styles.templates}
              role="group"
              aria-label="Branded template"
            >
              {PDF_TEMPLATE_OPTIONS.map(({ id, label, note, Icon }) => (
                <button
                  type="button"
                  key={id}
                  aria-pressed={draft.template === id}
                  onClick={() => update("template", id)}
                >
                  <Icon size={20} />
                  <strong>{label}</strong>
                  <span>{note}</span>
                </button>
              ))}
            </div>
          )}

          {activeStep === 2 && (
            <div className={styles.previewControls}>
              <nav className={styles.segmented} aria-label="Preview layout">
                {(
                  [
                    ["editor", "Editor"],
                    ["split", "Split"],
                    ["preview", "Preview"],
                  ] as const
                ).map(([mode, label]) => (
                  <button
                    type="button"
                    key={mode}
                    aria-pressed={previewMode === mode}
                    onClick={() => setPreviewMode(mode)}
                  >
                    {label}
                  </button>
                ))}
              </nav>
              <select
                aria-label="PDF theme"
                value={draft.template}
                disabled={locked}
                onChange={(e) => {
                  const next = PDF_TEMPLATE_OPTIONS.find(
                    (o) => o.id === e.target.value,
                  );
                  if (next) update("template", next.id);
                }}
              >
                {PDF_TEMPLATE_OPTIONS.map(({ id, label }) => (
                  <option key={id} value={id}>
                    {label}
                  </option>
                ))}
              </select>
              <button
                type="button"
                className={styles.secondary}
                onClick={() =>
                  exactPdf.visible && exactIsCurrent
                    ? setExactPdf((p) => ({ ...p, visible: false }))
                    : void displayExactPdf()
                }
                disabled={
                  working || (locked ? !pdfUrl : !draft.markdown.trim())
                }
              >
                {working ? (
                  <LoaderCircle size={16} className={styles.spin} />
                ) : (
                  <FileDown size={16} />
                )}
                {exactPdf.visible && exactIsCurrent
                  ? "Live preview"
                  : exactPdf.snapshot && !exactIsCurrent
                    ? "Refresh exact PDF"
                    : pdfUrl
                      ? "Show exact PDF"
                      : "Generate exact PDF"}
              </button>
            </div>
          )}

          <div
            className={`${styles.editorShell} ${fullscreen ? styles.fullscreen : ""}`}
            data-step={activeStep}
            data-view={previewMode}
            onKeyDown={(e) => e.key === "Escape" && setFullscreen(false)}
          >
            {(activeStep === 0 ||
              (activeStep === 2 && previewMode !== "preview")) && (
              <div className={styles.editorColumn}>
                <h3>
                  <FileText size={18} /> Resource details
                </h3>
                <div className={styles.metaGrid}>
                  <label>
                    Resource title
                    <input
                      value={draft.title}
                      onChange={(e) => updateTitle(e.target.value)}
                    />
                  </label>
                  <label>
                    URL slug
                    <input
                      value={draft.slug}
                      onChange={(e) => update("slug", slugify(e.target.value))}
                    />
                  </label>
                  {TEXT_FIELDS.map(([key, label]) => (
                    <label key={key}>
                      {label}
                      <input
                        value={draft[key]}
                        onChange={(e) => update(key, e.target.value)}
                      />
                    </label>
                  ))}
                  <label>
                    Category
                    <select
                      value={draft.categoryId}
                      onChange={(e) => update("categoryId", e.target.value)}
                    >
                      <option value="">Choose category</option>
                      {categories.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className={styles.wide}>
                    Short description ({draft.shortDescription.length}/160)
                    <textarea
                      rows={2}
                      value={draft.shortDescription}
                      onChange={(e) =>
                        update("shortDescription", e.target.value)
                      }
                    />
                  </label>
                </div>
                <div className={styles.coverImageSection}>
                  <p className={styles.coverImageHelp}>
                    Resource thumbnail only; it is not included in the PDF. To
                    add an image to the PDF, use Insert image in Write content.
                  </p>
                  {draft.coverDriveId && (
                    <figure className={styles.coverImagePreview}>
                      <Image
                        src={`/api/free-resources/assets/${encodeURIComponent(draft.coverDriveId)}`}
                        alt={`${draft.title || "Resource"} thumbnail preview`}
                        width={480}
                        height={270}
                        unoptimized
                      />
                      <figcaption>Resource thumbnail</figcaption>
                    </figure>
                  )}
                  <div className={styles.coverImageActions}>
                    <label className={styles.upload}>
                      <Upload size={16} />
                      {busy === "cover"
                        ? "Uploading thumbnail…"
                        : draft.coverDriveId
                          ? "Replace resource thumbnail"
                          : "Add resource thumbnail"}
                      <input
                        className={styles.fileInput}
                        type="file"
                        accept={IMAGE_TYPES}
                        disabled={!!busy || locked}
                        onChange={(e) =>
                          void uploadImage(
                            e.target.files?.[0],
                            "cover",
                            e.target,
                          )
                        }
                      />
                    </label>
                    {draft.coverDriveId && (
                      <button
                        type="button"
                        className={styles.secondary}
                        onClick={removeCoverImage}
                        disabled={!!busy || locked}
                        aria-label="Remove resource thumbnail"
                      >
                        <X size={16} /> Remove resource thumbnail
                      </button>
                    )}
                  </div>
                </div>

                {paste.open && (
                  <section
                    className={styles.importPanel}
                    aria-labelledby="paste-panel-title"
                  >
                    <header>
                      <div>
                        <h3 id="paste-panel-title">
                          {MD_FILE.test(paste.name) ? (
                            <FileUp size={18} />
                          ) : (
                            <ClipboardPaste size={18} />
                          )}
                          {MD_FILE.test(paste.name)
                            ? "Review Markdown"
                            : "Paste or write content"}
                        </h3>
                        <span className={styles.meta}>
                          {paste.name}
                          {paste.size !== null
                            ? ` · ${(paste.size / 1024).toFixed(1)} KB`
                            : ""}
                        </span>
                      </div>
                      <button
                        type="button"
                        className={styles.secondary}
                        onClick={closePastePanel}
                        aria-label="Close import panel"
                      >
                        <X size={18} />
                      </button>
                    </header>
                    <label>
                      Markdown content
                      <textarea
                        autoFocus
                        rows={9}
                        value={pastedMarkdown}
                        onChange={(e) => setPastedMarkdown(e.target.value)}
                        placeholder={
                          "# A gentle practice\n\nPaste or write your guide here..."
                        }
                      />
                    </label>
                    <div className={styles.row}>
                      <span className={styles.meta}>
                        {countWords(pastedMarkdown)} words,{" "}
                        {pastedMarkdown.length} characters
                      </span>
                      <button
                        type="button"
                        className={styles.secondary}
                        onClick={() => void pasteFromClipboard()}
                      >
                        <ClipboardPaste size={15} /> Paste from clipboard
                      </button>
                      <button
                        type="button"
                        className={styles.secondary}
                        disabled={!pastedMarkdown}
                        onClick={() => {
                          setPastedMarkdown("");
                          setPaste({
                            open: true,
                            name: "Pasted content",
                            size: null,
                            original: "",
                            formatted: false,
                          });
                        }}
                      >
                        <X size={15} /> Clear
                      </button>
                      <button
                        type="button"
                        className={styles.primary}
                        disabled={!pastedMarkdown.trim() || working || locked}
                        onClick={() => {
                          setPastedMarkdown(normalizeMarkdown(pastedMarkdown));
                          setPaste((p) => ({ ...p, formatted: true }));
                        }}
                      >
                        <Wand2 size={16} />{" "}
                        {paste.formatted ? "Reformat" : "Format content"}
                      </button>
                    </div>
                    {paste.formatted && (
                      <article
                        className={`${styles.rendered} ${styles.importPreview}`}
                        dangerouslySetInnerHTML={{
                          __html: markdownToEditorHtml(
                            normalizeMarkdown(pastedMarkdown),
                            "resource",
                          ),
                        }}
                      />
                    )}
                    <label>
                      Insert content
                      <select
                        value={insertMode}
                        onChange={(e) => {
                          setInsertMode(e.target.value as typeof insertMode);
                          setPendingReplaceMode(null);
                        }}
                      >
                        <option value="cursor">
                          At the current cursor position
                        </option>
                        <option value="append">Append to document</option>
                        <option value="replace">
                          Replace document content
                        </option>
                      </select>
                    </label>
                    {pendingReplaceMode && (
                      <div className={styles.confirm} role="alert">
                        <span>
                          Replace the current document content? You can undo
                          this.
                        </span>
                        <button
                          type="button"
                          className={styles.secondary}
                          onClick={() => setPendingReplaceMode(null)}
                        >
                          Keep current
                        </button>
                        <button
                          type="button"
                          className={styles.primary}
                          onClick={() => commitPaste(pendingReplaceMode, true)}
                        >
                          Replace content
                        </button>
                      </div>
                    )}
                    <footer className={styles.row}>
                      <button
                        type="button"
                        className={styles.secondary}
                        disabled={!paste.formatted}
                        onClick={() => {
                          setPastedMarkdown(paste.original);
                          setPaste((p) => ({ ...p, formatted: false }));
                        }}
                      >
                        Reset to original
                      </button>
                      <button
                        type="button"
                        className={styles.secondary}
                        onClick={() => commitPaste("plain")}
                        disabled={!pastedMarkdown.trim() || working || locked}
                      >
                        Insert as plain text
                      </button>
                      <button
                        type="button"
                        className={styles.primary}
                        onClick={() => commitPaste("formatted")}
                        disabled={
                          !paste.formatted ||
                          !pastedMarkdown.trim() ||
                          working ||
                          locked
                        }
                      >
                        Insert formatted content
                      </button>
                    </footer>
                  </section>
                )}

                <h3>
                  <PenLine size={18} /> Write content
                </h3>
                {outline.length > 0 && (
                  <details className={styles.outline}>
                    <summary>
                      <ListTree size={16} /> Outline ({outline.length})
                    </summary>
                    {outline.map((h, i) => (
                      <button
                        type="button"
                        key={`${i}-${h.text}`}
                        data-level={h.level}
                        onClick={() =>
                          editorRef.current
                            ?.querySelectorAll("h1,h2,h3")
                            [
                              i
                            ]?.scrollIntoView({ behavior: "smooth", block: "center" })
                        }
                      >
                        {h.text}
                      </button>
                    ))}
                  </details>
                )}
                <div
                  className={`${styles.editorBox} ${dragging ? styles.dragging : ""}`}
                  {...dropHandlers}
                >
                  <div
                    className={styles.toolbar}
                    role="toolbar"
                    aria-label="Markdown formatting"
                  >
                    <button
                      type="button"
                      onClick={() => travel(true)}
                      disabled={!history.past.length}
                      title="Undo"
                      aria-label="Undo"
                    >
                      <Undo2 size={16} />
                    </button>
                    <button
                      type="button"
                      onClick={() => travel(false)}
                      disabled={!history.next.length}
                      title="Redo"
                      aria-label="Redo"
                    >
                      <Redo2 size={16} />
                    </button>
                    {TOOLS.map(([title, Icon]) => (
                      <button
                        type="button"
                        key={title}
                        title={title}
                        aria-label={title}
                        disabled={locked}
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => applyTool(title)}
                      >
                        <Icon size={16} />
                      </button>
                    ))}
                    <button
                      type="button"
                      title="Paste or import content"
                      aria-label="Paste or import content"
                      onClick={() => openPastePanel()}
                    >
                      <ClipboardPaste size={16} />
                    </button>
                    <button
                      type="button"
                      title="Find and replace"
                      aria-label="Find and replace"
                      aria-pressed={find.open}
                      onClick={() => setFind((f) => ({ ...f, open: !f.open }))}
                    >
                      <Search size={16} />
                    </button>
                    <label title="Insert image">
                      <ImagePlus size={16} />
                      <input
                        className={styles.fileInput}
                        aria-label="Insert image"
                        type="file"
                        accept={IMAGE_TYPES}
                        disabled={!!busy || locked}
                        onChange={(e) =>
                          void uploadImage(
                            e.target.files?.[0],
                            "content",
                            e.target,
                          )
                        }
                      />
                    </label>
                    <label title="Import Markdown file">
                      <FileUp size={16} />
                      <input
                        className={styles.fileInput}
                        aria-label="Import Markdown file"
                        type="file"
                        accept={MD_ACCEPT}
                        onChange={(e) => {
                          void importMarkdown(e.target.files?.[0]);
                          e.target.value = "";
                        }}
                      />
                    </label>
                    <button
                      type="button"
                      onClick={downloadMarkdown}
                      disabled={!draft.markdown}
                      title="Download .md"
                      aria-label="Download Markdown"
                    >
                      <FileDown size={16} />
                    </button>
                    <button
                      type="button"
                      onClick={() => setFullscreen((v) => !v)}
                      title="Toggle full screen"
                      aria-label="Toggle full screen"
                    >
                      {fullscreen ? (
                        <Minimize2 size={16} />
                      ) : (
                        <Maximize2 size={16} />
                      )}
                    </button>
                  </div>
                  {find.open && (
                    <div className={styles.findPanel}>
                      <input
                        aria-label="Find"
                        placeholder="Find"
                        value={find.text}
                        onChange={(e) =>
                          setFind((f) => ({ ...f, text: e.target.value }))
                        }
                      />
                      <input
                        aria-label="Replace with"
                        placeholder="Replace with"
                        value={find.replace}
                        onChange={(e) =>
                          setFind((f) => ({ ...f, replace: e.target.value }))
                        }
                      />
                      <button
                        type="button"
                        className={styles.secondary}
                        onClick={replaceAll}
                        disabled={!find.text || locked}
                      >
                        Replace all
                      </button>
                    </div>
                  )}
                  <div
                    ref={editorRef}
                    className={styles.richEditor}
                    contentEditable={!locked}
                    suppressContentEditableWarning
                    role="textbox"
                    aria-label="Formatted PDF content editor"
                    aria-multiline="true"
                    aria-readonly={locked}
                    data-placeholder="Write your guide here. Use the toolbar to format content."
                    onInput={syncEditorMarkdown}
                    onKeyDown={onShortcut}
                    onKeyUp={saveEditorRange}
                    onMouseUp={saveEditorRange}
                    onBlur={saveEditorRange}
                    onPaste={onEditorPaste}
                    spellCheck
                  />
                  <div className={styles.counter}>
                    <span>
                      {words} words, about {Math.ceil(words / 200)} min read
                    </span>
                    <progress
                      max={WORD_GOAL}
                      value={words}
                      aria-label={`Word goal of ${WORD_GOAL}`}
                    />
                  </div>
                </div>
                {(draft.images.length > 0 || busy === "image") && (
                  <div className={styles.imageList}>
                    <strong>Content images</strong>
                    {draft.images.map((img, i) => (
                      <div key={img.driveFileId}>
                        <input
                          aria-label="Image caption"
                          placeholder="Caption"
                          value={img.caption}
                          onChange={(e) =>
                            updateImage(i, { caption: e.target.value })
                          }
                        />
                        <input
                          aria-label="Image alternative text"
                          placeholder="Alt text"
                          value={img.alt}
                          onChange={(e) =>
                            updateImage(i, { alt: e.target.value })
                          }
                        />
                        <select
                          aria-label="Image width"
                          value={img.width}
                          onChange={(e) =>
                            updateImage(i, {
                              width: e.target.value as ImageRef["width"],
                            })
                          }
                        >
                          <option value="full">Full width</option>
                          <option value="half">Half width</option>
                        </select>
                        <select
                          aria-label="Image alignment"
                          value={img.align}
                          onChange={(e) =>
                            updateImage(i, {
                              align: e.target.value as ImageRef["align"],
                            })
                          }
                        >
                          <option value="center">Center</option>
                          <option value="left">Left</option>
                          <option value="right">Right</option>
                        </select>
                        <button
                          type="button"
                          className={styles.danger}
                          onClick={() => removeImage(img.driveFileId)}
                          aria-label="Remove image"
                        >
                          <X size={15} />
                        </button>
                      </div>
                    ))}
                    {busy === "image" && (
                      <div
                        className={styles.imageUploadSkeleton}
                        role="status"
                        aria-live="polite"
                        aria-busy="true"
                      >
                        <span
                          className={styles.imageSkeletonPreview}
                          aria-hidden="true"
                        />
                        <span
                          className={styles.imageSkeletonDetails}
                          aria-hidden="true"
                        >
                          <span className={styles.imageSkeletonLine} />
                          <span className={styles.imageSkeletonShort} />
                        </span>
                        <span className={styles.imageUploadLabel}>
                          Compressing and uploading image…
                        </span>
                        <LoaderCircle
                          size={18}
                          className={styles.spin}
                          aria-hidden="true"
                        />
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {activeStep === 2 && previewMode !== "editor" && (
              <aside className={styles.previewColumn}>
                <div className={styles.previewBar}>
                  <span>
                    <Eye size={15} />{" "}
                    {exactPdf.visible && exactIsCurrent
                      ? "Exact PDF"
                      : "Live preview"}
                    : {template.label}
                  </span>
                  <span>
                    {draft.settings.pageSize.toUpperCase()},{" "}
                    {draft.settings.orientation}
                  </span>
                </div>
                {exactPdf.visible && !exactIsCurrent && (
                  <p className={styles.notice} role="status">
                    Content or theme changed. Refresh the exact PDF to update
                    it.
                  </p>
                )}
                {exactPdf.visible && exactIsCurrent ? (
                  <iframe
                    key={exactPdf.key}
                    className={styles.pdfFrame}
                    src={`${pdfUrl}?preview=${exactPdf.key}`}
                    title={`Exact PDF preview: ${draft.title}`}
                  />
                ) : (
                  <div
                    className={styles.paper}
                    data-template={draft.template}
                    data-orientation={draft.settings.orientation}
                    data-font={draft.settings.fontFamily || "helvetica"}
                  >
                    {draft.settings.watermark && (
                      <img className={styles.watermark} src={LOGO} alt="" />
                    )}
                    <div className={styles.paperBrand}>
                      <img src={LOGO} alt="SamaChitta logo" />
                      <strong>SAMACHITTA</strong>
                      <span>MINDFUL LIVING</span>
                    </div>
                    {draft.settings.coverPage && (
                      <div className={styles.cover}>
                        <template.Icon size={28} />
                        <h1>{draft.title || "Your resource title"}</h1>
                        {draft.subtitle && <p>{draft.subtitle}</p>}
                        <small>
                          {draft.author || "SamaChitta"}, www.samachitta.com
                        </small>
                        <CoverArt />
                      </div>
                    )}
                    <article
                      className={styles.rendered}
                      dangerouslySetInnerHTML={{ __html: previewHtml }}
                    />
                    <div className={styles.paperFooter}>
                      www.samachitta.com, © SamaChitta
                    </div>
                  </div>
                )}
              </aside>
            )}
          </div>

          {activeStep === 0 && (
            <details className={styles.settings}>
              <summary>Page and document settings</summary>
              <div className={styles.metaGrid}>
                {SELECTS.map(([key, label, options]) => (
                  <label key={key}>
                    {label}
                    <select
                      value={draft.settings[key] || options[0]}
                      onChange={(e) => setSetting(key, e.target.value)}
                    >
                      {options.map((o) => (
                        <option key={o} value={o}>
                          {o}
                        </option>
                      ))}
                    </select>
                  </label>
                ))}
                {NUMBERS.map(([key, label, min, max, step]) => (
                  <label key={key}>
                    {label}
                    <input
                      type="number"
                      min={min}
                      max={max}
                      step={step}
                      value={draft.settings[key]}
                      onChange={(e) => setSetting(key, Number(e.target.value))}
                    />
                  </label>
                ))}
                {TOGGLES.map((key) => (
                  <label className={styles.toggle} key={key}>
                    <input
                      type="checkbox"
                      checked={draft.settings[key]}
                      onChange={(e) => setSetting(key, e.target.checked)}
                    />
                    {key.replace(/([A-Z])/g, " $1")}
                  </label>
                ))}
                <label className={styles.toggle}>
                  <input
                    type="checkbox"
                    checked={draft.isDownloadable}
                    onChange={(e) => update("isDownloadable", e.target.checked)}
                  />
                  Allow downloads
                </label>
                <label className={styles.toggle}>
                  <input
                    type="checkbox"
                    checked={draft.isFeatured}
                    onChange={(e) => update("isFeatured", e.target.checked)}
                  />
                  Featured resource
                </label>
              </div>
            </details>
          )}

          {activeStep === 1 && (
            <section className={styles.panel} aria-label="SEO check">
              <div className={styles.seoHeader}>
                <div>
                  <h3>
                    <Search size={18} /> Search appearance
                  </h3>
                  <p className={styles.meta}>
                    Edit the title, URL, description, and keywords shown in
                    search results.
                  </p>
                </div>
                <button
                  type="button"
                  className={styles.secondary}
                  onClick={autofillSeo}
                  disabled={locked}
                >
                  <Wand2 size={15} /> Autofill from content
                </button>
              </div>
              <div className={`${styles.metaGrid} ${styles.seoFields}`}>
                <label>
                  Resource title / SEO title
                  <input
                    value={draft.title}
                    maxLength={180}
                    disabled={locked}
                    onChange={(e) => updateTitle(e.target.value)}
                    aria-describedby="pdf-seo-title-hint"
                  />
                  <span id="pdf-seo-title-hint" className={styles.fieldHint}>
                    {draft.title.length} characters · 30–60 recommended.
                    Also used as the resource title.
                  </span>
                </label>
                <label>
                  URL slug
                  <input
                    value={draft.slug}
                    maxLength={120}
                    disabled={locked}
                    onChange={(e) => update("slug", slugify(e.target.value))}
                  />
                  <span className={styles.fieldHint}>
                    Used in the public resource URL.
                  </span>
                </label>
                <label className={styles.wide}>
                  Resource description / SEO description
                  <textarea
                    rows={3}
                    value={draft.shortDescription}
                    maxLength={320}
                    disabled={locked}
                    onChange={(e) =>
                      update("shortDescription", e.target.value)
                    }
                    aria-describedby="pdf-seo-description-hint"
                  />
                  <span
                    id="pdf-seo-description-hint"
                    className={styles.fieldHint}
                  >
                    {draft.shortDescription.length}/160 characters · 120–160
                    recommended. Also shown on the resource page.
                  </span>
                </label>
                <label className={styles.wide}>
                  Tags and focus keyword
                  <input
                    value={draft.tags}
                    maxLength={1200}
                    disabled={locked}
                    onChange={(e) => update("tags", e.target.value)}
                    placeholder="mindfulness, breathing, stress relief"
                  />
                  <span className={styles.fieldHint}>
                    Separate tags with commas. The first tag is the focus
                    keyword.
                  </span>
                </label>
              </div>
              <div className={styles.charts}>
                <Donut
                  title="SEO score"
                  slices={[{ label: "Checks passed", value: passed }]}
                  max={checks.length}
                  center={score}
                />
                <div className={styles.serp}>
                  <span>www.samachitta.com/free-resources/{draft.slug}</span>
                  <strong>{draft.title}</strong>
                  <p>{draft.shortDescription}</p>
                </div>
              </div>
              <ul className={styles.seoList}>
                {checks.map(([label, ok]) => (
                  <li key={label} data-ok={ok}>
                    {ok ? (
                      <CheckCircle2 size={16} aria-label="Passed" />
                    ) : (
                      <AlertCircle size={16} aria-label="Needs work" />
                    )}
                    {label}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {activeStep === 3 && (
            <section
              className={styles.panel}
              aria-labelledby="pdf-publish-heading"
            >
              <h3 id="pdf-publish-heading">
                <Send size={18} /> Save, schedule, or publish
              </h3>
              <p className={styles.meta}>
                An exact PDF preview is reused when its content is unchanged;
                otherwise, the latest PDF is generated before publishing.
              </p>
              {draft.status === "SCHEDULED" && (
                <p className={styles.notice} role="status">
                  <CalendarClock size={17} />
                  Scheduled for{" "}
                  {scheduleInput
                    ? new Date(scheduleInput).toLocaleString()
                    : "publication"}
                  .
                </p>
              )}
              <label>
                Publication date and time (your local timezone)
                <input
                  type="datetime-local"
                  value={scheduleInput}
                  onChange={(e) => setScheduleInput(e.target.value)}
                  disabled={locked || working}
                />
              </label>
              <div className={styles.row}>
                <button
                  type="button"
                  className={styles.secondary}
                  onClick={() => void saveAsDraft()}
                  disabled={working || locked}
                >
                  <Save size={16} /> Save draft
                </button>
                <button
                  type="button"
                  className={styles.secondary}
                  onClick={() => void publish(true)}
                  disabled={working || locked || !scheduleInput}
                >
                  <CalendarClock size={16} /> Schedule
                </button>
                <button
                  type="button"
                  className={styles.primary}
                  onClick={() => void publish(false)}
                  disabled={working || locked}
                >
                  {busy === "generate" ? (
                    <LoaderCircle className={styles.spin} size={16} />
                  ) : (
                    <Send size={16} />
                  )}
                  {busy === "generate" ? "Preparing PDF…" : "Publish now"}
                </button>
              </div>
            </section>
          )}

          <div className={styles.stepActions}>
            <button
              type="button"
              className={styles.secondary}
              onClick={() => goToStep(activeStep - 1)}
              disabled={activeStep === 0}
            >
              <ArrowLeft size={16} /> Back
            </button>
            <span>
              Step {activeStep + 1} of {STEPS.length}
            </span>
            {activeStep < STEPS.length - 1 && (
              <button
                type="button"
                className={styles.primary}
                onClick={() => goToStep(activeStep + 1)}
                disabled={locked}
              >
                Continue to {STEPS[activeStep + 1][0]} <ArrowRight size={16} />
              </button>
            )}
          </div>
        </>
      )}
    </section>
  );
}
