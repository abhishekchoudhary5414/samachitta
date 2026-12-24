"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent, type DragEvent, type KeyboardEvent } from "react";
import {
    Archive, ArrowDownToLine, ArrowLeft, Bold, BookOpen, Check, Code2, Copy, Eye, FilePlus2, FileText, FileUp,
    Flower2, GraduationCap, Heading1, Heading2, Heading3, ImagePlus, Italic, Leaf, List, ListOrdered, LoaderCircle,
    Maximize2, Minimize2, Minus, NotebookPen, PenLine, Pencil, Quote, Redo2, RotateCcw, Save, Search, Send, Sparkles,
    Table2, Trash2, Undo2, Upload, X, type LucideIcon,
} from "lucide-react";
import { DEFAULT_PDF_SETTINGS, parseResourceMarkdown, type PdfSettings, type PdfTemplate } from "../../../lib/pdf-resource-builder";
import type { MarkdownBlock } from "../../../lib/pdf-resource-markdown";
import { PDF_TEMPLATE_OPTIONS } from "./pdfTemplates";
import styles from "./PdfResourceBuilder.module.css";

type Category = { id: string; name: string; slug: string };
type ImageRef = { driveFileId: string; alt: string; caption: string; width: "full" | "half"; align: "center" | "left" | "right" };
type Doc = {
    id: string; title: string; slug: string; subtitle?: string | null; shortDescription: string; author: string | null;
    categoryId: string; category: Category; tags: string[]; markdown: string; template: PdfTemplate; settings: PdfSettings;
    status: string; isDownloadable: boolean; isFeatured: boolean; fileDriveId: string | null; fileSize: string | null;
    pageCount: number | null; thumbnailDriveId: string | null; coverDriveId?: string | null; images?: ImageRef[];
    updatedAt: string; versions?: Array<{ id: string; version: number }>;
};
type Draft = {
    id?: string; title: string; slug: string; subtitle: string; shortDescription: string; author: string; categoryId: string;
    tags: string; markdown: string; template: PdfTemplate; settings: PdfSettings; status: string; isDownloadable: boolean;
    isFeatured: boolean; coverDriveId: string; thumbnailDriveId: string; fileDriveId?: string | null; images: ImageRef[];
};

const API = "/api/admin/pdf-resources";
const STATUSES = ["DRAFT", "GENERATED", "PUBLISHED", "UNPUBLISHED", "ARCHIVED"];
const TOOLS: Array<{ title: string; Icon: LucideIcon; before: string; after?: string; sample?: string }> = [
    { title: "Heading 1", Icon: Heading1, before: "# ", sample: "Heading" },
    { title: "Heading 2", Icon: Heading2, before: "## ", sample: "Heading" },
    { title: "Heading 3", Icon: Heading3, before: "### ", sample: "Heading" },
    { title: "Bold (Ctrl+B)", Icon: Bold, before: "**", after: "**" },
    { title: "Italic (Ctrl+I)", Icon: Italic, before: "*", after: "*" },
    { title: "Bulleted list", Icon: List, before: "- ", sample: "List item" },
    { title: "Numbered list", Icon: ListOrdered, before: "1. ", sample: "List item" },
    { title: "Quote", Icon: Quote, before: "> ", sample: "Quote" },
    { title: "Code block", Icon: Code2, before: "```\n", after: "\n```", sample: "Code" },
    { title: "Insert table", Icon: Table2, before: "\n| Heading | Heading |\n| --- | --- |\n| Cell | Cell |\n", sample: "" },
    { title: "Insert page break", Icon: Minus, before: "\n<!-- pagebreak -->\n", sample: "" },
];
const NUMBER_SETTINGS = [
    { key: "fontSize", label: "Font size", min: 8, max: 24, step: 1 },
    { key: "headingSize", label: "Heading size", min: 14, max: 48, step: 1 },
    { key: "lineSpacing", label: "Line spacing", min: 1, max: 2.5, step: 0.1 },
    { key: "margin", label: "Page margin", min: 20, max: 72, step: 1 },
] as const;
const TOGGLE_SETTINGS = ["coverPage", "header", "footer", "pageNumbers", "tableOfContents", "watermark", "closingPage"] as const;
const SERVER_KEYS = new Set(["id", "status", "fileDriveId"]);
const IMAGE_TYPES = "image/png,image/jpeg,image/webp";

const blankDraft = (categoryId = ""): Draft => ({
    title: "", slug: "", subtitle: "", shortDescription: "", author: "", categoryId, tags: "", markdown: "",
    template: "classic", settings: { ...DEFAULT_PDF_SETTINGS, watermark: true }, status: "DRAFT", isDownloadable: true,
    isFeatured: false, coverDriveId: "", thumbnailDriveId: "", images: [],
});
const draftFromDoc = (doc: Doc): Draft => ({
    id: doc.id, title: doc.title, slug: doc.slug, subtitle: doc.subtitle || "", shortDescription: doc.shortDescription,
    author: doc.author || "", categoryId: doc.categoryId, tags: doc.tags.join(", "), markdown: doc.markdown,
    template: doc.template, settings: { ...DEFAULT_PDF_SETTINGS, ...doc.settings }, status: doc.status,
    isDownloadable: doc.isDownloadable, isFeatured: doc.isFeatured, coverDriveId: doc.coverDriveId || "",
    thumbnailDriveId: doc.thumbnailDriveId || "", fileDriveId: doc.fileDriveId, images: doc.images ?? [],
});
/** Compares only what the user edits, so server fields never trigger an autosave. */
const snapshot = (draft: Draft) => JSON.stringify(draft, (key, value) => (SERVER_KEYS.has(key) ? undefined : value));
const slugify = (text: string) => text.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const escapeHtml = (value: string) => value.replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char] || char);
const inline = (value: string) => escapeHtml(value).replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>").replace(/\*(.+?)\*/g, "<em>$1</em>");
const errorText = (reason: unknown, fallback: string) => (reason instanceof Error ? reason.message : fallback);

/** Fills the empty fields of a draft from the contents of a .md file. */
function fromMarkdown(base: Draft, markdown: string, fileName: string): Draft {
    const title = base.title || markdown.match(/^#\s+(.+)$/m)?.[1].replace(/[*_`]/g, "").trim() || fileName.replace(/\.(md|markdown)$/i, "").replace(/[-_]+/g, " ");
    const paragraph = markdown.split("\n").map((line) => line.trim()).find((line) => line && !/^([#>|!<`-]|\*\s|\d+\.)/.test(line));
    const description = paragraph?.replace(/[*_`[\]]/g, "").slice(0, 160);
    return { ...base, markdown, title, slug: base.slug || slugify(title), shortDescription: base.shortDescription || description || `${title}: a SamaChitta guide.` };
}

async function request<T extends object>(url: string, fallback: string, method = "GET", body?: object): Promise<T> {
    const response = await fetch(url, {
        method,
        cache: "no-store",
        ...(body ? { headers: { "content-type": "application/json" }, body: JSON.stringify(body) } : {}),
    });
    const result = (await response.json().catch(() => ({}))) as T & { error?: string };
    if (!response.ok) throw new Error(result.error || fallback);
    return result;
}

/* ---------- Animated nature artwork ---------- */

const LEAF = "M0 0C9-13 27-13 36 0C27 13 9 13 0 0Z";
const PETAL = "M0 0C-13-16-11-38 0-50C11-38 13-16 0 0Z";
const PETAL_ANGLES = [-72, -36, 0, 36, 72];

function Lotus({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
    return (
        <g transform={`translate(${x} ${y}) scale(${scale})`}>
            <g className={styles.bloom}>
                {PETAL_ANGLES.map((angle) => (
                    <path key={angle} className={styles.petal} d={PETAL} transform={`rotate(${angle})`} />
                ))}
            </g>
        </g>
    );
}

/** Logo mark. Replace the contents with your own logo SVG if you have one. */
function BrandMark({ className }: { className?: string }) {
    return (
        <svg className={className} viewBox="-60 -62 120 76" aria-hidden="true">
            <Lotus x={0} y={0} />
            <path className={styles.markBase} d="M-48 6Q0 18 48 6" />
        </svg>
    );
}

function SkyBackground() {
    const leaves = [[120, 160], [330, 520], [640, 90], [910, 430], [1110, 220], [1300, 600]];
    return (
        <svg className={styles.sky} viewBox="0 0 1440 800" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
            <g transform="translate(1270 130)">
                <circle className={`${styles.sunHalo} ${styles.breathe}`} r="90" />
                <circle className={styles.sunCore} r="42" />
            </g>
            {[[180, 110], [760, 200]].map(([x, y]) => (
                <g key={x} transform={`translate(${x} ${y})`}>
                    <g className={styles.drift}>
                        <ellipse className={styles.cloud} rx="90" ry="24" />
                        <ellipse className={styles.cloud} cx="-20" cy="-18" rx="44" ry="28" />
                        <ellipse className={styles.cloud} cx="34" cy="-10" rx="36" ry="22" />
                    </g>
                </g>
            ))}
            {leaves.map(([x, y]) => (
                <g key={x} transform={`translate(${x} ${y})`}>
                    <g className={styles.floatLeaf}>
                        <path className={styles.leaf} d={LEAF} />
                    </g>
                </g>
            ))}
        </svg>
    );
}

function LakeScene() {
    return (
        <svg className={styles.scene} viewBox="0 0 1440 260" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
            <path className={styles.hillFar} d="M0 170Q220 60 470 150T960 130T1440 120V260H0Z" />
            <path className={styles.hillNear} d="M0 200Q300 130 620 195T1440 175V260H0Z" />

            {[[190, 196, 1], [1265, 186, 1.15]].map(([x, y, s]) => (
                <g key={x} transform={`translate(${x} ${y}) scale(${s})`}>
                    <path className={styles.trunk} d="M-5 0L-3-60H3L5 0Z" />
                    <g className={styles.sway}>
                        <circle className={styles.crown} cy="-86" r="36" />
                        <circle className={styles.crown} cx="-26" cy="-64" r="26" />
                        <circle className={styles.crown} cx="26" cy="-66" r="28" />
                    </g>
                </g>
            ))}

            {/* Meditating figure with breathing aura */}
            <g transform="translate(720 188)">
                <circle className={`${styles.aura} ${styles.breathe}`} cy="-38" r="66" />
                <circle className={`${styles.ring} ${styles.pulse}`} cy="-38" r="52" />
                <ellipse className={styles.rock} cy="14" rx="74" ry="14" />
                <path className={styles.robe} d="M-50 8Q-30-14-14-12L-18-44Q0-60 18-44L14-12Q30-14 50 8Q0 20-50 8Z" />
                <circle className={styles.skin} cy="-70" r="15" />
                <path className={styles.arms} d="M-17-40Q-30-14-6-8M17-40Q30-14 6-8" />
            </g>

            <path className={`${styles.wave} ${styles.waveBack}`} d="M-240 214q60-14 120 0t120 0t120 0t120 0t120 0t120 0t120 0t120 0t120 0t120 0t120 0t120 0V260H-240Z" />
            <path className={`${styles.wave} ${styles.waveFront}`} d="M-240 232q60-12 120 0t120 0t120 0t120 0t120 0t120 0t120 0t120 0t120 0t120 0t120 0t120 0t120 0t120 0V260H-240Z" />
            <Lotus x={480} y={236} scale={0.6} />
            <Lotus x={960} y={244} scale={0.75} />

            {[[380, 60], [430, 84], [1040, 50]].map(([x, y]) => (
                <g key={x} transform={`translate(${x} ${y})`}>
                    <path className={styles.bird} d="M-12 0Q-6-8 0 0Q6-8 12 0" />
                </g>
            ))}
        </svg>
    );
}

/** Decoration drawn behind the text on each template preview. */
function PageArt({ showLogo }: { showLogo: boolean }) {
    return (
        <div className={styles.pageArt} aria-hidden="true">
            {showLogo && <BrandMark className={styles.watermark} />}
            {[styles.cornerTop, styles.cornerBottom].map((corner) => (
                <svg key={corner} className={corner} viewBox="0 0 140 140">
                    <path className={styles.branch} d="M0 14Q70 20 118 122" />
                    {[[22, 18, -40], [42, 24, 62], [66, 44, -12], [80, 60, 92], [98, 86, 18]].map(([x, y, r]) => (
                        <path key={x} className={styles.leaf} d={LEAF} transform={`translate(${x} ${y}) rotate(${r}) scale(0.8)`} />
                    ))}
                </svg>
            ))}
        </div>
    );
}

/* ---------- Builder ---------- */

export default function PdfResourceBuilder({ categories }: { categories: Category[] }) {
    const [documents, setDocuments] = useState<Doc[]>([]);
    const [draft, setDraft] = useState<Draft>(() => blankDraft(categories[0]?.id));
    const [editing, setEditing] = useState(false);
    const [subView, setSubView] = useState<"list" | "create" | "categories">("list");
    const [busy, setBusy] = useState<"" | "save" | "generate" | "cover" | "image">("");
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");
    const [query, setQuery] = useState("");

    useEffect(() => {
      const applyView = (view: string | null) => {
        if (view === "create") {
          setSubView("create");
          setDraft(blankDraft(categories[0]?.id));
          setEditing(true);
        } else if (view === "categories") {
          setSubView("categories");
          setEditing(false);
        } else if (view === "list") {
          setSubView("list");
          setEditing(false);
        } else if (view === "create_pdf") {
          const seed = sessionStorage.getItem("free_resources_pdf_seed");
          sessionStorage.removeItem("free_resources_pdf_seed");
          const next = blankDraft(categories[0]?.id);
          if (seed) {
            try {
              const values = JSON.parse(seed) as Partial<Draft>;
              Object.assign(next, values, { status: "DRAFT", isFeatured: false, fileDriveId: null, images: [] });
            } catch { /* Invalid optional seed; open a clean draft instead. */ }
          }
          setSubView("create");
          setDraft(next);
          setEditing(true);
          setPane("write");
        }
      };
      const initial = sessionStorage.getItem("free_resources_subtab");
      if (initial) {
        sessionStorage.removeItem("free_resources_subtab");
        applyView(initial);
      }
      const handler = (e: Event) => {
        sessionStorage.removeItem("free_resources_subtab");
        applyView((e as CustomEvent<string>).detail);
      };
      window.addEventListener("free-resources-subtab", handler);
      return () => window.removeEventListener("free-resources-subtab", handler);
    }, [categories]);
    const [filter, setFilter] = useState("");
    const [fullscreen, setFullscreen] = useState(false);
    const [pane, setPane] = useState<"write" | "preview">("write");
    const [dragging, setDragging] = useState(false);
    const [history, setHistory] = useState<string[]>([]);
    const [future, setFuture] = useState<string[]>([]);
    const [lastSaved, setLastSaved] = useState("");
    const editorRef = useRef<HTMLTextAreaElement>(null);
    const savedState = useRef("");

    const locked = draft.status === "PUBLISHED" || draft.status === "ARCHIVED";
    const working = busy === "save" || busy === "generate";
    const pdfUrl = draft.id && draft.fileDriveId ? `${API}/${draft.id}/pdf` : "";
    const template = PDF_TEMPLATE_OPTIONS.find((item) => item.id === draft.template) ?? PDF_TEMPLATE_OPTIONS[0];
    const words = draft.markdown.trim() ? draft.markdown.trim().split(/\s+/).length : 0;

    const load = useCallback(async () => {
        const params = new URLSearchParams({ ...(query ? { q: query } : {}), ...(filter ? { status: filter } : {}) });
        try {
            const result = await request<{ documents: Doc[] }>(`${API}?${params}`, "Could not load documents.");
            setDocuments(result.documents);
        } catch (reason) {
            setError(errorText(reason, "Could not load documents."));
        }
    }, [filter, query]);

    useEffect(() => {
        const timer = window.setTimeout(() => void load(), 250);
        return () => window.clearTimeout(timer);
    }, [load]);

    const update = <K extends keyof Draft>(key: K, value: Draft[K]) => setDraft((old) => ({ ...old, [key]: value }));
    const setSetting = <K extends keyof PdfSettings>(key: K, value: PdfSettings[K]) => setDraft((old) => ({ ...old, settings: { ...old.settings, [key]: value } }));
    const updateImage = (index: number, patch: Partial<ImageRef>) => setDraft((old) => ({ ...old, images: old.images.map((image, i) => (i === index ? { ...image, ...patch } : image)) }));

    const saveDraft = useCallback(async (data: Draft, quiet = false) => {
        if (!data.title.trim() || !data.slug.trim() || !data.categoryId || !data.shortDescription.trim()) {
            if (!quiet) setError("Add title, slug, description, and category before saving.");
            return null;
        }
        setBusy("save");
        if (!quiet) { setError(""); setMessage(""); }
        try {
            const { document: saved } = await request<{ document: Doc }>(API, "Draft save failed.", "POST", {
                ...data,
                tags: data.tags.split(",").map((tag) => tag.trim()).filter(Boolean),
                coverDriveId: data.coverDriveId || null,
                thumbnailDriveId: data.thumbnailDriveId || null,
            });
            setDraft((old) => ({ ...old, id: saved.id }));
            savedState.current = snapshot(data);
            setLastSaved(new Date().toLocaleTimeString());
            if (!quiet) setMessage("Draft saved safely.");
            await load();
            return saved;
        } catch (reason) {
            if (!quiet) setError(errorText(reason, "Draft could not be saved."));
            return null;
        } finally {
            setBusy("");
        }
    }, [load]);

    const generate = async (data: Draft) => {
        const saved = await saveDraft(data);
        if (!saved) return;
        setBusy("generate");
        try {
            const { document: result } = await request<{ document: Doc }>(`${API}/generate`, "PDF generation failed.", "POST", { id: saved.id });
            setDraft((old) => ({ ...old, status: result.status, fileDriveId: result.fileDriveId }));
            setMessage(`PDF generated · ${result.pageCount} pages · ${Math.max(1, Math.round(Number(result.fileSize) / 1024))} KB`);
            await load();
        } catch (reason) {
            setError(errorText(reason, "PDF generation failed."));
        } finally {
            setBusy("");
        }
    };

    useEffect(() => {
        if (!editing || !draft.id || locked || busy) return;
        const timer = window.setTimeout(() => { if (snapshot(draft) !== savedState.current) void saveDraft(draft, true); }, 1800);
        return () => window.clearTimeout(timer);
    }, [draft, editing, locked, busy, saveDraft]);

    useEffect(() => {
        const guard = (event: BeforeUnloadEvent) => {
            if (editing && snapshot(draft) !== savedState.current) { event.preventDefault(); event.returnValue = ""; }
        };
        window.addEventListener("beforeunload", guard);
        return () => window.removeEventListener("beforeunload", guard);
    }, [draft, editing]);

    const openEditor = (next: Draft, saved: string) => {
        setDraft(next);
        savedState.current = saved;
        setEditing(true);
        setPane("write");
        setHistory([]);
        setFuture([]);
        setLastSaved("");
        setError("");
        setMessage("");
    };
    const openNew = () => { const next = blankDraft(categories[0]?.id); openEditor(next, snapshot(next)); };

    const closeEditor = () => {
        if (snapshot(draft) !== savedState.current && !window.confirm("Leave without saving your latest changes?")) return;
        setEditing(false);
        setFullscreen(false);
        void load();
    };

    const fetchDoc = async (id: string) => (await request<{ document: Doc }>(`${API}/${id}`, "Could not open this document.")).document;

    const openExisting = async (id: string) => {
        try {
            const next = draftFromDoc(await fetchDoc(id));
            openEditor(next, snapshot(next));
        } catch (reason) {
            setError(errorText(reason, "Could not open this document."));
        }
    };

    const duplicate = async (id: string) => {
        try {
            const source = draftFromDoc(await fetchDoc(id));
            openEditor({
                ...source, id: undefined, fileDriveId: null, title: `${source.title} copy`, slug: `${source.slug}-copy`,
                status: "DRAFT", isFeatured: false, coverDriveId: source.coverDriveId || source.thumbnailDriveId,
            }, "");
        } catch (reason) {
            setError(errorText(reason, "Could not duplicate this document."));
        }
    };

    const setStatus = async (id: string, status: string, done: string) => {
        try {
            await request(`${API}/${id}`, "Status update failed.", "PATCH", { status });
            setDraft((old) => (old.id === id ? { ...old, status } : old));
            setMessage(done);
            await load();
        } catch (reason) {
            setError(errorText(reason, "Status update failed."));
        }
    };

    const remove = async (doc: Doc) => {
        if (!window.confirm(`Delete “${doc.title}”? This cannot be undone.`)) return;
        try {
            await request(`${API}/${doc.id}`, "Delete failed.", "DELETE");
            await load();
        } catch (reason) {
            setError(errorText(reason, "Delete failed."));
        }
    };

    const changeMarkdown = (markdown: string) => {
        setHistory((items) => [...items.slice(-49), draft.markdown]);
        setFuture([]);
        update("markdown", markdown);
    };
    const undo = () => {
        if (!history.length) return;
        setFuture((items) => [...items, draft.markdown]);
        update("markdown", history[history.length - 1]);
        setHistory((items) => items.slice(0, -1));
    };
    const redo = () => {
        if (!future.length) return;
        setHistory((items) => [...items, draft.markdown]);
        update("markdown", future[future.length - 1]);
        setFuture((items) => items.slice(0, -1));
    };
    const insert = (before: string, after = "", sample = "text") => {
        const area = editorRef.current;
        const start = area?.selectionStart ?? draft.markdown.length;
        const end = area?.selectionEnd ?? start;
        const selected = draft.markdown.slice(start, end) || sample;
        changeMarkdown(`${draft.markdown.slice(0, start)}${before}${selected}${after}${draft.markdown.slice(end)}`);
        requestAnimationFrame(() => {
            area?.focus();
            area?.setSelectionRange(start + before.length, start + before.length + selected.length);
        });
    };
    const onShortcut = (event: KeyboardEvent<HTMLTextAreaElement>) => {
        if (!event.ctrlKey && !event.metaKey) return;
        const key = event.key.toLowerCase();
        if (!["s", "b", "i"].includes(key)) return;
        event.preventDefault();
        if (key === "s") { if (!locked && !working) void saveDraft(draft); }
        else insert(key === "b" ? "**" : "*", key === "b" ? "**" : "*");
    };

    /** Reads a .md file, fills the form, then saves and generates the PDF. */
    const importMarkdown = async (file?: File) => {
        if (!file || working) return;
        if (!/\.(md|markdown)$/i.test(file.name)) { setError("Choose a .md or .markdown file."); return; }
        if (editing && locked) { setError("Unpublish or restore this document before replacing its content."); return; }
        const markdown = (await file.text()).replace(/^\uFEFF/, "").replace(/\r\n/g, "\n");
        if (!markdown.trim()) { setError("That file is empty."); return; }
        const next = fromMarkdown(editing ? draft : blankDraft(categories[0]?.id), markdown, file.name);
        if (editing) { changeMarkdown(markdown); setDraft(next); }
        else openEditor(next, "");
        await generate(next);
    };
    const pickMarkdown = (event: ChangeEvent<HTMLInputElement>) => {
        void importMarkdown(event.target.files?.[0]);
        event.target.value = "";
    };
    const dropHandlers = {
        onDragOver: (event: DragEvent) => { if (event.dataTransfer.types.includes("Files")) { event.preventDefault(); setDragging(true); } },
        onDragLeave: (event: DragEvent) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDragging(false); },
        onDrop: (event: DragEvent) => { event.preventDefault(); setDragging(false); void importMarkdown(event.dataTransfer.files[0]); },
    };

    const removeImage = (driveFileId: string) => {
        const pattern = new RegExp(`!?\\[[^\\]]*\\]\\(drive:${driveFileId.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\)`, "g");
        setDraft((old) => ({ ...old, images: old.images.filter((image) => image.driveFileId !== driveFileId), markdown: old.markdown.replace(pattern, "") }));
    };
    const uploadImage = async (event: ChangeEvent<HTMLInputElement>, usage: "cover" | "content") => {
        const input = event.target;
        const file = input.files?.[0];
        if (!file) return;
        setBusy(usage === "cover" ? "cover" : "image");
        setError("");
        try {
            const body = new FormData();
            body.set("file", file);
            body.set("usage", usage);
            const response = await fetch(`${API}/images`, { method: "POST", body });
            const result = (await response.json()) as { driveFileId?: string; alt?: string; error?: string };
            const { driveFileId, alt = "" } = result;
            if (!response.ok || !driveFileId) throw new Error(result.error || "Image upload failed.");
            if (usage === "cover") {
                setDraft((old) => ({ ...old, coverDriveId: driveFileId, thumbnailDriveId: old.thumbnailDriveId || driveFileId }));
            } else {
                setDraft((old) => ({
                    ...old,
                    images: [...old.images, { driveFileId, alt, caption: "", width: "full", align: "center" }],
                    markdown: `${old.markdown}\n\n![${alt}](drive:${driveFileId})\n`,
                }));
            }
        } catch (reason) {
            setError(errorText(reason, "Image upload failed."));
        } finally {
            setBusy("");
            input.value = "";
        }
    };

    const previewHtml = useMemo(() => parseResourceMarkdown(draft.markdown).map((block: MarkdownBlock) => {
        const text = inline(block.text || "");
        switch (block.type) {
            case "heading": return `<h${block.level}>${text}</h${block.level}>`;
            case "quote": return `<blockquote>${text}</blockquote>`;
            case "rule": return "<hr>";
            case "code": return `<pre><code>${escapeHtml(block.text || "")}</code></pre>`;
            case "image": return `<img src="/api/free-resources/assets/${encodeURIComponent(block.src || "")}" alt="${escapeHtml(block.alt || "")}">`;
            case "table": return `<table>${(block.rows || []).map((row: string[], i: number) => `<tr>${row.map((cell: string) => `<${i ? "td" : "th"}>${inline(cell)}</${i ? "td" : "th"}>`).join("")}</tr>`).join("")}</table>`;
            case "list": return `<p>• ${text}</p>`;
            default: return `<p>${text}</p>`;
        }
    }).join(""), [draft.markdown]);

    const metrics = [
        { label: "Total documents", value: documents.length, Icon: FileText },
        { label: "Published", value: documents.filter((item) => item.status === "PUBLISHED").length, Icon: Send },
        { label: "Drafts", value: documents.filter((item) => item.status === "DRAFT").length, Icon: PenLine },
        { label: "PDF versions", value: documents.reduce((sum, item) => sum + (item.versions?.length || (item.fileDriveId ? 1 : 0)), 0), Icon: Copy },
    ];

    return (
        <section className={styles.wrap}>
            <SkyBackground />
            <div className={styles.content}>
                <header className={styles.head}>
                    <div className={styles.brand}>
                        <BrandMark className={styles.logo} />
                        <div>
                            <span className={styles.kicker}><Sparkles size={14} /> Free Resources Studio</span>
                            <h2>PDF Resource Builder</h2>
                            <p>Write, design, preview, and publish a mindful SamaChitta guide.</p>
                        </div>
                    </div>
                    <div className={styles.actions}>
                        <label className={styles.secondary}>
                            <FileUp size={16} /> Import .md
                            <input className={styles.fileInput} type="file" accept=".md,.markdown,text/markdown" onChange={pickMarkdown} />
                        </label>
                        <button type="button" className={styles.primary} onClick={openNew} disabled={editing}><FilePlus2 size={16} /> Create PDF</button>
                    </div>
                </header>

                {message && <p className={styles.notice} role="status"><Check size={16} /><span>{message}</span><button type="button" onClick={() => setMessage("")} aria-label="Dismiss"><X size={15} /></button></p>}
                {error && <p className={styles.error} role="alert"><span>{error}</span><button type="button" onClick={() => setError("")} aria-label="Dismiss"><X size={15} /></button></p>}

                {!editing && subView === "categories" && (
                  <div style={{ background: "var(--surface, var(--background))", border: "1px solid var(--border)", borderRadius: "1rem", padding: "1.5rem", marginBottom: "1.5rem" }}>
                    <h3 style={{ margin: "0 0 0.75rem" }}>Free Resource Categories ({categories.length})</h3>
                    {categories.length === 0 ? (
                      <p style={{ color: "var(--text-muted)", margin: 0 }}>No categories found.</p>
                    ) : (
                      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: "0.75rem" }}>
                        {categories.map((cat) => (
                          <div key={cat.id} style={{ padding: "0.85rem 1rem", borderRadius: "0.75rem", border: "1px solid var(--border)", background: "var(--light-bg)" }}>
                            <strong>{cat.name}</strong>
                            <div style={{ fontSize: "0.8rem", color: "var(--text-muted)", marginTop: "0.2rem" }}>/{cat.slug}</div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {!editing ? (
                    <>
                        <div className={styles.metrics}>
                            {metrics.map(({ label, value, Icon }) => (
                                <article key={label}><Icon size={20} /><strong>{value}</strong><span>{label}</span></article>
                            ))}
                        </div>

                        <label className={`${styles.dropZone} ${dragging ? styles.dragging : ""}`} {...dropHandlers}>
                            <FileUp size={28} />
                            <strong>Drop a Markdown file to create a PDF</strong>
                            <span>or tap to choose a .md file. It is saved as a draft and converted automatically.</span>
                            <input className={styles.fileInput} type="file" accept=".md,.markdown,text/markdown" onChange={pickMarkdown} />
                        </label>

                        <div className={styles.controls}>
                            <div className={styles.search}>
                                <Search size={16} />
                                <input aria-label="Search PDF documents" placeholder="Search PDF documents" value={query} onChange={(event) => setQuery(event.target.value)} />
                            </div>
                            <select aria-label="Filter document status" value={filter} onChange={(event) => setFilter(event.target.value)}>
                                <option value="">All statuses</option>
                                {STATUSES.map((status) => <option key={status}>{status}</option>)}
                            </select>
                        </div>

                        <div className={styles.docList}>
                            {documents.map((doc) => {
                                const published = doc.status === "PUBLISHED";
                                return (
                                    <article className={styles.docCard} key={doc.id}>
                                        <div className={styles.docTop}>
                                            <span className={styles.docIcon}><FileText size={20} /></span>
                                            <span className={styles.badge} data-status={doc.status}>{doc.status}</span>
                                        </div>
                                        <strong>{doc.title}</strong>
                                        <span className={styles.meta}>{doc.category.name} · {doc.pageCount || 0} pages · updated {new Date(doc.updatedAt).toLocaleDateString()}</span>
                                        <div className={styles.docActions}>
                                            <button type="button" onClick={() => void openExisting(doc.id)} disabled={published}><Pencil size={15} /> Edit</button>
                                            <button type="button" onClick={() => void duplicate(doc.id)}><Copy size={15} /> Duplicate</button>
                                            {published && <button type="button" onClick={() => void setStatus(doc.id, "UNPUBLISHED", "Document unpublished.")}><Undo2 size={15} /> Unpublish</button>}
                                            {!published && doc.fileDriveId && <button type="button" onClick={() => void setStatus(doc.id, "PUBLISHED", "Published to Free Resources.")}><Send size={15} /> Publish</button>}
                                            {!published && doc.status !== "ARCHIVED" && <button type="button" onClick={() => void setStatus(doc.id, "ARCHIVED", "Document archived.")}><Archive size={15} /> Archive</button>}
                                            {doc.status === "ARCHIVED" && <button type="button" onClick={() => void setStatus(doc.id, "DRAFT", "Document restored to draft.")}><RotateCcw size={15} /> Restore</button>}
                                            {doc.fileDriveId && <a href={`${API}/${doc.id}/pdf`} target="_blank" rel="noreferrer" aria-label={`Preview ${doc.title}`}><Eye size={15} /></a>}
                                            {doc.fileDriveId && <a href={`${API}/${doc.id}/pdf?download=1`} download={`${doc.slug}.pdf`} aria-label={`Download ${doc.title}`}><ArrowDownToLine size={15} /></a>}
                                            {doc.versions?.map((version) => <a key={version.id} href={`${API}/${doc.id}/versions?version=${version.id}`} aria-label={`Download version ${version.version} of ${doc.title}`}>v{version.version}</a>)}
                                            <button type="button" className={styles.danger} onClick={() => void remove(doc)} aria-label={`Delete ${doc.title}`}><Trash2 size={15} /></button>
                                        </div>
                                    </article>
                                );
                            })}
                        </div>
                        {!documents.length && (
                            <div className={styles.empty}>
                                <Flower2 size={30} />
                                <p>Your saved PDF guides will appear here.</p>
                                <button type="button" className={styles.primary} onClick={openNew}>Create first PDF</button>
                            </div>
                        )}
                    </>
                ) : (
                    <>
                        <div className={styles.topActions}>
                            <button type="button" className={styles.secondary} onClick={closeEditor}><ArrowLeft size={16} /> Documents</button>
                            <span className={styles.saveState}>{busy === "save" ? "Saving…" : lastSaved ? `Saved ${lastSaved}` : "Autosave starts after first save"}</span>
                            {draft.status === "ARCHIVED" && draft.id && <button type="button" className={styles.secondary} onClick={() => void setStatus(draft.id!, "DRAFT", "Document restored to draft.")}><RotateCcw size={16} /> Restore draft</button>}
                            <button type="button" className={styles.secondary} onClick={() => void saveDraft(draft)} disabled={working || locked}><Save size={16} /> Save draft</button>
                            {pdfUrl && <a className={styles.secondary} href={pdfUrl} target="_blank" rel="noreferrer"><Eye size={16} /> Preview PDF</a>}
                            {pdfUrl && <a className={styles.secondary} href={`${pdfUrl}?download=1`} download={`${draft.slug}.pdf`}><ArrowDownToLine size={16} /> Download</a>}
                            <button type="button" className={styles.primary} onClick={() => void generate(draft)} disabled={working || locked || !draft.markdown.trim()}>
                                {busy === "generate" ? <LoaderCircle className={styles.spin} size={16} /> : <Sparkles size={16} />}
                                {busy === "generate" ? "Generating…" : "Generate PDF"}
                            </button>
                        </div>

                        <div className={styles.templates} role="group" aria-label="Branded template">
                            {PDF_TEMPLATE_OPTIONS.map(({ id, label, note, Icon }) => (
                                <button type="button" key={id} data-template={id} className={styles.templateCard} aria-pressed={draft.template === id} onClick={() => update("template", id)}>
                                    <Icon size={20} /><strong>{label}</strong><span>{note}</span>
                                </button>
                            ))}
                        </div>

                        <div className={styles.paneTabs} role="group" aria-label="Editor view">
                            <button type="button" aria-pressed={pane === "write"} onClick={() => setPane("write")}><PenLine size={15} /> Write</button>
                            <button type="button" aria-pressed={pane === "preview"} onClick={() => setPane("preview")}><Eye size={15} /> Preview</button>
                        </div>

                        <div className={`${styles.editorShell} ${fullscreen ? styles.fullscreen : ""}`} data-pane={pane} onKeyDown={(event) => { if (event.key === "Escape") setFullscreen(false); }}>
                            <div className={styles.editorColumn}>
                                <div className={styles.metaGrid}>
                                    <label>Resource title<input value={draft.title} onChange={(event) => { const title = event.target.value; setDraft((old) => ({ ...old, title, slug: !old.slug || old.slug === slugify(old.title) ? slugify(title) : old.slug })); }} /></label>
                                    <label>URL slug<input value={draft.slug} onChange={(event) => update("slug", slugify(event.target.value))} /></label>
                                    <label>Subtitle<input value={draft.subtitle} onChange={(event) => update("subtitle", event.target.value)} /></label>
                                    <label>Author<input value={draft.author} onChange={(event) => update("author", event.target.value)} /></label>
                                    <label>Category
                                        <select value={draft.categoryId} onChange={(event) => update("categoryId", event.target.value)}>
                                            <option value="">Choose category</option>
                                            {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
                                        </select>
                                    </label>
                                    <label>Tags, comma separated<input value={draft.tags} onChange={(event) => update("tags", event.target.value)} /></label>
                                    <label className={styles.wide}>Short description<textarea rows={2} value={draft.shortDescription} onChange={(event) => update("shortDescription", event.target.value)} /></label>
                                </div>

                                <label className={styles.upload}>
                                    <Upload size={15} /> {busy === "cover" ? "Uploading cover…" : draft.coverDriveId ? "Replace cover image" : "Add cover image"}
                                    <input className={styles.fileInput} type="file" accept={IMAGE_TYPES} disabled={!!busy} onChange={(event) => void uploadImage(event, "cover")} />
                                </label>

                                <div className={`${styles.editorBox} ${dragging ? styles.dragging : ""}`} {...dropHandlers}>
                                    <div className={styles.toolbar} role="toolbar" aria-label="Markdown formatting">
                                        <button type="button" onClick={undo} disabled={!history.length} title="Undo" aria-label="Undo"><Undo2 size={16} /></button>
                                        <button type="button" onClick={redo} disabled={!future.length} title="Redo" aria-label="Redo"><Redo2 size={16} /></button>
                                        {TOOLS.map(({ title, Icon, before, after, sample }) => (
                                            <button type="button" key={title} title={title} aria-label={title} onClick={() => insert(before, after, sample)}><Icon size={16} /></button>
                                        ))}
                                        <label title="Insert image"><ImagePlus size={16} /><input className={styles.fileInput} aria-label="Insert image" type="file" accept={IMAGE_TYPES} disabled={!!busy} onChange={(event) => void uploadImage(event, "content")} /></label>
                                        <label title="Import .md and convert to PDF"><FileUp size={16} /><input className={styles.fileInput} aria-label="Import Markdown file" type="file" accept=".md,.markdown,text/markdown" onChange={pickMarkdown} /></label>
                                        <button type="button" onClick={() => setFullscreen((value) => !value)} title="Toggle full screen" aria-label="Toggle full screen">{fullscreen ? <Minimize2 size={16} /> : <Maximize2 size={16} />}</button>
                                    </div>
                                    <textarea ref={editorRef} className={styles.markdown} aria-label="Markdown document editor" placeholder="Write Markdown here, or drop a .md file to convert it to PDF." value={draft.markdown} onChange={(event) => changeMarkdown(event.target.value)} onKeyDown={onShortcut} spellCheck={false} />
                                    <div className={styles.counter}>{words} words · about {Math.ceil(words / 200)} min read</div>
                                </div>

                                {(draft.images.length > 0 || busy === "image") && (
                                    <div className={styles.imageList}>
                                        <strong>Content images</strong>
                                        {draft.images.map((image, index) => (
                                            <div key={image.driveFileId}>
                                                <input aria-label="Image caption" placeholder="Caption" value={image.caption} onChange={(event) => updateImage(index, { caption: event.target.value })} />
                                                <input aria-label="Image alternative text" placeholder="Alt text" value={image.alt} onChange={(event) => updateImage(index, { alt: event.target.value })} />
                                                <select aria-label="Image width" value={image.width} onChange={(event) => updateImage(index, { width: event.target.value as ImageRef["width"] })}>
                                                    <option value="full">Full width</option><option value="half">Half width</option>
                                                </select>
                                                <select aria-label="Image alignment" value={image.align} onChange={(event) => updateImage(index, { align: event.target.value as ImageRef["align"] })}>
                                                    <option value="center">Center</option><option value="left">Left</option><option value="right">Right</option>
                                                </select>
                                                <button type="button" onClick={() => removeImage(image.driveFileId)} aria-label="Remove image"><X size={15} /></button>
                                            </div>
                                        ))}
                                        {busy === "image" && <span>Uploading image…</span>}
                                    </div>
                                )}
                            </div>

                            <aside className={styles.previewColumn}>
                                <div className={styles.previewBar}>
                                    <span><Eye size={15} /> Live preview · {template.label}</span>
                                    <span>{draft.settings.pageSize.toUpperCase()} · {draft.settings.orientation}</span>
                                </div>
                                <div className={styles.paper} data-template={draft.template} data-orientation={draft.settings.orientation} data-font={draft.settings.fontFamily || "helvetica"}>
                                    <PageArt showLogo={draft.settings.watermark} />
                                    <div className={styles.paperBrand}><img src="/logo/logo.png" alt="SamaChitta logo" className={styles.paperLogo} /> <strong>SAMACHITTA</strong> <span>MINDFUL LIVING</span></div>
                                    {draft.settings.coverPage && (
                                        <div className={styles.cover}>
                                            {(() => { const TemplateIcon = template.Icon; return <TemplateIcon size={28} />; })()}
                                            <span>RESOURCE GUIDE</span>
                                            <h1>{draft.title || "Your resource title"}</h1>
                                            {draft.subtitle && <p>{draft.subtitle}</p>}
                                            {draft.coverDriveId && <em>Cover image stored in Drive</em>}
                                            <small>{draft.author || "SamaChitta"} · www.samachitta.com</small>
                                        </div>
                                    )}
                                    <article className={styles.rendered} dangerouslySetInnerHTML={{ __html: previewHtml }} />
                                    <div className={styles.paperFooter}>www.samachitta.com · © SamaChitta</div>
                                </div>
                            </aside>
                        </div>

                        <details className={styles.settings}>
                            <summary>Page and document settings</summary>
                            <div className={styles.settingGrid}>
                                <label>Page size
                                    <select value={draft.settings.pageSize} onChange={(event) => setSetting("pageSize", event.target.value as PdfSettings["pageSize"])}>
                                        <option value="a4">A4</option><option value="a5">A5</option><option value="letter">Letter</option>
                                    </select>
                                </label>
                                <label>Orientation
                                    <select value={draft.settings.orientation} onChange={(event) => setSetting("orientation", event.target.value as PdfSettings["orientation"])}>
                                        <option value="portrait">Portrait</option><option value="landscape">Landscape</option>
                                    </select>
                                </label>
                                <label>Font family
                                    <select value={draft.settings.fontFamily || "helvetica"} onChange={(event) => setSetting("fontFamily", event.target.value as NonNullable<PdfSettings["fontFamily"]>)}>
                                        <option value="helvetica">Helvetica</option><option value="times">Times</option><option value="courier">Courier</option>
                                    </select>
                                </label>
                                {NUMBER_SETTINGS.map(({ key, label, ...range }) => (
                                    <label key={key}>{label}<input type="number" {...range} value={draft.settings[key]} onChange={(event) => setSetting(key, Number(event.target.value))} /></label>
                                ))}
                                {TOGGLE_SETTINGS.map((key) => (
                                    <label className={styles.toggle} key={key}><input type="checkbox" checked={draft.settings[key]} onChange={(event) => setSetting(key, event.target.checked)} />{key.replace(/([A-Z])/g, " $1")}</label>
                                ))}
                                <label className={styles.toggle}><input type="checkbox" checked={draft.isDownloadable} onChange={(event) => update("isDownloadable", event.target.checked)} />Allow downloads</label>
                                <label className={styles.toggle}><input type="checkbox" checked={draft.isFeatured} onChange={(event) => update("isFeatured", event.target.checked)} />Featured resource</label>
                            </div>
                        </details>
                    </>
                )}
            </div>
            <LakeScene />
        </section>
    );
}