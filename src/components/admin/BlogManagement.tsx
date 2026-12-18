"use client";

import React, { useEffect, useRef, useState } from "react";
import ArticleOutlinedIcon from "@mui/icons-material/ArticleOutlined";
import AddIcon from "@mui/icons-material/Add";
import DeleteOutlineIcon from "@mui/icons-material/Delete";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import CloudUploadOutlinedIcon from "@mui/icons-material/CloudUploadOutlined";
import ConfirmModal from "@/components/ConfirmModal/ConfirmModal";
import styles from "./BlogManagement.module.css";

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
  status: "DRAFT" | "PUBLISHED" | "SCHEDULED";
  metaTitle: string | null;
  metaDescription: string | null;
  canonicalUrl: string | null;
  scheduledAt: string | null;
  publishedAt: string | null;
  createdAt: string;
  category: BlogCategory | null;
}

async function compressImage(file: File): Promise<File> {
  return new Promise((resolve) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      const maxWidth = 1600;
      const scale = img.width > maxWidth ? maxWidth / img.width : 1;
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        resolve(file);
        return;
      }
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      canvas.toBlob(
        (blob) => {
          if (!blob) {
            resolve(file);
            return;
          }
          const compressedName = file.name.replace(/\.[^.]+$/, "") + ".webp";
          resolve(new File([blob], compressedName, { type: "image/webp" }));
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

export default function BlogManagement() {
  const [blogs, setBlogs] = useState<BlogRow[]>([]);
  const [categories, setCategories] = useState<BlogCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [catFilter, setCatFilter] = useState("ALL");

  // Editor state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [excerpt, setExcerpt] = useState("");
  const [featuredImage, setFeaturedImage] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [tagsText, setTagsText] = useState("");
  const [status, setStatus] = useState<"DRAFT" | "PUBLISHED" | "SCHEDULED">(
    "DRAFT"
  );
  const [scheduledAt, setScheduledAt] = useState("");
  const [metaTitle, setMetaTitle] = useState("");
  const [metaDescription, setMetaDescription] = useState("");
  const [canonicalUrl, setCanonicalUrl] = useState("");
  const [newCategoryName, setNewCategoryName] = useState("");
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<BlogRow | null>(null);
  const [deleting, setDeleting] = useState(false);

  const editorRef = useRef<HTMLDivElement>(null);

  const loadData = async () => {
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
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleTitleChange = (val: string) => {
    setTitle(val);
    if (!editingId) {
      setSlug(
        val
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-|-$/g, "")
      );
    }
  };

  const resetForm = () => {
    setEditingId(null);
    setTitle("");
    setSlug("");
    setExcerpt("");
    setFeaturedImage("");
    setCategoryId("");
    setTagsText("");
    setStatus("DRAFT");
    setScheduledAt("");
    setMetaTitle("");
    setMetaDescription("");
    setCanonicalUrl("");
    if (editorRef.current) editorRef.current.innerHTML = "";
  };

  const handleEdit = (b: BlogRow) => {
    setEditingId(b.id);
    setTitle(b.title);
    setSlug(b.slug);
    setExcerpt(b.excerpt);
    setFeaturedImage(b.featuredImage || "");
    setCategoryId(b.categoryId || "");
    setTagsText(b.tags.join(", "));
    setStatus(b.status);
    setScheduledAt(b.scheduledAt ? b.scheduledAt.slice(0, 16) : "");
    setMetaTitle(b.metaTitle || "");
    setMetaDescription(b.metaDescription || "");
    setCanonicalUrl(b.canonicalUrl || "");
    if (editorRef.current) editorRef.current.innerHTML = b.content;
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleUploadToDrive = async (
    file: File,
    target: "featured" | "content"
  ) => {
    setUploading(true);
    setErr(null);
    try {
      const compressed = await compressImage(file);
      const fd = new FormData();
      fd.append("file", compressed);
      fd.append("altText", title || compressed.name);
      if (editingId) fd.append("blogId", editingId);

      const res = await fetch("/api/admin/blogs/upload", {
        method: "POST",
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) {
        setErr(data.error || "Image upload failed.");
        return;
      }

      if (target === "featured") {
        setFeaturedImage(data.image.imageUrl);
      } else if (editorRef.current) {
        editorRef.current.focus();
        document.execCommand(
          "insertHTML",
          false,
          `<figure><img src="${data.image.imageUrl}" alt="${
            title || "Blog image"
          }" style="max-width:100%;border-radius:12px;" /></figure>`
        );
      }
      setMsg("Image compressed & uploaded to Google Drive.");
    } finally {
      setUploading(false);
    }
  };

  const execCmd = (cmd: string, value?: string) => {
    editorRef.current?.focus();
    document.execCommand(cmd, false, value);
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
      setCategoryId(data.category.id);
      setNewCategoryName("");
    }
  };

  const handleSaveBlog = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setErr(null);
    setMsg(null);
    try {
      const contentHtml = editorRef.current?.innerHTML || "";
      const payload = {
        title,
        slug,
        excerpt,
        content: contentHtml,
        featuredImage: featuredImage || null,
        categoryId: categoryId || null,
        tags: tagsText
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean),
        status,
        scheduledAt: status === "SCHEDULED" ? scheduledAt : null,
        metaTitle,
        metaDescription,
        canonicalUrl,
      };

      const url = editingId
        ? `/api/admin/blogs/${editingId}`
        : "/api/admin/blogs";
      const method = editingId ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setErr(data.error || "Failed to save blog.");
        return;
      }

      setMsg(editingId ? "Blog updated successfully." : "Blog created.");
      resetForm();
      await loadData();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await fetch(`/api/admin/blogs/${deleteTarget.id}`, { method: "DELETE" });
      setDeleteTarget(null);
      await loadData();
    } finally {
      setDeleting(false);
    }
  };

  const filtered = blogs.filter((b) => {
    const matchSearch = b.title.toLowerCase().includes(search.toLowerCase());
    const matchStatus = statusFilter === "ALL" || b.status === statusFilter;
    const matchCat = catFilter === "ALL" || b.categoryId === catFilter;
    return matchSearch && matchStatus && matchCat;
  });

  return (
    <section className={styles.section} aria-labelledby="blog-mgmt-heading">
      <div className={styles.headerRow}>
        <div className={styles.titleWrap}>
          <ArticleOutlinedIcon className={styles.headerIcon} />
          <h2 id="blog-mgmt-heading" className={styles.heading}>
            Blog Management
          </h2>
        </div>
        <span className={styles.countPill}>
          Total Blogs: <strong>{blogs.length}</strong>
        </span>
      </div>

      {msg && <div className={styles.successBox}>{msg}</div>}
      {err && <div className={styles.errorBox}>{err}</div>}

      <form onSubmit={handleSaveBlog} className={styles.editorCard}>
        <h3 className={styles.subHeading}>
          {editingId ? "Edit Blog Post" : "Create New Blog Post"}
        </h3>

        <div className={styles.twoCol}>
          <input
            type="text"
            placeholder="Blog Title"
            value={title}
            onChange={(e) => handleTitleChange(e.target.value)}
            required
            className={styles.input}
          />
          <input
            type="text"
            placeholder="URL Slug (auto-generated)"
            value={slug}
            onChange={(e) => setSlug(e.target.value)}
            required
            className={styles.input}
          />
        </div>

        <textarea
          placeholder="Short Description / Excerpt"
          value={excerpt}
          onChange={(e) => setExcerpt(e.target.value)}
          required
          rows={2}
          className={styles.input}
        />

        <div className={styles.twoCol}>
          <div className={styles.uploadBox}>
            <label className={styles.uploadLabel}>
              <CloudUploadOutlinedIcon fontSize="small" />
              <span>
                {uploading
                  ? "Compressing & Uploading to Drive..."
                  : "Upload Featured Image (Auto-Compressed)"}
              </span>
              <input
                type="file"
                accept="image/*"
                hidden
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) handleUploadToDrive(f, "featured");
                }}
              />
            </label>
            {featuredImage && (
              <img
                src={featuredImage}
                alt="Featured preview"
                className={styles.previewImg}
              />
            )}
          </div>

          <div className={styles.catBox}>
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className={styles.input}
            >
              <option value="">Select Category</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <div className={styles.inlineRow}>
              <input
                type="text"
                placeholder="New category name"
                value={newCategoryName}
                onChange={(e) => setNewCategoryName(e.target.value)}
                className={styles.input}
              />
              <button
                type="button"
                onClick={handleCreateCategory}
                className={styles.secondaryBtn}
              >
                Add
              </button>
            </div>
            <input
              type="text"
              placeholder="Tags / Keywords (comma-separated)"
              value={tagsText}
              onChange={(e) => setTagsText(e.target.value)}
              className={styles.input}
            />
          </div>
        </div>

        {/* Rich Text Toolbar */}
        <div className={styles.toolbar}>
          <button type="button" onClick={() => execCmd("formatBlock", "h2")}>
            H2
          </button>
          <button type="button" onClick={() => execCmd("formatBlock", "h3")}>
            H3
          </button>
          <button type="button" onClick={() => execCmd("bold")}>
            B
          </button>
          <button type="button" onClick={() => execCmd("italic")}>
            I
          </button>
          <button type="button" onClick={() => execCmd("underline")}>
            U
          </button>
          <button type="button" onClick={() => execCmd("insertUnorderedList")}>
            • List
          </button>
          <button type="button" onClick={() => execCmd("insertOrderedList")}>
            1. List
          </button>
          <button
            type="button"
            onClick={() => execCmd("formatBlock", "blockquote")}
          >
            Quote
          </button>
          <button
            type="button"
            onClick={() => {
              const url = prompt("Enter link URL:");
              if (url) execCmd("createLink", url);
            }}
          >
            Link
          </button>
          <label className={styles.toolbarUpload}>
            + Image
            <input
              type="file"
              accept="image/*"
              hidden
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleUploadToDrive(f, "content");
              }}
            />
          </label>
        </div>

        <div
          ref={editorRef}
          contentEditable
          className={styles.editor}
          aria-label="Blog content editor"
        />

        {/* SEO & Publishing */}
        <div className={styles.twoCol}>
          <input
            type="text"
            placeholder="SEO Meta Title (recommended 30–60 chars)"
            value={metaTitle}
            onChange={(e) => setMetaTitle(e.target.value)}
            className={styles.input}
          />
          <input
            type="text"
            placeholder="SEO Meta Description (recommended 70–155 chars)"
            value={metaDescription}
            onChange={(e) => setMetaDescription(e.target.value)}
            className={styles.input}
          />
        </div>

        {/* Live OpenGraph Preview & SEO Improvement Checker */}
        {(() => {
          const effTitle = (metaTitle || title || "Your Blog Title").trim();
          const effDesc = (
            metaDescription ||
            excerpt ||
            "Your blog meta description will appear here."
          ).trim();
          const wordCount = (editorRef.current?.innerText || "")
            .trim()
            .split(/\s+/)
            .filter(Boolean).length;
          const checks = [
            {
              ok: effTitle.length >= 30 && effTitle.length <= 60,
              label: `Meta Title (${effTitle.length}/60 chars — aim for 30–60)`,
            },
            {
              ok: effDesc.length >= 70 && effDesc.length <= 155,
              label: `Meta Description (${effDesc.length}/155 chars — aim for 70–155)`,
            },
            {
              ok: Boolean(featuredImage),
              label: featuredImage
                ? "OpenGraph / Featured Image set"
                : "Add a Featured Image for OpenGraph social previews",
            },
            {
              ok: wordCount >= 300,
              label: `Content length (${wordCount} words — aim for 300+ for SEO)`,
            },
            {
              ok: tagsText.trim().length > 0,
              label: tagsText.trim()
                ? "Keywords / Tags configured"
                : "Add comma-separated Tags / Keywords",
            },
          ];
          const passedCount = checks.filter((c) => c.ok).length;
          return (
            <div className={styles.seoPanel}>
              <div className={styles.seoHeader}>
                <strong>SEO &amp; OpenGraph Preview</strong>
                <span className={styles.seoScore}>
                  SEO Score: {passedCount}/{checks.length}
                </span>
              </div>
              <div className={styles.ogCard}>
                {featuredImage && (
                  <img
                    src={featuredImage}
                    alt={effTitle}
                    className={styles.ogImg}
                  />
                )}
                <div className={styles.ogBody}>
                  <span className={styles.ogUrl}>
                    samachitta.com/blog/{slug || "your-slug"}
                  </span>
                  <strong className={styles.ogTitle}>{effTitle}</strong>
                  <p className={styles.ogDesc}>{effDesc}</p>
                </div>
              </div>
              <ul className={styles.seoList}>
                {checks.map((c) => (
                  <li
                    key={c.label}
                    className={c.ok ? styles.seoOk : styles.seoWarn}
                  >
                    {c.ok ? "✓" : "!"} {c.label}
                  </li>
                ))}
              </ul>
            </div>
          );
        })()}

        <div className={styles.twoCol}>
          <select
            value={status}
            onChange={(e) =>
              setStatus(e.target.value as "DRAFT" | "PUBLISHED" | "SCHEDULED")
            }
            className={styles.input}
          >
            <option value="DRAFT">Draft</option>
            <option value="PUBLISHED">Published</option>
            <option value="SCHEDULED">Scheduled</option>
          </select>
          {status === "SCHEDULED" && (
            <input
              type="datetime-local"
              value={scheduledAt}
              onChange={(e) => setScheduledAt(e.target.value)}
              required
              className={styles.input}
            />
          )}
        </div>

        <div className={styles.actionsRow}>
          <button type="submit" disabled={saving} className={styles.primaryBtn}>
            <AddIcon fontSize="small" />
            <span>
              {saving
                ? "Saving..."
                : editingId
                ? "Update Blog"
                : "Save Blog Post"}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setPreviewOpen((v) => !v)}
            className={styles.secondaryBtn}
          >
            <VisibilityOutlinedIcon fontSize="small" />
            <span>{previewOpen ? "Hide Preview" : "Preview"}</span>
          </button>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className={styles.secondaryBtn}
            >
              Cancel Edit
            </button>
          )}
        </div>

        {previewOpen && (
          <div className={styles.previewCard}>
            <h2>{title || "Untitled Blog"}</h2>
            <p className={styles.muted}>{excerpt}</p>
            <div
              dangerouslySetInnerHTML={{
                __html: editorRef.current?.innerHTML || "",
              }}
            />
          </div>
        )}
      </form>

      {/* Blog List */}
      <div className={styles.filterRow}>
        <input
          type="search"
          placeholder="Search blogs by title..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className={styles.input}
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className={styles.input}
        >
          <option value="ALL">All Statuses</option>
          <option value="PUBLISHED">Published</option>
          <option value="DRAFT">Draft</option>
          <option value="SCHEDULED">Scheduled</option>
        </select>
        <select
          value={catFilter}
          onChange={(e) => setCatFilter(e.target.value)}
          className={styles.input}
        >
          <option value="ALL">All Categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <p className={styles.muted}>Loading blogs...</p>
      ) : filtered.length === 0 ? (
        <p className={styles.muted}>No blogs found.</p>
      ) : (
        <div className={styles.list}>
          {filtered.map((b) => (
            <div key={b.id} className={styles.blogRow}>
              <div>
                <strong>{b.title}</strong>
                <span className={styles.subText}>
                  /{b.slug} • {b.category?.name || "Uncategorized"} • {b.status}
                </span>
              </div>
              <div className={styles.rowActions}>
                <button
                  type="button"
                  onClick={() => handleEdit(b)}
                  className={styles.iconBtn}
                  aria-label="Edit blog"
                >
                  <EditOutlinedIcon fontSize="small" />
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(b)}
                  className={styles.deleteBtn}
                  aria-label="Delete blog"
                >
                  <DeleteOutlineIcon fontSize="small" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Blog Post"
        message={`Are you sure you want to delete "${
          deleteTarget?.title || "this blog"
        }" and its associated Google Drive images?`}
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </section>
  );
}
