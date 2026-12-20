"use client";

import React, { memo, useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  CircleAlert,
  CircleCheck,
  Eye,
  EyeOff,
  Flower2,
  FolderPlus,
  Globe,
  ImageIcon,
  Leaf,
  Loader2,
  Pencil,
  Plus,
  Search,
  Share2,
  Sparkles,
  Sprout,
  Star,
  Trash2,
  UploadCloud,
  X,
} from "lucide-react";
import ConfirmModal from "@/components/ConfirmModal/ConfirmModal";
import styles from "./AdminCategoryManager.module.css";

/* ---------- Constants & helpers ---------- */

const SITE_DOMAIN = "www.samachitta.com";
const BRAND = "SamaChitta";
const TITLE_RANGE = [15, 60] as const;
const DESC_RANGE = [70, 155] as const;
const DESC_MAX = 155;
const PAGE_SIZE = 9;
const SKELETONS = Array.from({ length: 6 }, (_, i) => i);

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

/* ---------- Nature scene (animated SVG background) ---------- */

/* Repeating wave line. Shifting it by a multiple of `len` loops seamlessly. */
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
      {/* Sky: sun, clouds and birds */}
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

      {/* Ground: hills, pond, trees, lotus and a meditating figure */}
      <svg
        className={`${styles.scene} ${styles.sceneBottom}`}
        viewBox="0 0 1440 260"
        preserveAspectRatio="xMidYMax slice"
        aria-hidden="true"
        focusable="false"
      >
        <defs>
          <clipPath id="pond-clip">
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
        <g clipPath="url(#pond-clip)">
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

function PanelHead({ icon, title, hint }: { icon: React.ReactNode; title: string; hint: string }) {
  return (
    <div className={styles.panelHead}>
      <span className={styles.panelIcon} aria-hidden="true">
        {icon}
      </span>
      <div>
        <h3 className={styles.panelTitle}>{title}</h3>
        <p className={styles.hint}>{hint}</p>
      </div>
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

const CategoryCard = memo(function CategoryCard({
  cat,
  onEdit,
  onDelete,
}: {
  cat: CategoryRow;
  onEdit: (cat: CategoryRow) => void;
  onDelete: (cat: CategoryRow) => void;
}) {
  const count = cat._count?.courses || 0;
  return (
    <li className={styles.cat}>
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
            <Leaf size={30} />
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
        {cat.isFeatured && (
          <span className={styles.featuredBadge} role="img" aria-label="Featured">
            <Star size={13} />
          </span>
        )}
      </div>

      <div className={styles.catBody}>
        <h3 className={styles.catTitle}>{cat.name}</h3>
        <span className={styles.catSlug}>/{cat.slug}</span>
        {cat.shortDescription && <p className={styles.catDesc}>{cat.shortDescription}</p>}
        <div className={styles.catFooter}>
          <span className={styles.catCount}>
            {count} {count === 1 ? "course" : "courses"}
          </span>
          <div className={styles.catActions}>
            <button
              type="button"
              onClick={() => onEdit(cat)}
              className={styles.iconBtn}
              aria-label={`Edit ${cat.name}`}
            >
              <Pencil size={16} />
            </button>
            <button
              type="button"
              onClick={() => onDelete(cat)}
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
});

/* ---------- Main component ---------- */

export default function AdminCategoryManager() {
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
  const currentPage = Math.min(page, totalPages);

  const visible = useMemo(
    () => filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE),
    [filtered, currentPage]
  );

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

  const openForm = useCallback((cat?: CategoryRow) => {
    setEditingId(cat?.id ?? null);
    setForm(
      cat
        ? {
            name: cat.name,
            shortDescription: cat.shortDescription || "",
            description: cat.description || "",
            imageUrl: cat.imageUrl || "",
            imageAlt: cat.imageAlt || "",
            displayOrder: cat.displayOrder || 0,
            isPublished: cat.isPublished,
            isFeatured: Boolean(cat.isFeatured),
          }
        : INITIAL_FORM
    );
    setUploadMsg(null);
    setPreviewTab("search");
    setErr(null);
    setMode("form");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  const openCreate = useCallback(() => openForm(), [openForm]);

  const closeForm = () => {
    setMode("list");
    setEditingId(null);
    setForm(INITIAL_FORM);
    setUploadMsg(null);
    setErr(null);
  };

  const isForm = mode === "form";
  const pageTitle = isForm ? (editingId ? "Edit category" : "Add category") : "Course categories";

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
      <NatureScene />

      <div className={styles.content}>
        <header className={styles.pageHead}>
          {isForm && (
            <button type="button" className={styles.backBtn} onClick={closeForm}>
              <ArrowLeft size={16} aria-hidden="true" />
              <span>Back to categories</span>
            </button>
          )}
          <div className={styles.headText}>
            <span className={styles.headIcon} aria-hidden="true">
              {isForm ? <FolderPlus size={22} /> : <Flower2 size={22} />}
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
                <PanelHead
                  icon={<FolderPlus size={18} />}
                  title="Details"
                  hint="What students see on cards and in search."
                />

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
                <PanelHead
                  icon={<ImageIcon size={18} />}
                  title="Cover image"
                  hint="Used on category cards and when the page is shared."
                />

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
                  <button
                    type="button"
                    className={styles.textBtn}
                    onClick={() => {
                      update("imageUrl", "");
                      setUploadMsg(null);
                    }}
                  >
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
                <PanelHead
                  icon={<Eye size={18} />}
                  title="Visibility"
                  hint="Control where this category appears."
                />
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
                <PanelHead
                  icon={<Sparkles size={18} />}
                  title="Live preview"
                  hint="See how this category looks online."
                />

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
                    onClick={() => {
                      setFilter(f.id);
                      setPage(1);
                    }}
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
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Search categories"
                  aria-label="Search categories"
                  className={styles.searchInput}
                />
              </div>
            </div>

            {loading ? (
              <ul className={styles.cards} aria-busy="true" aria-label="Loading categories">
                {SKELETONS.map((i) => (
                  <CategorySkeleton key={i} />
                ))}
              </ul>
            ) : filtered.length === 0 ? (
              <div className={styles.empty}>
                <span className={styles.emptyIcon} aria-hidden="true">
                  <Sprout size={26} />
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
                  {visible.map((cat) => (
                    <CategoryCard key={cat.id} cat={cat} onEdit={openForm} onDelete={setDeleteTarget} />
                  ))}
                </ul>

                {totalPages > 1 && (
                  <nav className={styles.pagination} aria-label="Category pages">
                    <button
                      type="button"
                      className={styles.pageBtn}
                      disabled={currentPage === 1}
                      onClick={() => setPage(currentPage - 1)}
                      aria-label="Previous page"
                    >
                      <ChevronLeft size={16} />
                    </button>
                    <span className={styles.pageInfo}>
                      Page {currentPage} of {totalPages}
                    </span>
                    <button
                      type="button"
                      className={styles.pageBtn}
                      disabled={currentPage === totalPages}
                      onClick={() => setPage(currentPage + 1)}
                      aria-label="Next page"
                    >
                      <ChevronRight size={16} />
                    </button>
                  </nav>
                )}
              </>
            )}
          </>
        )}
      </div>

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