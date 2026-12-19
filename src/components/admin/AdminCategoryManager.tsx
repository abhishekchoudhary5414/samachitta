"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  CircleAlert,
  CircleCheck,
  Eye,
  EyeOff,
  FolderPlus,
  Globe,
  ImageIcon,
  Layers,
  Loader2,
  Pencil,
  Plus,
  Search,
  Share2,
  Sparkles,
  Star,
  Trash2,
  UploadCloud,
  X,
} from "lucide-react";
import ConfirmModal from "@/components/ConfirmModal/ConfirmModal";
import Breadcrumb from "@/components/common/Breadcrumb";
import styles from "./AdminCategoryManager.module.css";

/* ---------- Constants & helpers ---------- */

const SITE_DOMAIN = "samachitta.com";
const BRAND = "SamaChitta";
const TITLE_RANGE = [15, 60] as const;
const DESC_RANGE = [70, 155] as const;
const DESC_MAX = 155;
const PAGE_SIZE = 9;
const SKELETON_COUNT = 6;

async function compressImage(file: File): Promise<File> {
  return new Promise((resolve) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      const maxWidth = 1200;
      const scale = img.width > maxWidth ? maxWidth / img.width : 1;
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      const ctx = canvas.getContext("2d");
      if (!ctx) return resolve(file);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      canvas.toBlob(
        (blob) => {
          if (!blob) return resolve(file);
          const name = file.name.replace(/\.[^.]+$/, "") + ".webp";
          resolve(new File([blob], name, { type: "image/webp" }));
        },
        "image/webp",
        0.82
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(file);
    };
    img.src = url;
  });
}

const slugify = (value: string) =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

const inRange = (n: number, [min, max]: readonly [number, number]) => n >= min && n <= max;

interface CategoryRow {
  id: string;
  name: string;
  slug: string;
  shortDescription: string | null;
  description?: string | null;
  imageUrl?: string | null;
  imageAlt?: string | null;
  displayOrder?: number | null;
  isPublished: boolean;
  isFeatured?: boolean;
  _count?: { courses: number };
}

interface FormState {
  name: string;
  shortDescription: string;
  description: string;
  imageUrl: string;
  imageAlt: string;
  displayOrder: number;
  isPublished: boolean;
  isFeatured: boolean;
}

const INITIAL_FORM: FormState = {
  name: "",
  shortDescription: "",
  description: "",
  imageUrl: "",
  imageAlt: "",
  displayOrder: 0,
  isPublished: true,
  isFeatured: false,
};

type Mode = "list" | "form";
type Filter = "all" | "published" | "draft";
type PreviewTab = "search" | "social";

/* ---------- Small components ---------- */

function Counter({ value, max }: { value: number; max: number }) {
  return (
    <span className={`${styles.counter} ${value > max ? styles.counterOver : ""}`}>
      {value}/{max}
    </span>
  );
}

function Switch({
  id,
  label,
  hint,
  icon,
  checked,
  onChange,
}: {
  id: string;
  label: string;
  hint: string;
  icon: React.ReactNode;
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <div className={`${styles.switchRow} ${checked ? styles.switchRowOn : ""}`}>
      <span className={styles.switchIcon} aria-hidden="true">
        {icon}
      </span>
      <div className={styles.switchText}>
        <span id={id} className={styles.switchLabel}>
          {label}
        </span>
        <span className={styles.hint}>{hint}</span>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-labelledby={id}
        className={`${styles.switch} ${checked ? styles.switchOn : ""}`}
        onClick={() => onChange(!checked)}
      >
        <span className={styles.knob} />
      </button>
    </div>
  );
}

function CategorySkeleton() {
  return (
    <li className={styles.cat} aria-hidden="true">
      <div className={`${styles.catMedia} ${styles.skeleton}`} />
      <div className={styles.catBody}>
        <span className={`${styles.skLine} ${styles.skTitle} ${styles.skeleton}`} />
        <span className={`${styles.skLine} ${styles.skSlug} ${styles.skeleton}`} />
        <span className={`${styles.skLine} ${styles.skeleton}`} />
        <span className={`${styles.skLine} ${styles.skShort} ${styles.skeleton}`} />
        <div className={styles.catFooter}>
          <span className={`${styles.skLine} ${styles.skCount} ${styles.skeleton}`} />
          <span className={`${styles.skCircle} ${styles.skeleton}`} />
        </div>
      </div>
    </li>
  );
}

/* ---------- Main component ---------- */

export default function AdminCategoryManager() {
  const router = useRouter();

  const [mode, setMode] = useState<Mode>("list");
  const [categories, setCategories] = useState<CategoryRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [page, setPage] = useState(1);

  const [form, setForm] = useState<FormState>(INITIAL_FORM);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [previewTab, setPreviewTab] = useState<PreviewTab>("search");
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [uploadMsg, setUploadMsg] = useState<string | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<CategoryRow | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const update = useCallback(
    <K extends keyof FormState>(key: K, value: FormState[K]) =>
      setForm((prev) => ({ ...prev, [key]: value })),
    []
  );

  const loadCategories = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/categories");
      if (res.ok) {
        const data = await res.json();
        setCategories(data.categories || []);
      } else {
        setErr("Could not load categories. Refresh to try again.");
      }
    } catch {
      setErr("Could not load categories. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  /* ----- Derived data ----- */

  const stats = useMemo(() => {
    const published = categories.filter((c) => c.isPublished).length;
    return { total: categories.length, published, drafts: categories.length - published };
  }, [categories]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return categories.filter((c) => {
      if (filter === "published" && !c.isPublished) return false;
      if (filter === "draft" && c.isPublished) return false;
      return !q || c.name.toLowerCase().includes(q) || c.slug.toLowerCase().includes(q);
    });
  }, [categories, query, filter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));

  const visible = useMemo(
    () => filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE),
    [filtered, page]
  );

  // Back to page 1 when the search or filter changes
  useEffect(() => {
    setPage(1);
  }, [query, filter]);

  // Keep the page valid after deleting the last item on a page
  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

  const seo = useMemo(() => {
    const name = form.name.trim();
    const title = name ? `${name} | ${BRAND}` : `Category name | ${BRAND}`;
    const description = (
      form.shortDescription ||
      form.description ||
      `Explore ${name || "meditation"} courses and guided practices on ${BRAND}.`
    )
      .trim()
      .slice(0, DESC_MAX);
    const slug = slugify(name) || "category-slug";
    const alt = (form.imageAlt || name).trim();

    const checks = [
      {
        id: "title",
        ok: inRange(title.length, TITLE_RANGE),
        label: "Page title length",
        hint: `${title.length} characters. Aim for ${TITLE_RANGE[0]}–${TITLE_RANGE[1]}.`,
      },
      {
        id: "desc",
        ok: inRange(description.length, DESC_RANGE),
        label: "Meta description length",
        hint: `${description.length} characters. Aim for ${DESC_RANGE[0]}–${DESC_RANGE[1]}.`,
      },
      {
        id: "custom-desc",
        ok: Boolean(form.shortDescription.trim()),
        label: "Written description",
        hint: "Add a short description so search engines don't use a generic one.",
      },
      {
        id: "image",
        ok: Boolean(form.imageUrl),
        label: "Share image",
        hint: "Upload a cover image for social previews.",
      },
      {
        id: "alt",
        ok: Boolean(form.imageUrl) && alt.length >= 5,
        label: "Image alt text",
        hint: "Describe the image in a few words.",
      },
    ];
    const passed = checks.filter((c) => c.ok).length;
    return {
      title,
      description,
      slug,
      alt,
      checks,
      passed,
      percent: Math.round((passed / checks.length) * 100),
    };
  }, [form]);

  /* ----- Navigation ----- */

  const openCreate = () => {
    setEditingId(null);
    setForm(INITIAL_FORM);
    setUploadMsg(null);
    setPreviewTab("search");
    setErr(null);
    setMode("form");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const openEdit = (cat: CategoryRow) => {
    setEditingId(cat.id);
    setForm({
      name: cat.name,
      shortDescription: cat.shortDescription || "",
      description: cat.description || "",
      imageUrl: cat.imageUrl || "",
      imageAlt: cat.imageAlt || "",
      displayOrder: cat.displayOrder || 0,
      isPublished: cat.isPublished,
      isFeatured: Boolean(cat.isFeatured),
    });
    setUploadMsg(null);
    setPreviewTab("search");
    setErr(null);
    setMode("form");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const closeForm = () => {
    setMode("list");
    setEditingId(null);
    setForm(INITIAL_FORM);
    setUploadMsg(null);
    setErr(null);
  };

  const isForm = mode === "form";
  const pageTitle = isForm ? (editingId ? "Edit category" : "Add category") : "Course categories";

  const crumbs = [
    { label: "Admin", href: "/admin" },
    { label: "Categories", href: "/admin/dashboard" },
    ...(isForm ? [{ label: editingId ? "Edit category" : "Add category" }] : []),
  ];

  /* ----- Handlers ----- */

  const handleUploadImage = async (file: File) => {
    if (!file.type.startsWith("image/")) {
      setErr("Please choose an image file.");
      return;
    }
    setUploading(true);
    setErr(null);
    try {
      const compressed = await compressImage(file);
      const fd = new FormData();
      fd.append("file", compressed);
      fd.append("categoryId", "category");
      fd.append("altText", form.name || compressed.name);
      const res = await fetch("/api/admin/media/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        setErr(data.error || "Image upload failed.");
        return;
      }
      update("imageUrl", data.media.imageUrl);
      setUploadMsg(`Optimized to ${Math.round(compressed.size / 1024)} KB and uploaded.`);
    } catch {
      setErr("Image upload failed. Try again.");
    } finally {
      setUploading(false);
    }
  };

  const handleRemoveImage = () => {
    update("imageUrl", "");
    setUploadMsg(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setErr(null);
    try {
      const url = editingId ? `/api/admin/categories/${editingId}` : "/api/admin/categories";
      const res = await fetch(url, {
        method: editingId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name.trim(),
          shortDescription: form.shortDescription.trim(),
          description: form.description.trim(),
          imageUrl: form.imageUrl || null,
          imageAlt: seo.alt,
          displayOrder: form.displayOrder,
          isPublished: form.isPublished,
          isFeatured: form.isFeatured,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErr(data.error || "Failed to save the category.");
        return;
      }
      closeForm();
      await loadCategories();
    } catch {
      setErr("Failed to save the category. Try again.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setErr(null);
    try {
      const res = await fetch(`/api/admin/categories/${deleteTarget.id}`, { method: "DELETE" });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setErr(data.error || "Cannot delete this category.");
      }
      setDeleteTarget(null);
      await loadCategories();
    } finally {
      setDeleting(false);
    }
  };

  const filters: { id: Filter; label: string; count: number }[] = [
    { id: "all", label: "All", count: stats.total },
    { id: "published", label: "Published", count: stats.published },
    { id: "draft", label: "Drafts", count: stats.drafts },
  ];

  /* ---------- Render ---------- */

  return (
    <section className={styles.section} aria-labelledby="cat-mgmt-heading">   

      {/* Page header with primary action on the right */}
      <header className={styles.pageHead}>
        <div className={styles.headText}>
          <span className={styles.headIcon} aria-hidden="true">
            {isForm ? <FolderPlus size={22} /> : <Layers size={22} />}
          </span>
          <div>
            <h2 id="cat-mgmt-heading" className={styles.headTitle}>
              {pageTitle}
            </h2>
            <p className={styles.headIntro}>
              {isForm
                ? "The name becomes the page title and the web address."
                : "Group your meditation courses so students can find the right practice faster."}
            </p>
          </div>
        </div>

        {!isForm && (
          <button type="button" className={styles.addBtn} onClick={openCreate}>
            <Plus size={18} aria-hidden="true" />
            <span>Add category</span>
          </button>
        )}
      </header>

      {err && (
        <div className={styles.alert} role="alert">
          <CircleAlert size={18} aria-hidden="true" />
          <span className={styles.alertText}>{err}</span>
          <button
            type="button"
            className={styles.iconBtn}
            onClick={() => setErr(null)}
            aria-label="Dismiss error"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {isForm ? (
        /* ================= Form view ================= */
        <div className={styles.builder}>
          <form onSubmit={handleSubmit} className={styles.form}>
            <div className={styles.panel}>
              <div className={styles.panelHead}>
                <span className={styles.panelIcon} aria-hidden="true">
                  <FolderPlus size={18} />
                </span>
                <div>
                  <h3 className={styles.panelTitle}>Details</h3>
                  <p className={styles.hint}>What students see on cards and in search.</p>
                </div>
              </div>

              <div className={styles.field}>
                <label htmlFor="cat-name" className={styles.label}>
                  Name
                </label>
                <input
                  id="cat-name"
                  type="text"
                  value={form.name}
                  onChange={(e) => update("name", e.target.value)}
                  placeholder="Meditation and mindfulness"
                  required
                  maxLength={60}
                  autoFocus
                  className={styles.input}
                />
              </div>

              <div className={styles.field}>
                <div className={styles.labelRow}>
                  <label htmlFor="cat-short" className={styles.label}>
                    Short description
                  </label>
                  <Counter value={form.shortDescription.length} max={DESC_MAX} />
                </div>
                <input
                  id="cat-short"
                  type="text"
                  value={form.shortDescription}
                  onChange={(e) => update("shortDescription", e.target.value)}
                  placeholder="Calm guided practices for beginners and daily routines"
                  maxLength={DESC_MAX}
                  aria-describedby="cat-short-hint"
                  className={styles.input}
                />
                <span id="cat-short-hint" className={styles.hint}>
                  Shown on cards and used as the search result description.
                </span>
              </div>

              <div className={styles.field}>
                <label htmlFor="cat-desc" className={styles.label}>
                  Detailed description
                </label>
                <textarea
                  id="cat-desc"
                  value={form.description}
                  onChange={(e) => update("description", e.target.value)}
                  rows={4}
                  placeholder="Tell students what they will practice and who it is for."
                  className={styles.input}
                />
              </div>

              <div className={styles.field}>
                <label htmlFor="cat-order" className={styles.label}>
                  Display order
                </label>
                <input
                  id="cat-order"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  value={form.displayOrder}
                  onChange={(e) => update("displayOrder", Number(e.target.value))}
                  className={`${styles.input} ${styles.inputNarrow}`}
                />
                <span className={styles.hint}>Lower numbers appear first.</span>
              </div>
            </div>

            <div className={styles.panel}>
              <div className={styles.panelHead}>
                <span className={styles.panelIcon} aria-hidden="true">
                  <ImageIcon size={18} />
                </span>
                <div>
                  <h3 className={styles.panelTitle}>Cover image</h3>
                  <p className={styles.hint}>Used on category cards and when the page is shared.</p>
                </div>
              </div>

              <label
                className={`${styles.dropzone} ${dragging ? styles.dropzoneActive : ""}`}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragging(true);
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragging(false);
                  const file = e.dataTransfer.files?.[0];
                  if (file) handleUploadImage(file);
                }}
              >
                {form.imageUrl ? (
                  <img
                    src={form.imageUrl}
                    alt=""
                    width={96}
                    height={72}
                    decoding="async"
                    className={styles.thumb}
                  />
                ) : (
                  <span className={styles.dropIcon} aria-hidden="true">
                    {uploading ? (
                      <Loader2 size={22} className={styles.spin} />
                    ) : (
                      <UploadCloud size={22} />
                    )}
                  </span>
                )}
                <span className={styles.dropText}>
                  <span className={styles.dropTitle}>
                    {uploading
                      ? "Optimizing and uploading…"
                      : form.imageUrl
                        ? "Replace image"
                        : "Drop an image or browse"}
                  </span>
                  <span className={styles.hint} aria-live="polite">
                    {uploadMsg || "Resized to 1200 px wide and saved as WebP."}
                  </span>
                </span>
                <input
                  type="file"
                  accept="image/*"
                  className={styles.srOnly}
                  disabled={uploading}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handleUploadImage(file);
                    e.target.value = "";
                  }}
                />
              </label>

              {form.imageUrl && (
                <button type="button" className={styles.textBtn} onClick={handleRemoveImage}>
                  <X size={14} aria-hidden="true" />
                  Remove image
                </button>
              )}

              <div className={styles.field}>
                <label htmlFor="cat-alt" className={styles.label}>
                  Image alt text
                </label>
                <input
                  id="cat-alt"
                  type="text"
                  value={form.imageAlt}
                  onChange={(e) => update("imageAlt", e.target.value)}
                  placeholder="Defaults to the category name"
                  className={styles.input}
                />
                <span className={styles.hint}>Helps screen readers and image search.</span>
              </div>
            </div>

            <div className={styles.panel}>
              <div className={styles.panelHead}>
                <span className={styles.panelIcon} aria-hidden="true">
                  <Eye size={18} />
                </span>
                <div>
                  <h3 className={styles.panelTitle}>Visibility</h3>
                  <p className={styles.hint}>Control where this category appears.</p>
                </div>
              </div>
              <div className={styles.grid2}>
                <Switch
                  id="cat-published"
                  label="Published"
                  hint={form.isPublished ? "Visible to students" : "Saved as a draft"}
                  icon={form.isPublished ? <Eye size={18} /> : <EyeOff size={18} />}
                  checked={form.isPublished}
                  onChange={(v) => update("isPublished", v)}
                />
                <Switch
                  id="cat-featured"
                  label="Featured"
                  hint="Highlight on the home page"
                  icon={<Star size={18} />}
                  checked={form.isFeatured}
                  onChange={(v) => update("isFeatured", v)}
                />
              </div>
            </div>

            <div className={styles.formActions}>
              <button type="button" className={styles.secondaryBtn} onClick={closeForm}>
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving || uploading || !form.name.trim()}
                className={styles.primaryBtn}
              >
                {saving ? <Loader2 size={18} className={styles.spin} /> : <Plus size={18} />}
                <span>{saving ? "Saving…" : editingId ? "Save changes" : "Add category"}</span>
              </button>
            </div>
          </form>

          {/* Live preview */}
          <aside className={styles.preview} aria-label="Search and social preview">
            <div className={styles.panel}>
              <div className={styles.panelHead}>
                <span className={styles.panelIcon} aria-hidden="true">
                  <Sparkles size={18} />
                </span>
                <div>
                  <h3 className={styles.panelTitle}>Live preview</h3>
                  <p className={styles.hint}>See how this category looks online.</p>
                </div>
              </div>

              <div className={styles.tabs} role="tablist" aria-label="Preview type">
                <button
                  type="button"
                  role="tab"
                  id="tab-search"
                  aria-selected={previewTab === "search"}
                  aria-controls="panel-preview"
                  className={`${styles.tab} ${previewTab === "search" ? styles.tabActive : ""}`}
                  onClick={() => setPreviewTab("search")}
                >
                  <Search size={15} aria-hidden="true" />
                  Search
                </button>
                <button
                  type="button"
                  role="tab"
                  id="tab-social"
                  aria-selected={previewTab === "social"}
                  aria-controls="panel-preview"
                  className={`${styles.tab} ${previewTab === "social" ? styles.tabActive : ""}`}
                  onClick={() => setPreviewTab("social")}
                >
                  <Share2 size={15} aria-hidden="true" />
                  Social share
                </button>
              </div>

              <div
                id="panel-preview"
                role="tabpanel"
                aria-labelledby={previewTab === "search" ? "tab-search" : "tab-social"}
              >
                {previewTab === "search" ? (
                  <div className={styles.serp}>
                    <span className={styles.serpSite}>
                      <span className={styles.serpFavicon} aria-hidden="true">
                        <Globe size={14} />
                      </span>
                      <span className={styles.serpUrl}>
                        {SITE_DOMAIN} › courses › {seo.slug}
                      </span>
                    </span>
                    <span className={styles.serpTitle}>{seo.title}</span>
                    <span className={styles.serpDesc}>{seo.description}</span>
                  </div>
                ) : (
                  <div className={styles.social}>
                    <div className={styles.socialMedia}>
                      {form.imageUrl ? (
                        <img
                          src={form.imageUrl}
                          alt={seo.alt}
                          width={600}
                          height={315}
                          decoding="async"
                          className={styles.socialImg}
                        />
                      ) : (
                        <span className={styles.socialEmpty}>
                          <ImageIcon size={28} aria-hidden="true" />
                          <span>No cover image yet</span>
                        </span>
                      )}
                    </div>
                    <div className={styles.socialBody}>
                      <span className={styles.socialSite}>{SITE_DOMAIN}</span>
                      <span className={styles.socialTitle}>{seo.title}</span>
                      <span className={styles.socialDesc}>{seo.description}</span>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className={styles.panel}>
              <div className={styles.score}>
                <div
                  className={styles.ring}
                  role="img"
                  aria-label={`SEO score ${seo.percent} percent`}
                >
                  <svg viewBox="0 0 36 36" className={styles.ringSvg} aria-hidden="true">
                    <circle cx="18" cy="18" r="16" pathLength={100} className={styles.ringTrack} />
                    <circle
                      cx="18"
                      cy="18"
                      r="16"
                      pathLength={100}
                      strokeDasharray={`${seo.percent} 100`}
                      className={styles.ringFill}
                    />
                  </svg>
                  <span className={styles.ringValue}>{seo.percent}</span>
                </div>
                <div>
                  <h3 className={styles.panelTitle}>SEO score</h3>
                  <p className={styles.hint}>
                    {seo.passed} of {seo.checks.length} checks passed
                  </p>
                </div>
              </div>

              <ul className={styles.checklist}>
                {seo.checks.map((c) => (
                  <li
                    key={c.id}
                    className={`${styles.check} ${c.ok ? styles.checkOk : styles.checkWarn}`}
                  >
                    <span className={styles.checkIcon} aria-hidden="true">
                      {c.ok ? <CircleCheck size={16} /> : <CircleAlert size={16} />}
                    </span>
                    <span className={styles.checkText}>
                      <span className={styles.checkLabel}>{c.label}</span>
                      {!c.ok && <span className={styles.hint}>{c.hint}</span>}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </aside>
        </div>
      ) : (
        /* ================= List view ================= */
        <>
          <div className={styles.toolbar}>
            <div className={styles.filters} role="group" aria-label="Filter categories">
              {filters.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  aria-pressed={filter === f.id}
                  className={`${styles.chip} ${filter === f.id ? styles.chipActive : ""}`}
                  onClick={() => setFilter(f.id)}
                >
                  {f.label}
                  <span className={styles.chipCount}>{loading ? "–" : f.count}</span>
                </button>
              ))}
            </div>
            <div className={styles.search}>
              <Search size={16} aria-hidden="true" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search categories"
                aria-label="Search categories"
                className={styles.searchInput}
              />
            </div>
          </div>

          {loading ? (
            <ul className={styles.cards} aria-busy="true" aria-label="Loading categories">
              {Array.from({ length: SKELETON_COUNT }, (_, i) => (
                <CategorySkeleton key={i} />
              ))}
            </ul>
          ) : filtered.length === 0 ? (
            <div className={styles.empty}>
              <span className={styles.emptyIcon} aria-hidden="true">
                <Layers size={26} />
              </span>
              <p className={styles.emptyTitle}>
                {categories.length === 0 ? "No categories yet" : "No matching categories"}
              </p>
              <p className={styles.hint}>
                {categories.length === 0
                  ? "Create your first category to start grouping courses."
                  : "Try a different search or filter."}
              </p>
              {categories.length === 0 && (
                <button type="button" className={styles.addBtn} onClick={openCreate}>
                  <Plus size={18} aria-hidden="true" />
                  <span>Add category</span>
                </button>
              )}
            </div>
          ) : (
            <>
              <ul className={styles.cards}>
                {visible.map((cat) => {
                  const count = cat._count?.courses || 0;
                  return (
                    <li key={cat.id} className={styles.cat}>
                      <div className={styles.catMedia}>
                        {cat.imageUrl ? (
                          <img
                            src={cat.imageUrl}
                            alt={cat.imageAlt || cat.name}
                            width={400}
                            height={225}
                            loading="lazy"
                            decoding="async"
                            className={styles.catImg}
                          />
                        ) : (
                          <span className={styles.catPlaceholder} aria-hidden="true">
                            <Layers size={28} />
                          </span>
                        )}
                        <span className={`${styles.badge} ${cat.isPublished ? "" : styles.badgeDraft}`}>
                          {cat.isPublished ? (
                            <Eye size={12} aria-hidden="true" />
                          ) : (
                            <EyeOff size={12} aria-hidden="true" />
                          )}
                          {cat.isPublished ? "Published" : "Draft"}
                        </span>
                      </div>

                      <div className={styles.catBody}>
                        <h3 className={styles.catTitle}>{cat.name}</h3>
                        <span className={styles.catSlug}>/{cat.slug}</span>
                        {cat.shortDescription && (
                          <p className={styles.catDesc}>{cat.shortDescription}</p>
                        )}
                        <div className={styles.catFooter}>
                          <span className={styles.catCount}>
                            {count} {count === 1 ? "course" : "courses"}
                          </span>
                          <div className={styles.catActions}>
                            <button
                              type="button"
                              onClick={() => openEdit(cat)}
                              className={styles.iconBtn}
                              aria-label={`Edit ${cat.name}`}
                            >
                              <Pencil size={16} />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(cat)}
                              className={`${styles.iconBtn} ${styles.deleteBtn}`}
                              aria-label={`Delete ${cat.name}`}
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>

              {totalPages > 1 && (
                <div className={styles.pagination}>
                  <button
                    type="button"
                    className={styles.pageBtn}
                    disabled={page === 1}
                    onClick={() => setPage((p) => Math.max(p - 1, 1))}
                    aria-label="Previous page"
                  >
                    <ChevronLeft size={16} />
                  </button>
                  <span className={styles.pageInfo}>
                    Page {page} of {totalPages}
                  </span>
                  <button
                    type="button"
                    className={styles.pageBtn}
                    disabled={page === totalPages}
                    onClick={() => setPage((p) => Math.min(p + 1, totalPages))}
                    aria-label="Next page"
                  >
                    <ChevronRight size={16} />
                  </button>
                </div>
              )}
            </>
          )}
        </>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete category"
        message={`Are you sure you want to delete "${deleteTarget?.name || "this category"}"?`}
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </section>
  );
}