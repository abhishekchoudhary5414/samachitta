"use client";

import { useCallback, useEffect, useMemo, useState, type ChangeEvent, type FormEvent } from "react";
import Link from "next/link";
import { ArrowDownToLine, BarChart3, BookOpen, Check, ChevronLeft, ChevronRight, Eye, FileText, Heart, Pencil, PlayCircle, Plus, RefreshCw, Search, Trash2, Upload, X } from "lucide-react";
import styles from "./AdminFreeResources.module.css";

type Category = { id: string; name: string; slug: string; description: string | null; isActive: boolean; displayOrder: number; thumbnailDriveId?: string | null; thumbnailUrl?: string | null; _count?: { resources: number } };
type Resource = { id: string; title: string; slug: string; shortDescription: string; detailedDescription: string; resourceType: string; author: string | null; benefits: string[]; usageInstructions: string | null; tags: string[]; categoryId: string; category: { id: string; name: string }; thumbnailDriveId: string | null; thumbnailUrl: string | null; fileDriveId: string | null; videoUrl: string | null; videoSource: string | null; originalFileName: string | null; mimeType: string | null; fileSize: string | null; pageCount: number | null; durationSeconds: number | null; isDownloadable: boolean; isFeatured: boolean; status: string; displayOrder: number; metaTitle: string | null; metaDescription: string | null; primaryKeyword: string | null; secondaryKeywords: string[]; imageAltText: string | null; ogTitle: string | null; ogDescription: string | null; canonicalUrl: string | null; isIndexable: boolean; viewCount: number; downloadCount: number; likeCount: number; createdAt: string; updatedAt: string };
type Analytics = { summary: { total: number; published: number; drafts: number; pdfs: number; videos: number; views: number; downloads: number; likes: number }; engagement: Array<{ date: string; views: number; downloads: number; likes: number }>; popular: Array<{ id: string; title: string; viewCount: number }>; downloaded: Array<{ id: string; title: string; downloadCount: number }>; liked: Array<{ id: string; title: string; likeCount: number }>; categories: Array<{ id: string; name: string; views: number; downloads: number; likes: number; resourceCount: number }> };

type ResourceForm = { title: string; slug: string; shortDescription: string; detailedDescription: string; categoryId: string; resourceType: string; author: string; benefits: string; usageInstructions: string; tags: string; fileDriveId: string; thumbnailDriveId: string; thumbnailUrl: string; videoUrl: string; videoSource: string; originalFileName: string; mimeType: string; fileSize: string; pageCount: string; durationSeconds: string; isDownloadable: boolean; isFeatured: boolean; status: string; displayOrder: string; metaTitle: string; metaDescription: string; primaryKeyword: string; secondaryKeywords: string; imageAltText: string; ogTitle: string; ogDescription: string; canonicalUrl: string; isIndexable: boolean };
const blankForm: ResourceForm = { title: "", slug: "", shortDescription: "", detailedDescription: "", categoryId: "", resourceType: "PDF", author: "", benefits: "", usageInstructions: "", tags: "", fileDriveId: "", thumbnailDriveId: "", thumbnailUrl: "", videoUrl: "", videoSource: "DRIVE", originalFileName: "", mimeType: "", fileSize: "", pageCount: "", durationSeconds: "", isDownloadable: true, isFeatured: false, status: "DRAFT", displayOrder: "0", metaTitle: "", metaDescription: "", primaryKeyword: "", secondaryKeywords: "", imageAltText: "", ogTitle: "", ogDescription: "", canonicalUrl: "", isIndexable: true };
const kinds = ["PDF", "VIDEO", "WORKBOOK", "WORKSHEET", "EBOOK"];
const slugify = (text: string) => text.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const lines = (text: string) => text.split("\n").map((item) => item.trim()).filter(Boolean);
const commaValues = (text: string) => text.split(",").map((item) => item.trim()).filter(Boolean);

async function optimizeThumbnail(file: File): Promise<File> {
  const source = URL.createObjectURL(file);
  try {
    const image = new Image(); image.src = source; await image.decode();
    const scale = Math.min(1, 1800 / image.width, 1200 / image.height);
    const canvas = document.createElement("canvas"); canvas.width = Math.round(image.width * scale); canvas.height = Math.round(image.height * scale);
    const context = canvas.getContext("2d"); if (!context) throw new Error("Image optimization is unavailable.");
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob((result) => result ? resolve(result) : reject(new Error("Could not convert image to WebP.")), "image/webp", 0.84));
    return new File([blob], `${file.name.replace(/\.[^.]+$/, "")}.webp`, { type: "image/webp" });
  } finally { URL.revokeObjectURL(source); }
}

async function uploadFile(file: File, kind: string, type: string, onProgress: (progress: number) => void): Promise<Record<string, string | number | boolean>> {
  if (kind === "file" && type !== "VIDEO") {
    onProgress(5);
    const form = new FormData();
    form.set("file", file);
    form.set("kind", "file");
    form.set("resourceType", type);
    const direct = await fetch("/api/admin/free-resources/upload-direct", { method: "POST", body: form });
    const result = await direct.json() as Record<string, string | number | boolean> & { error?: string };
    if (!direct.ok) throw new Error(String(result.error || "Could not upload the PDF."));
    onProgress(100);
    return result;
  }
  const inferredMimeType = file.name.toLowerCase().endsWith(".pdf")
    ? "application/pdf"
    : (file.type || (kind === "thumbnail" ? "image/webp" : "application/octet-stream"));
  const start = await fetch("/api/admin/free-resources/upload", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ fileName: file.name, mimeType: inferredMimeType, totalBytes: file.size, kind, resourceType: type }) });
  const session = await start.json() as { uploadId?: string; chunkBytes?: number; error?: string };
  if (!start.ok || !session.uploadId) throw new Error(session.error || "Could not begin the Drive upload.");
  const chunkSize = session.chunkBytes || 8 * 1024 * 1024;
  try {
    for (let offset = 0; offset < file.size;) {
      const endExclusive = Math.min(file.size, offset + chunkSize);
      const data = await new Promise<Record<string, string | number | boolean>>((resolve, reject) => {
        const xhr = new XMLHttpRequest(); xhr.open("PATCH", `/api/admin/free-resources/upload/${session.uploadId}`);
        xhr.setRequestHeader("Content-Type", "application/octet-stream");
        xhr.setRequestHeader("Content-Range", `bytes ${offset}-${endExclusive - 1}/${file.size}`);
        xhr.upload.onprogress = (event) => { if (event.lengthComputable) onProgress(Math.round((offset + event.loaded) / file.size * 100)); };
        xhr.onerror = () => reject(new Error("Upload network error."));
        xhr.onload = () => { const result = JSON.parse(xhr.responseText || "{}"); if (xhr.status < 200 || xhr.status >= 300) reject(new Error(result.error || "Upload failed.")); else resolve(result as Record<string, string | number | boolean>); };
        xhr.send(file.slice(offset, endExclusive));
      });
      if (data.complete === true || data.complete === "true") { onProgress(100); return data; }
      offset = Number(data.uploadedBytes) || endExclusive;
    }
    throw new Error("Drive upload ended without a completed file response.");
  } catch (error) {
    await fetch(`/api/admin/free-resources/upload/${session.uploadId}`, { method: "DELETE" }).catch(() => undefined);
    throw error;
  }
}

const initial = (item: Resource): ResourceForm => ({
  title: item.title, slug: item.slug, shortDescription: item.shortDescription, detailedDescription: item.detailedDescription, categoryId: item.categoryId, resourceType: item.resourceType, author: item.author || "", benefits: item.benefits.join("\n"), usageInstructions: item.usageInstructions || "", tags: item.tags.join(", "), fileDriveId: item.fileDriveId || "", thumbnailDriveId: item.thumbnailDriveId || "", thumbnailUrl: item.thumbnailUrl || "", videoUrl: item.videoUrl || "", videoSource: item.videoSource || "DRIVE", originalFileName: item.originalFileName || "", mimeType: item.mimeType || "", fileSize: item.fileSize || "", pageCount: item.pageCount?.toString() || "", durationSeconds: item.durationSeconds?.toString() || "", isDownloadable: item.isDownloadable, isFeatured: item.isFeatured, status: item.status, displayOrder: item.displayOrder.toString(), metaTitle: item.metaTitle || "", metaDescription: item.metaDescription || "", primaryKeyword: item.primaryKeyword || "", secondaryKeywords: item.secondaryKeywords.join(", "), imageAltText: item.imageAltText || "", ogTitle: item.ogTitle || "", ogDescription: item.ogDescription || "", canonicalUrl: item.canonicalUrl || "", isIndexable: item.isIndexable,
});

export default function AdminFreeResources() {
  const [section, setSection] = useState<"overview" | "resources" | "categories">("overview");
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
  const [form, setForm] = useState(blankForm);
  const [categoryForm, setCategoryForm] = useState({ name: "", slug: "", description: "", displayOrder: "0" });
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState("");
  const [uploadProgress, setUploadProgress] = useState(0);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const loadCategories = useCallback(async () => {
    const response = await fetch("/api/admin/free-resources/categories", { cache: "no-store" });
    if (response.ok) setCategories((await response.json() as { categories: Category[] }).categories);
  }, []);
  const loadResources = useCallback(async () => {
    const params = new URLSearchParams({ page: String(page), limit: "15", ...(search ? { q: search } : {}), ...(statusFilter ? { status: statusFilter } : {}), ...(typeFilter ? { type: typeFilter } : {}) });
    const response = await fetch(`/api/admin/free-resources?${params}`, { cache: "no-store" });
    if (!response.ok) throw new Error("Could not load resources.");
    const data = await response.json() as { resources: Resource[]; categories: Category[]; total: number; pages: number };
    setResources(data.resources); setCategories(data.categories); setTotal(data.total); setPages(Math.max(1, data.pages));
  }, [page, search, statusFilter, typeFilter]);
  const loadAnalytics = useCallback(async () => {
    const response = await fetch(`/api/admin/free-resources/analytics?range=${analyticsRange}`, { cache: "no-store" });
    if (response.ok) setAnalytics(await response.json() as Analytics);
  }, [analyticsRange]);

  useEffect(() => { const timer = window.setTimeout(() => { void Promise.all([loadResources(), loadCategories(), loadAnalytics()]).catch((reason: unknown) => setError(reason instanceof Error ? reason.message : "Could not load resources.")); }, 0); return () => window.clearTimeout(timer); }, [loadResources, loadCategories, loadAnalytics]);

  const update = <K extends keyof ResourceForm>(key: K, value: ResourceForm[K]) => setForm((current) => ({ ...current, [key]: value }));
  const startCreate = () => { setEditing(null); setCreating(true); setForm({ ...blankForm, categoryId: categories[0]?.id || "" }); setSection("resources"); setError(""); setNotice(""); };
  const startEdit = async (item: Resource) => { setEditing(item); setCreating(false); setForm(initial(item)); setSection("resources"); setError(""); setNotice(""); };

  const upload = async (event: ChangeEvent<HTMLInputElement>, kind: "file" | "thumbnail") => {
    const source = event.target.files?.[0]; if (!source) return;
    setUploading(kind); setUploadProgress(0); setError("");
    try {
      const file = kind === "thumbnail" ? await optimizeThumbnail(source) : source;
      const data = await uploadFile(file, kind, form.resourceType, setUploadProgress);
      if (kind === "thumbnail") setForm((current) => ({ ...current, thumbnailDriveId: String(data.driveFileId), thumbnailUrl: String(data.url), imageAltText: current.imageAltText || current.title }));
      else setForm((current) => ({ ...current, fileDriveId: String(data.driveFileId), originalFileName: String(data.fileName), mimeType: String(data.mimeType), fileSize: String(data.fileSize) }));
      setNotice(`${kind === "thumbnail" ? "Thumbnail" : "Resource file"} uploaded to Google Drive.`);
    } catch (reason) { setError(reason instanceof Error ? reason.message : "File upload failed."); }
    finally { setUploading(""); event.target.value = ""; }
  };

  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault(); setSaving(true); setError(""); setNotice("");
    const body = {
      ...form, isDownloadable: form.resourceType === "VIDEO" ? false : form.isDownloadable, benefits: lines(form.benefits), tags: commaValues(form.tags), secondaryKeywords: commaValues(form.secondaryKeywords),
      pageCount: form.pageCount ? Number(form.pageCount) : null, durationSeconds: form.durationSeconds ? Number(form.durationSeconds) : null,
      fileSize: form.fileSize || null, displayOrder: Number(form.displayOrder) || 0,
      author: form.author || null, usageInstructions: form.usageInstructions || null,
      thumbnailDriveId: form.thumbnailDriveId || null, thumbnailUrl: form.thumbnailUrl || null, fileDriveId: form.fileDriveId || null,
      videoUrl: form.videoUrl || null, originalFileName: form.originalFileName || null, mimeType: form.mimeType || null,
      metaTitle: form.metaTitle || null, metaDescription: form.metaDescription || null, primaryKeyword: form.primaryKeyword || null,
      imageAltText: form.imageAltText || null, ogTitle: form.ogTitle || null, ogDescription: form.ogDescription || null, canonicalUrl: form.canonicalUrl || null,
    };
    try {
      if (form.resourceType !== "VIDEO" && !form.fileDriveId) {
        setError("Upload the PDF/resource file before saving it.");
        setSaving(false);
        return;
      }
      const response = await fetch(editing ? `/api/admin/free-resources/${editing.id}` : "/api/admin/free-resources", { method: editing ? "PATCH" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const data = await response.json() as { error?: string };
      if (!response.ok) throw new Error(data.error || "Resource could not be saved.");
      setNotice(editing ? "Resource updated." : "Resource created."); setEditing(null); setCreating(false); setForm(blankForm); setSection("resources");
      await Promise.all([loadResources(), loadAnalytics()]);
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Resource could not be saved."); }
    finally { setSaving(false); }
  };

  const changeStatus = async (item: Resource, status: string) => {
    const response = await fetch(`/api/admin/free-resources/${item.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status }) });
    if (!response.ok) setError("Could not update resource status."); else { await Promise.all([loadResources(), loadAnalytics()]); setNotice(`Resource ${status.toLowerCase()}.`); }
  };
  const remove = async (item: Resource) => {
    if (!window.confirm(`Delete “${item.title}” and its stored Drive files? This cannot be undone.`)) return;
    const response = await fetch(`/api/admin/free-resources/${item.id}`, { method: "DELETE" });
    if (!response.ok) setError("Could not delete resource."); else { await Promise.all([loadResources(), loadAnalytics()]); setNotice("Resource deleted."); }
  };
  const bulkStatus = async (status: string) => {
    await Promise.all(selected.map((id) => fetch(`/api/admin/free-resources/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status }) })));
    setSelected([]); await Promise.all([loadResources(), loadAnalytics()]);
  };
  const createCategory = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault(); setError("");
    const response = await fetch("/api/admin/free-resources/categories", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...categoryForm, displayOrder: Number(categoryForm.displayOrder) || 0 }) });
    const data = await response.json() as { error?: string };
    if (!response.ok) setError(data.error || "Category could not be created."); else { setCategoryForm({ name: "", slug: "", description: "", displayOrder: "0" }); await loadCategories(); setNotice("Category created."); }
  };
  const deactivateCategory = async (category: Category) => {
    const response = await fetch(`/api/admin/free-resources/categories/${category.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ isActive: !category.isActive }) });
    if (response.ok) await loadCategories(); else setError("Could not update category.");
  };
  const deleteCategory = async (category: Category) => {
    if (!window.confirm(`Delete category “${category.name}”?`)) return;
    const response = await fetch(`/api/admin/free-resources/categories/${category.id}`, { method: "DELETE" }); const data = await response.json() as { error?: string };
    if (!response.ok) setError(data.error || "Could not delete category."); else await loadCategories();
  };
  const maxEvents = useMemo(() => Math.max(1, ...(analytics?.engagement || []).map((event) => event.views + event.downloads + event.likes)), [analytics]);

  return <section className={styles.panel}>
    <header className={styles.header}><div><span className={styles.eyebrow}>Free library</span><h1>Free Resources</h1><p>Create, organize and review public learning resources.</p></div><div className={styles.headerActions}><button type="button" className={styles.secondary} onClick={() => { void Promise.all([loadResources(), loadAnalytics()]); }}><RefreshCw size={16} /> Refresh</button><button type="button" className={styles.primary} onClick={startCreate}><Plus size={18} /> Add resource</button></div></header>
    {notice && <p className={styles.success} role="status">{notice}<button type="button" onClick={() => setNotice("")} aria-label="Dismiss"><X size={15} /></button></p>}{error && <p className={styles.error} role="alert">{error}<button type="button" onClick={() => setError("")} aria-label="Dismiss"><X size={15} /></button></p>}
    <nav className={styles.tabs} aria-label="Free resource management">{([["overview", "Overview"], ["resources", "All resources"], ["categories", "Categories"]] as const).map(([id, label]) => <button type="button" key={id} onClick={() => { setSection(id); setEditing(null); setCreating(false); }} aria-current={section === id ? "page" : undefined}>{label}</button>)}</nav>

    {section === "overview" && <div className={styles.content}>
      <div className={styles.overviewTop}><div><h2>Engagement overview</h2><p>Engagement data from published free resource records.</p></div><label>Date range<select value={analyticsRange} onChange={(event) => setAnalyticsRange(event.target.value)}><option value="today">Today</option><option value="7d">Last 7 days</option><option value="30d">Last 30 days</option><option value="90d">Last 90 days</option><option value="all">All time</option></select></label></div>
      <div className={styles.stats}>{[["Total resources", analytics?.summary.total ?? "—", FileText], ["Published", analytics?.summary.published ?? "—", Check], ["Draft", analytics?.summary.drafts ?? "—", Pencil], ["PDFs", analytics?.summary.pdfs ?? "—", BookOpen], ["Videos", analytics?.summary.videos ?? "—", PlayCircle], ["Views", analytics?.summary.views ?? "—", Eye], ["Downloads", analytics?.summary.downloads ?? "—", ArrowDownToLine], ["Likes", analytics?.summary.likes ?? "—", Heart]].map(([label, count, Icon]) => { const Symbol = Icon as typeof FileText; return <article key={String(label)}><Symbol size={19} /><span>{label as string}</span><strong>{count as string | number}</strong></article>; })}</div>
      <div className={styles.chartCard}><div className={styles.cardTitle}><BarChart3 size={18} /><h3>Resource engagement over time</h3></div>{analytics?.engagement.length ? <div className={styles.engagementList}>{analytics.engagement.slice(-14).map((item) => <div key={item.date} className={styles.engagementRow}><time>{item.date}</time><label>Views <progress max={maxEvents} value={item.views} /></label><label>Downloads <progress max={maxEvents} value={item.downloads} /></label><label>Likes <progress max={maxEvents} value={item.likes} /></label></div>)}</div> : <p className={styles.muted}>No engagement events for the selected period.</p>}</div>
      <div className={styles.analyticsGrid}>{[["Most viewed", analytics?.popular || [], "viewCount"], ["Most downloaded", analytics?.downloaded || [], "downloadCount"], ["Most liked", analytics?.liked || [], "likeCount"]].map(([heading, rows, key]) => <article className={styles.chartCard} key={heading as string}><h3>{heading as string}</h3><ol>{(rows as Array<Record<string, string | number>>).map((row) => <li key={String(row.id)}><Link href={`/free-resources/${row.slug}`} target="_blank">{row.title}</Link><strong>{row[key as string]}</strong></li>)}</ol></article>)}</div>
      <div className={styles.chartCard}><h3>Category engagement</h3><div className={styles.categoryStats}>{analytics?.categories.map((category) => <article key={category.id}><strong>{category.name}</strong><span>{category.resourceCount} resources</span><span>{category.views} views · {category.downloads} downloads · {category.likes} likes</span></article>)}</div></div>
    </div>}

    {section === "resources" && <div className={styles.content}>
      {(editing || creating) ? <form className={styles.form} onSubmit={save}><div className={styles.formHeading}><div><h2>{editing ? "Edit resource" : "Create a resource"}</h2><p>Resource files are uploaded to private Google Drive folders. Only published resources are served publicly.</p></div><button type="button" className={styles.secondary} onClick={() => { setEditing(null); setCreating(false); setForm(blankForm); }}>Cancel</button></div>
        <fieldset><legend>Basic information</legend><div className={styles.formGrid}><label>Title *<input required maxLength={180} value={form.title} onChange={(event) => { const title = event.target.value; setForm((current) => ({ ...current, title, ...(current.slug === "" || current.slug === slugify(current.title) ? { slug: slugify(title) } : {}) })); }} /></label><label>URL slug *<input required maxLength={120} value={form.slug} onChange={(event) => update("slug", slugify(event.target.value))} /></label><label>Category *<select required value={form.categoryId} onChange={(event) => update("categoryId", event.target.value)}><option value="">Choose a category</option>{categories.filter((category) => category.isActive).map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select></label><label>Resource type *<select value={form.resourceType} onChange={(event) => update("resourceType", event.target.value)}>{kinds.map((kind) => <option key={kind} value={kind}>{kind}</option>)}</select></label><label className={styles.full}>Short description *<textarea required maxLength={320} rows={2} value={form.shortDescription} onChange={(event) => update("shortDescription", event.target.value)} /></label><label className={styles.full}>Detailed description *<textarea required rows={5} value={form.detailedDescription} onChange={(event) => update("detailedDescription", event.target.value)} /></label><label>Author<input maxLength={120} value={form.author} onChange={(event) => update("author", event.target.value)} /></label><label>Tags, comma separated<input value={form.tags} onChange={(event) => update("tags", event.target.value)} /></label><label className={styles.full}>Benefits, one per line<textarea rows={3} value={form.benefits} onChange={(event) => update("benefits", event.target.value)} /></label><label className={styles.full}>Usage instructions<textarea rows={3} value={form.usageInstructions} onChange={(event) => update("usageInstructions", event.target.value)} /></label></div></fieldset>
        <fieldset><legend>Files and media</legend><div className={styles.formGrid}><label>Thumbnail upload (WebP)<input type="file" accept="image/png,image/jpeg,image/webp" onChange={(event) => void upload(event, "thumbnail")} /></label><label>{form.resourceType === "VIDEO" ? "Video file upload" : "PDF / resource file upload"}<input type="file" accept={form.resourceType === "VIDEO" ? "video/mp4,video/webm,video/quicktime" : ".pdf,application/pdf"} onChange={(event) => void upload(event, "file")} /></label>{uploading && <div className={styles.uploading}><Upload size={17} /> Uploading {uploading}: {uploadProgress}%</div>}{form.thumbnailUrl && <p className={styles.fileInfo}>Thumbnail uploaded.</p>}{form.originalFileName && <p className={styles.fileInfo}>File: {form.originalFileName} · {Math.max(1, Math.round(Number(form.fileSize) / 1048576))} MB</p>}
          {form.resourceType === "VIDEO" && <><label>Video source<select value={form.videoSource} onChange={(event) => update("videoSource", event.target.value)}><option value="DRIVE">Google Drive upload</option><option value="YOUTUBE">YouTube video</option></select></label>{form.videoSource === "YOUTUBE" && <label>YouTube URL<input type="url" value={form.videoUrl} onChange={(event) => update("videoUrl", event.target.value)} placeholder="https://www.youtube.com/watch?v=…" /></label>}<label>Duration (seconds)<input type="number" min="0" value={form.durationSeconds} onChange={(event) => update("durationSeconds", event.target.value)} /></label></>}
          {form.resourceType !== "VIDEO" && <><label>PDF page count<input type="number" min="0" value={form.pageCount} onChange={(event) => update("pageCount", event.target.value)} /></label><label className={styles.check}><input type="checkbox" checked={form.isDownloadable} onChange={(event) => update("isDownloadable", event.target.checked)} /> Allow free downloads (enabled by default)</label></>}
        </div></fieldset>
        <fieldset><legend>Visibility and search</legend><div className={styles.formGrid}><label>Status<select value={form.status} onChange={(event) => update("status", event.target.value)}><option value="DRAFT">Draft</option><option value="PUBLISHED">Published</option></select></label><label>Display order<input type="number" min="0" value={form.displayOrder} onChange={(event) => update("displayOrder", event.target.value)} /></label><label className={styles.check}><input type="checkbox" checked={form.isFeatured} onChange={(event) => update("isFeatured", event.target.checked)} /> Featured resource</label><label className={styles.check}><input type="checkbox" checked={form.isIndexable} onChange={(event) => update("isIndexable", event.target.checked)} /> Allow indexing</label><label>Meta title<input maxLength={180} value={form.metaTitle} onChange={(event) => update("metaTitle", event.target.value)} /></label><label>Primary keyword<input value={form.primaryKeyword} onChange={(event) => update("primaryKeyword", event.target.value)} /></label><label className={styles.full}>Meta description<textarea maxLength={320} rows={2} value={form.metaDescription} onChange={(event) => update("metaDescription", event.target.value)} /></label><label>Secondary keywords<input value={form.secondaryKeywords} onChange={(event) => update("secondaryKeywords", event.target.value)} placeholder="Separate with commas" /></label><label>Image alt text<input value={form.imageAltText} onChange={(event) => update("imageAltText", event.target.value)} /></label><label>Open Graph title<input value={form.ogTitle} onChange={(event) => update("ogTitle", event.target.value)} /></label><label>Canonical URL<input type="url" value={form.canonicalUrl} onChange={(event) => update("canonicalUrl", event.target.value)} placeholder="Optional absolute URL" /></label><label className={styles.full}>Open Graph description<textarea rows={2} value={form.ogDescription} onChange={(event) => update("ogDescription", event.target.value)} /></label></div></fieldset>
        <div className={styles.formActions}><button type="submit" className={styles.primary} disabled={saving || Boolean(uploading)}>{saving ? "Saving…" : form.status === "PUBLISHED" ? "Save and publish" : "Save as draft"}</button>{form.slug && <Link className={styles.secondary} href={`/free-resources/${encodeURIComponent(form.slug)}`} target="_blank">Preview</Link>}</div>
      </form> : <><div className={styles.listTools}><div className={styles.search}><Search size={17} /><input placeholder="Search resources" value={search} onChange={(event) => { setPage(1); setSearch(event.target.value); }} /></div><select aria-label="Filter by status" value={statusFilter} onChange={(event) => { setPage(1); setStatusFilter(event.target.value); }}><option value="">All statuses</option><option value="PUBLISHED">Published</option><option value="DRAFT">Draft</option></select><select aria-label="Filter by type" value={typeFilter} onChange={(event) => { setPage(1); setTypeFilter(event.target.value); }}><option value="">All types</option>{kinds.map((kind) => <option key={kind}>{kind}</option>)}</select></div>
        <div className={styles.bulk}><label><input type="checkbox" checked={resources.length > 0 && selected.length === resources.length} onChange={(event) => setSelected(event.target.checked ? resources.map((item) => item.id) : [])} /> Select page ({selected.length})</label><button type="button" disabled={!selected.length} onClick={() => void bulkStatus("PUBLISHED")}>Bulk publish</button><button type="button" disabled={!selected.length} onClick={() => void bulkStatus("DRAFT")}>Bulk unpublish</button></div>
        <div className={styles.tableWrap}><table><thead><tr><th></th><th>Resource</th><th>Category / type</th><th>Engagement</th><th>Status</th><th>Dates</th><th>Actions</th></tr></thead><tbody>{resources.map((item) => <tr key={item.id}><td><input aria-label={`Select ${item.title}`} type="checkbox" checked={selected.includes(item.id)} onChange={(event) => setSelected((current) => event.target.checked ? [...current, item.id] : current.filter((value) => value !== item.id))} /></td><td><strong>{item.title}</strong><span>{item.slug}</span></td><td>{item.category.name}<span>{item.resourceType}</span></td><td><span><Eye size={14} /> {item.viewCount}</span><span><ArrowDownToLine size={14} /> {item.downloadCount}</span><span><Heart size={14} /> {item.likeCount}</span></td><td><span className={item.status === "PUBLISHED" ? styles.published : styles.draft}>{item.status}</span></td><td>{new Date(item.createdAt).toLocaleDateString()}<span>Updated {new Date(item.updatedAt).toLocaleDateString()}</span></td><td><div className={styles.rowActions}><Link href={`/free-resources/${encodeURIComponent(item.slug)}`} target="_blank" aria-label={`View ${item.title}`}><Eye size={16} /></Link><button type="button" onClick={() => void startEdit(item)} aria-label={`Edit ${item.title}`}><Pencil size={16} /></button><button type="button" onClick={() => void changeStatus(item, item.status === "PUBLISHED" ? "DRAFT" : "PUBLISHED")} aria-label={item.status === "PUBLISHED" ? "Unpublish resource" : "Publish resource"}><Check size={16} /></button><button type="button" onClick={() => void remove(item)} aria-label={`Delete ${item.title}`}><Trash2 size={16} /></button></div></td></tr>)}</tbody></table>{!resources.length && <p className={styles.empty}>No resources match these filters.</p>}</div>
        <div className={styles.pagination}><span>{total} resources · page {page} of {pages}</span><button type="button" disabled={page <= 1} onClick={() => setPage((value) => value - 1)}><ChevronLeft size={17} /> Previous</button><button type="button" disabled={page >= pages} onClick={() => setPage((value) => value + 1)}>Next <ChevronRight size={17} /></button></div></>}
    </div>}

    {section === "categories" && <div className={styles.content}><form className={styles.categoryForm} onSubmit={createCategory}><h2>Add category</h2><div className={styles.formGrid}><label>Name *<input required value={categoryForm.name} onChange={(event) => setCategoryForm((current) => ({ ...current, name: event.target.value, ...(current.slug === "" || current.slug === slugify(current.name) ? { slug: slugify(event.target.value) } : {}) }))} /></label><label>Slug *<input required value={categoryForm.slug} onChange={(event) => setCategoryForm((current) => ({ ...current, slug: slugify(event.target.value) }))} /></label><label>Description<textarea value={categoryForm.description} onChange={(event) => setCategoryForm((current) => ({ ...current, description: event.target.value }))} /></label><label>Display order<input type="number" min="0" value={categoryForm.displayOrder} onChange={(event) => setCategoryForm((current) => ({ ...current, displayOrder: event.target.value }))} /></label></div><button className={styles.primary} type="submit"><Plus size={17} /> Create category</button></form><div className={styles.categoryList}>{categories.map((category) => <article key={category.id}><div><strong>{category.name}</strong><span>/{category.slug} · {category._count?.resources ?? ""} resource(s)</span></div><span className={category.isActive ? styles.published : styles.draft}>{category.isActive ? "Active" : "Inactive"}</span><div className={styles.rowActions}><button type="button" onClick={() => void deactivateCategory(category)}>{category.isActive ? "Deactivate" : "Activate"}</button><button type="button" onClick={() => void deleteCategory(category)} aria-label={`Delete ${category.name}`}><Trash2 size={16} /></button></div></article>)}{!categories.length && <p className={styles.empty}>Create the first category to organize resources.</p>}</div></div>}
  </section>;
}
