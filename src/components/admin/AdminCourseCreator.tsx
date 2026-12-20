"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Clock,
  Gauge,
  HelpCircle,
  ImagePlus,
  Layers,
  Leaf,
  ListChecks,
  Loader2,
  Plus,
  RotateCcw,
  Search,
  Tag,
  Trash2,
  UploadCloud,
  X,
} from "lucide-react";
import Breadcrumb from "@/components/common/Breadcrumb";
import {
  LIMITS,
  SITE_URL,
  auditSeo,
  buildJsonLd,
  formatMinutes,
  generateSeo,
  toSlug,
  type SeoFields,
  type SeoInput,
} from "../../lib/coursSeo";
import styles from "./AdminCourseCreator.module.css";

type Level = "BEGINNER" | "INTERMEDIATE" | "ADVANCED";
type SeoKey = "title" | "description" | "keywords" | "imageAlt";

interface CategoryOption {
  id: string;
  name: string;
  slug: string;
}

interface Lesson {
  id: number;
  title: string;
  description: string;
  /** Kept as a string so an empty box stays empty (sent as null). */
  durationMinutes: string;
}

interface Chapter {
  id: number;
  title: string;
  lessons: Lesson[];
}

interface Faq {
  id: number;
  question: string;
  answer: string;
}

interface Notice {
  type: "success" | "error";
  text: string;
}

const LEVELS: { value: Level; label: string }[] = [
  { value: "BEGINNER", label: "Beginner" },
  { value: "INTERMEDIATE", label: "Intermediate" },
  { value: "ADVANCED", label: "Advanced" },
];

const INITIAL_FORM = {
  title: "",
  slug: "",
  categoryId: "",
  subtitle: "",
  description: "",
  priceUsd: "0",
  discountPriceUsd: "",
  totalLectures: "8",
  durationLabel: "",
  level: "BEGINNER" as Level,
  imageUrl: "",
  isPublished: true,
  benefits: "",
  outcomes: "",
  audience: "",
  requirements: "",
};

const PLACEHOLDER_IMAGE = "/images/course-placeholder.png";

let nextId = 1;
const uid = () => nextId++;
const newLesson = (): Lesson => ({ id: uid(), title: "", description: "", durationMinutes: "" });

const toLines = (text: string) =>
  text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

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

/* ---------- small building blocks ---------- */

function Field({
  id,
  label,
  hint,
  children,
}: {
  id: string;
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={styles.field}>
      <label htmlFor={id} className={styles.label}>
        {label}
      </label>
      {children}
      {hint && <p className={styles.hint}>{hint}</p>}
    </div>
  );
}

function Block({
  id,
  icon,
  title,
  text,
  children,
}: {
  id: string;
  icon: React.ReactNode;
  title: string;
  text: string;
  children: React.ReactNode;
}) {
  return (
    <section className={styles.block} aria-labelledby={id}>
      <header className={styles.blockHeader}>
        <span className={styles.blockIcon} aria-hidden="true">
          {icon}
        </span>
        <div>
          <h3 id={id} className={styles.blockTitle}>
            {title}
          </h3>
          <p className={styles.blockText}>{text}</p>
        </div>
      </header>
      {children}
    </section>
  );
}

function Counter({ value, min, max }: { value: number; min: number; max: number }) {
  const tone = value === 0 || value > max ? styles.counterBad : value < min ? styles.counterWarn : styles.counterOk;
  return (
    <span className={`${styles.counter} ${tone}`} aria-live="off">
      {value}/{max}
    </span>
  );
}

function SeoField({
  id,
  label,
  value,
  custom,
  onChange,
  onReset,
  multiline,
  counter,
  hint,
}: {
  id: string;
  label: string;
  value: string;
  custom: boolean;
  onChange: (v: string) => void;
  onReset: () => void;
  multiline?: boolean;
  counter?: { min: number; max: number };
  hint?: string;
}) {
  return (
    <div className={styles.field}>
      <div className={styles.labelRow}>
        <label htmlFor={id} className={styles.label}>
          {label}
        </label>
        <span className={styles.labelTools}>
          {counter && <Counter value={value.length} min={counter.min} max={counter.max} />}
          <span className={custom ? styles.badgeCustom : styles.badgeAuto}>{custom ? "Edited" : "Auto"}</span>
          {custom && (
            <button type="button" className={styles.linkBtn} onClick={onReset}>
              <RotateCcw size={12} aria-hidden="true" />
              Reset
            </button>
          )}
        </span>
      </div>
      {multiline ? (
        <textarea id={id} rows={3} value={value} onChange={(e) => onChange(e.target.value)} className={styles.input} />
      ) : (
        <input id={id} type="text" value={value} onChange={(e) => onChange(e.target.value)} className={styles.input} />
      )}
      {hint && <p className={styles.hint}>{hint}</p>}
    </div>
  );
}

/* ---------- main component ---------- */

export default function AdminCourseCreator({
  courseId,
  onCreated,
}: {
  courseId?: string | null;
  onCreated?: () => void;
}) {
  const [form, setForm] = useState(INITIAL_FORM);
  const [categories, setCategories] = useState<CategoryOption[]>([]);
  const [showNewCategory, setShowNewCategory] = useState(false);
  const [newCategory, setNewCategory] = useState("");
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [faqs, setFaqs] = useState<Faq[]>([]);
  const [seoOverrides, setSeoOverrides] = useState<Partial<Record<SeoKey, string>>>({});
  const [noIndex, setNoIndex] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);
  const noticeRef = useRef<HTMLDivElement>(null);

  const update = useCallback(
    <K extends keyof typeof INITIAL_FORM>(key: K, value: (typeof INITIAL_FORM)[K]) =>
      setForm((prev) => ({ ...prev, [key]: value })),
    []
  );

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch("/api/admin/categories");
        if (!res.ok || !active) return;
        const data = await res.json();
        const list: CategoryOption[] = data.categories || [];
        setCategories(list);
        if (list.length > 0) {
          setForm((prev) => (prev.categoryId ? prev : { ...prev, categoryId: list[0].id }));
        }
      } catch {
        if (active) setNotice({ type: "error", text: "Could not load categories. Refresh the page to try again." });
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (notice) noticeRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [notice]);

  /* ---------- derived values ---------- */

  const stats = useMemo(() => {
    const all = chapters.flatMap((c) => c.lessons.filter((l) => l.title.trim()));
    const timed = all.filter((l) => Number(l.durationMinutes) > 0);
    return {
      count: all.length,
      timedCount: timed.length,
      minutes: timed.reduce((sum, l) => sum + Number(l.durationMinutes), 0),
    };
  }, [chapters]);

  const priceNumber = Number(form.priceUsd) || 0;
  const discountNumber = form.discountPriceUsd === "" ? null : Number(form.discountPriceUsd);
  const sessionCount = stats.count || Number(form.totalLectures) || 1;
  const categoryName = categories.find((c) => c.id === form.categoryId)?.name;
  const levelLabel = LEVELS.find((l) => l.value === form.level)?.label ?? "";
  const durationShown = form.durationLabel.trim() || formatMinutes(stats.minutes);

  const seoInput: SeoInput = useMemo(
    () => ({
      title: form.title,
      slug: form.slug,
      subtitle: form.subtitle,
      description: form.description,
      categoryName,
      levelLabel,
      price: priceNumber,
      discountPrice: discountNumber,
      sessionCount,
      durationLabel: durationShown,
      totalMinutes: stats.minutes,
      imageUrl: form.imageUrl,
      faqCount: faqs.length,
      faqs,
      lessonCount: stats.count,
    }),
    [form, categoryName, levelLabel, priceNumber, discountNumber, sessionCount, durationShown, stats, faqs]
  );

  const generated = useMemo(() => generateSeo(seoInput), [seoInput]);

  const seo: SeoFields = {
    ...generated,
    title: seoOverrides.title ?? generated.title,
    description: seoOverrides.description ?? generated.description,
    imageAlt: seoOverrides.imageAlt ?? generated.imageAlt,
    keywords:
      seoOverrides.keywords !== undefined
        ? seoOverrides.keywords.split(",").map((k) => k.trim()).filter(Boolean)
        : generated.keywords,
  };

  const audit = useMemo(
    () => auditSeo(seoInput, seo, { noIndex, published: form.isPublished }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [seoInput, seoOverrides, noIndex, form.isPublished, generated]
  );
  const jsonLd = useMemo(() => buildJsonLd(seoInput, seo), [seoInput, seoOverrides, generated]); // eslint-disable-line react-hooks/exhaustive-deps

  const setSeo = (key: SeoKey, value: string) => setSeoOverrides((p) => ({ ...p, [key]: value }));
  const resetSeo = (key: SeoKey) =>
    setSeoOverrides((p) => {
      const { [key]: _removed, ...rest } = p;
      return rest;
    });

  const errorCount = audit.issues.filter((i) => i.level === "error").length;
  const warnCount = audit.issues.filter((i) => i.level === "warn").length;
  const scoreTone = audit.score >= 85 ? styles.scoreGood : audit.score >= 60 ? styles.scoreOk : styles.scoreBad;

  /* ---------- handlers ---------- */

  const handleTitleChange = (value: string) =>
    setForm((prev) => ({ ...prev, title: value, slug: toSlug(value) }));

  const handleAddCategory = async () => {
    const name = newCategory.trim();
    if (!name) return;
    try {
      const res = await fetch("/api/admin/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });
      if (!res.ok) throw new Error();
      const data = await res.json();
      setCategories((prev) => [...prev, data.category]);
      update("categoryId", data.category.id);
      setNewCategory("");
      setShowNewCategory(false);
    } catch {
      setNotice({ type: "error", text: "Could not add the category. Try again." });
    }
  };

  const handleUpload = async (file: File) => {
    if (!file.type.startsWith("image/")) {
      setNotice({ type: "error", text: "Please choose an image file." });
      return;
    }
    setUploading(true);
    setNotice(null);
    try {
      const compressed = await compressImage(file);
      const fd = new FormData();
      fd.append("file", compressed);
      fd.append("slot", "THUMBNAIL");
      fd.append("altText", seo.imageAlt || form.title || compressed.name);
      const res = await fetch("/api/admin/media/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        setNotice({ type: "error", text: data.error || "Thumbnail upload failed." });
        return;
      }
      update("imageUrl", data.media.imageUrl);
      setNotice({
        type: "success",
        text: `Thumbnail optimized to ${Math.round(compressed.size / 1024)} KB and uploaded.`,
      });
    } catch {
      setNotice({ type: "error", text: "Thumbnail upload failed. Check your connection and try again." });
    } finally {
      setUploading(false);
    }
  };

  /* Chapters */
  const addChapter = () =>
    setChapters((prev) => [...prev, { id: uid(), title: "", lessons: [newLesson()] }]);
  const removeChapter = (id: number) => setChapters((prev) => prev.filter((c) => c.id !== id));
  const updateChapter = (id: number, patch: Partial<Chapter>) =>
    setChapters((prev) => prev.map((c) => (c.id === id ? { ...c, ...patch } : c)));
  const addLesson = (chapterId: number) =>
    setChapters((prev) =>
      prev.map((c) => (c.id === chapterId ? { ...c, lessons: [...c.lessons, newLesson()] } : c))
    );
  const updateLesson = (chapterId: number, lessonId: number, patch: Partial<Lesson>) =>
    setChapters((prev) =>
      prev.map((c) =>
        c.id === chapterId
          ? { ...c, lessons: c.lessons.map((l) => (l.id === lessonId ? { ...l, ...patch } : l)) }
          : c
      )
    );
  const removeLesson = (chapterId: number, lessonId: number) =>
    setChapters((prev) =>
      prev.map((c) =>
        c.id === chapterId ? { ...c, lessons: c.lessons.filter((l) => l.id !== lessonId) } : c
      )
    );

  /* FAQs */
  const addFaq = () => setFaqs((prev) => [...prev, { id: uid(), question: "", answer: "" }]);
  const removeFaq = (id: number) => setFaqs((prev) => prev.filter((f) => f.id !== id));
  const updateFaq = (id: number, patch: Partial<Faq>) =>
    setFaqs((prev) => prev.map((f) => (f.id === id ? { ...f, ...patch } : f)));

  useEffect(() => {
    if (!courseId) return;
    let active = true;
    fetch(`/api/admin/courses/${courseId}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data?.course) return;
        const c = data.course;
        setForm((prev) => ({
          ...prev,
          title: c.title || "",
          slug: c.slug || "",
          categoryId: c.categoryId || "",
          subtitle: c.subtitle || "",
          description: c.description || "",
          priceUsd: c.priceUsd ? (c.priceUsd / 100).toFixed(2) : "0",
          discountPriceUsd: c.discountPriceUsd ? (c.discountPriceUsd / 100).toFixed(2) : "",
          totalLectures: String(c.sessionCount || 1),
          durationLabel: c.durationLabel || "4 Weeks",
          level: (c.level as Level) || "BEGINNER",
          imageUrl: c.imageUrl || "",
          isPublished: Boolean(c.isPublished),
          benefits: Array.isArray(c.benefits) ? c.benefits.join("\n") : "",
          outcomes: Array.isArray(c.learningObjectives)
            ? c.learningObjectives.join("\n")
            : "",
          audience: Array.isArray(c.whoShouldEnroll)
            ? c.whoShouldEnroll.join("\n")
            : "",
          requirements: Array.isArray(c.requirements) ? c.requirements.join("\n") : "",
        }));
        if (Array.isArray(c.faqs) && c.faqs.length > 0) {
          setFaqs(
            c.faqs.map((f: { question?: string; answer?: string }) => ({
              id: uid(),
              question: f.question || "",
              answer: f.answer || "",
            }))
          );
        }
        setSeoOverrides({
          ...(c.metaTitle ? { title: c.metaTitle } : {}),
          ...(c.metaDescription ? { description: c.metaDescription } : {}),
        });
        setNoIndex(Boolean(c.noIndex));
        if (Array.isArray(c.modules) && c.modules.length > 0) {
          setChapters(
            c.modules.map(
              (m: {
                title?: string;
                weekNumber?: number;
                dayNumber?: number;
                lessons?: Array<{ title?: string; description?: string }>;
              }) => ({
                id: uid(),
                title: m.title || "",
                weekNumber: m.weekNumber || 1,
                dayNumber: m.dayNumber || 1,
                lessons:
                  Array.isArray(m.lessons) && m.lessons.length > 0
                    ? m.lessons.map((l) => ({
                        id: uid(),
                        title: l.title || "",
                        description: l.description || "",
                      }))
                    : [{ id: uid(), title: "", description: "" }],
              })
            )
          );
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [courseId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(null);

    if (discountNumber !== null && discountNumber >= priceNumber) {
      setNotice({ type: "error", text: "Discount price must be lower than the original price." });
      return;
    }
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(form.slug)) {
      setNotice({ type: "error", text: "URL slug can only contain lowercase letters, numbers and hyphens." });
      return;
    }

    setSaving(true);
    try {
      const modules = chapters
        .filter((c) => c.title.trim())
        .map((c) => ({
          title: c.title.trim(),
          lessons: c.lessons
            .filter((l) => l.title.trim())
            .map((l) => ({
              title: l.title.trim(),
              description: l.description.trim(),
              // Empty box = null. Nothing is invented for the student.
              durationMinutes: Number(l.durationMinutes) > 0 ? Math.round(Number(l.durationMinutes)) : null,
            })),
        }));

      const cleanFaqs = faqs
        .filter((f) => f.question.trim())
        .map((f) => ({ question: f.question.trim(), answer: f.answer.trim() }));

      const res = await fetch(
        courseId ? `/api/admin/courses/${courseId}` : "/api/admin/courses",
        {
          method: courseId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: form.title.trim(),
          slug: form.slug,
          categoryId: form.categoryId,
          subtitle: form.subtitle.trim(),
          description: form.description.trim(),
          priceUsd: Math.round(priceNumber * 100),
          discountPriceUsd: discountNumber !== null ? Math.round(discountNumber * 100) : null,
          sessionCount,
          durationLabel: form.durationLabel.trim() || null,
          totalDurationMinutes: stats.minutes > 0 ? stats.minutes : null,
          level: form.level,
          imageUrl: form.imageUrl || PLACEHOLDER_IMAGE,
          isPublished: form.isPublished,
          benefits: toLines(form.benefits),
          learningObjectives: toLines(form.outcomes),
          whoShouldEnroll: toLines(form.audience),
          requirements: toLines(form.requirements),
          modules,
          faqs: cleanFaqs,
          seo: {
            title: seo.title,
            description: seo.description,
            keywords: seo.keywords,
            imageAlt: seo.imageAlt,
            canonicalPath: seo.canonicalPath,
            noIndex,
            jsonLd,
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setNotice({ type: "error", text: data.error || "Failed to create the course." });
        return;
      }
      setForm({ ...INITIAL_FORM, categoryId: form.categoryId });
      setChapters([]);
      setFaqs([]);
      setSeoOverrides({});
      setNoIndex(false);
      setNotice({ type: "success", text: "Course created and saved." });
      onCreated?.();
    } catch {
      setNotice({ type: "error", text: "Could not reach the server. Your entries are still here, try again." });
    } finally {
      setSaving(false);
    }
  };

  const priceLabel = priceNumber > 0 ? `$${(discountNumber ?? priceNumber).toFixed(2)}` : "Free";
  const serpUrl = `${SITE_URL.replace(/^https?:\/\//, "") || "yourdomain.com"}${seo.canonicalPath.replace(/\//g, " › ")}`;

  return (
    <section className={styles.section} aria-labelledby="create-course-heading">
      <Breadcrumb
        items={[
          { label: "Admin", href: "/admin" },
          { label: "Course Management", href: "/admin?tab=courses" },
          { label: "Add Course" },
        ]}
      />
      <div className={styles.intro}>
        <h2 id="create-course-heading" className={styles.heading}>
          {courseId ? "Edit course" : "Create a new course"}
        </h2>
        <p className={styles.introText}>
          Fill in the details. The course card and search listing update as you type.
        </p>
      </div>

      {notice && (
        <div
          ref={noticeRef}
          role={notice.type === "error" ? "alert" : "status"}
          className={`${styles.notice} ${notice.type === "error" ? styles.error : styles.success}`}
        >
          {notice.type === "error" ? <AlertCircle size={18} /> : <CheckCircle2 size={18} />}
          <span className={styles.noticeText}>{notice.text}</span>
          <button
            type="button"
            className={styles.iconBtn}
            onClick={() => setNotice(null)}
            aria-label="Dismiss message"
          >
            <X size={16} />
          </button>
        </div>
      )}

      <div className={styles.layout}>
        <form onSubmit={handleSubmit} className={styles.form} noValidate={false}>
          {/* Basics */}
          <Block
            id="blk-basics"
            icon={<Leaf size={18} />}
            title="Course basics"
            text="The name, address and summary students see first."
          >
            <div className={styles.grid2}>
              <Field id="course-title" label="Course title">
                <input
                  id="course-title"
                  type="text"
                  value={form.title}
                  onChange={(e) => handleTitleChange(e.target.value)}
                  placeholder="Mindful Mornings"
                  required
                  className={styles.input}
                />
              </Field>
              <Field id="course-slug" label="URL slug" hint="Built from the title. Lowercase and hyphens only.">
                <input
                  id="course-slug"
                  type="text"
                  value={form.slug}
                  onChange={(e) => update("slug", toSlug(e.target.value))}
                  required
                  className={styles.input}
                />
              </Field>
            </div>

            <Field id="course-subtitle" label="Short description" hint="Used as the lead of the search description.">
              <input
                id="course-subtitle"
                type="text"
                value={form.subtitle}
                onChange={(e) => update("subtitle", e.target.value)}
                placeholder="A calm, guided start to your day"
                className={styles.input}
              />
            </Field>

            <Field id="course-description" label="Detailed description" hint="Aim for 300+ characters.">
              <textarea
                id="course-description"
                value={form.description}
                onChange={(e) => update("description", e.target.value)}
                required
                rows={5}
                className={styles.input}
              />
            </Field>

            <div className={styles.field}>
              <label htmlFor="course-category" className={styles.label}>
                Category
              </label>
              <div className={styles.inlineRow}>
                <select
                  id="course-category"
                  value={form.categoryId}
                  onChange={(e) => update("categoryId", e.target.value)}
                  required
                  className={styles.input}
                >
                  <option value="">Select a category</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  className={styles.secondaryBtn}
                  onClick={() => setShowNewCategory((v) => !v)}
                  aria-expanded={showNewCategory}
                >
                  <Tag size={16} aria-hidden="true" />
                  <span>New</span>
                </button>
              </div>
              {showNewCategory && (
                <div className={styles.inlineRow}>
                  <input
                    type="text"
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleAddCategory();
                      }
                    }}
                    placeholder="Category name"
                    aria-label="New category name"
                    className={styles.input}
                    autoFocus
                  />
                  <button type="button" onClick={handleAddCategory} className={styles.secondaryBtn}>
                    <Plus size={16} aria-hidden="true" />
                    <span>Add</span>
                  </button>
                </div>
              )}
            </div>
          </Block>

          {/* Pricing */}
          <Block
            id="blk-pricing"
            icon={<Gauge size={18} />}
            title="Pricing and level"
            text="Set the price, length and who the course is for."
          >
            <div className={styles.grid2}>
              <Field id="course-price" label="Original price (USD)" hint="Enter 0 for a free course.">
                <input
                  id="course-price"
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.priceUsd}
                  onChange={(e) => update("priceUsd", e.target.value)}
                  required
                  className={styles.input}
                />
              </Field>
              <Field id="course-discount" label="Discount price (USD)" hint="Optional. Must be lower than the original.">
                <input
                  id="course-discount"
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.discountPriceUsd}
                  onChange={(e) => update("discountPriceUsd", e.target.value)}
                  className={styles.input}
                />
              </Field>
              <Field
                id="course-total-lectures"
                label="Total sessions"
                hint={stats.count > 0 ? `Counted from your curriculum (${stats.count}).` : "Used when no curriculum is added."}
              >
                <input
                  id="course-total-lectures"
                  type="number"
                  min="1"
                  value={stats.count > 0 ? String(stats.count) : form.totalLectures}
                  onChange={(e) => update("totalLectures", e.target.value)}
                  disabled={stats.count > 0}
                  required
                  className={styles.input}
                />
              </Field>
              <Field
                id="course-duration"
                label="Duration label"
                hint={
                  stats.minutes > 0
                    ? `Leave blank to show ${formatMinutes(stats.minutes)} from session times.`
                    : "Optional, for example 6 Weeks. Left empty if blank."
                }
              >
                <input
                  id="course-duration"
                  type="text"
                  value={form.durationLabel}
                  onChange={(e) => update("durationLabel", e.target.value)}
                  placeholder="6 Weeks"
                  className={styles.input}
                />
              </Field>
            </div>
            <div className={styles.field}>
              <span className={styles.label} id="level-label">
                Level
              </span>
              <div className={styles.segmented} role="radiogroup" aria-labelledby="level-label">
                {LEVELS.map((l) => (
                  <button
                    key={l.value}
                    type="button"
                    role="radio"
                    aria-checked={form.level === l.value}
                    className={`${styles.segment} ${form.level === l.value ? styles.segmentActive : ""}`}
                    onClick={() => update("level", l.value)}
                  >
                    {l.label}
                  </button>
                ))}
              </div>
            </div>
          </Block>

          {/* Lists */}
          <Block
            id="blk-lists"
            icon={<ListChecks size={18} />}
            title="What students get"
            text="Write one item per line."
          >
            <div className={styles.grid2}>
              <Field id="course-benefits" label="Benefits">
                <textarea
                  id="course-benefits"
                  value={form.benefits}
                  onChange={(e) => update("benefits", e.target.value)}
                  rows={4}
                  className={styles.input}
                />
              </Field>
              <Field id="course-outcomes" label="What you will learn">
                <textarea
                  id="course-outcomes"
                  value={form.outcomes}
                  onChange={(e) => update("outcomes", e.target.value)}
                  rows={4}
                  className={styles.input}
                />
              </Field>
              <Field id="course-audience" label="Who should enroll">
                <textarea
                  id="course-audience"
                  value={form.audience}
                  onChange={(e) => update("audience", e.target.value)}
                  rows={3}
                  className={styles.input}
                />
              </Field>
              <Field id="course-requirements" label="Requirements">
                <textarea
                  id="course-requirements"
                  value={form.requirements}
                  onChange={(e) => update("requirements", e.target.value)}
                  rows={3}
                  className={styles.input}
                />
              </Field>
            </div>
          </Block>

          {/* Curriculum */}
          <Block
            id="blk-curriculum"
            icon={<Layers size={18} />}
            title="Curriculum"
            text="Group sessions into chapters. Set minutes per session, or leave the box empty."
          >
            {stats.count > 0 && (
              <p className={styles.summaryLine}>
                <Clock size={14} aria-hidden="true" />
                {stats.timedCount === 0
                  ? "No session has a duration yet, so durations will be empty."
                  : `${formatMinutes(stats.minutes)} total across ${stats.timedCount} of ${stats.count} sessions.` +
                  (stats.timedCount < stats.count ? " The rest will be empty." : "")}
              </p>
            )}
            {chapters.length === 0 && (
              <p className={styles.empty}>No chapters yet. Add your first chapter to begin.</p>
            )}
            {chapters.map((chapter, index) => (
              <div key={chapter.id} className={styles.nested}>
                <div className={styles.inlineRow}>
                  <input
                    type="text"
                    value={chapter.title}
                    onChange={(e) => updateChapter(chapter.id, { title: e.target.value })}
                    placeholder={`Chapter ${index + 1} title`}
                    aria-label={`Chapter ${index + 1} title`}
                    className={`${styles.input} ${styles.chapterInput}`}
                  />
                  <button
                    type="button"
                    className={styles.iconBtn}
                    onClick={() => removeChapter(chapter.id)}
                    aria-label={`Remove chapter ${index + 1}`}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
                <ul className={styles.lessonList}>
                  {chapter.lessons.map((lesson, li) => (
                    <li key={lesson.id} className={styles.lessonItem}>
                      <BookOpen size={16} className={styles.lessonIcon} aria-hidden="true" />
                      <div className={styles.lessonBody}>
                        <input
                          type="text"
                          value={lesson.title}
                          onChange={(e) => updateLesson(chapter.id, lesson.id, { title: e.target.value })}
                          placeholder={`Session ${li + 1} title`}
                          aria-label={`Chapter ${index + 1}, session ${li + 1} title`}
                          className={styles.input}
                        />
                        <div className={styles.lessonMeta}>
                          <textarea
                            rows={2}
                            value={lesson.description}
                            onChange={(e) => updateLesson(chapter.id, lesson.id, { description: e.target.value })}
                            placeholder="What happens in this session (optional)"
                            aria-label={`Chapter ${index + 1}, session ${li + 1} description`}
                            className={styles.input}
                          />
                          <div className={styles.minutesBox}>
                            <input
                              type="number"
                              min="1"
                              max="600"
                              step="1"
                              inputMode="numeric"
                              value={lesson.durationMinutes}
                              onChange={(e) =>
                                updateLesson(chapter.id, lesson.id, { durationMinutes: e.target.value })
                              }
                              placeholder="Not set"
                              aria-label={`Chapter ${index + 1}, session ${li + 1} duration in minutes`}
                              className={styles.input}
                            />
                            <span className={styles.minutesUnit}>min</span>
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        className={styles.iconBtn}
                        onClick={() => removeLesson(chapter.id, lesson.id)}
                        aria-label={`Remove session ${li + 1}`}
                      >
                        <X size={16} />
                      </button>
                    </li>
                  ))}
                </ul>
                <button type="button" className={styles.ghostBtn} onClick={() => addLesson(chapter.id)}>
                  <Plus size={16} aria-hidden="true" />
                  <span>Add session</span>
                </button>
              </div>
            ))}
            <button type="button" className={styles.secondaryBtn} onClick={addChapter}>
              <Plus size={16} aria-hidden="true" />
              <span>Add chapter</span>
            </button>
          </Block>

          {/* FAQs */}
          <Block
            id="blk-faq"
            icon={<HelpCircle size={18} />}
            title="Frequently asked questions"
            text="Complete questions are also published as FAQ structured data for search."
          >
            {faqs.length === 0 && (
              <p className={styles.empty}>No questions yet. Add one if students often ask it.</p>
            )}
            {faqs.map((faq, index) => (
              <div key={faq.id} className={styles.nested}>
                <div className={styles.inlineRow}>
                  <input
                    type="text"
                    value={faq.question}
                    onChange={(e) => updateFaq(faq.id, { question: e.target.value })}
                    placeholder="Question"
                    aria-label={`Question ${index + 1}`}
                    className={styles.input}
                  />
                  <button
                    type="button"
                    className={styles.iconBtn}
                    onClick={() => removeFaq(faq.id)}
                    aria-label={`Remove question ${index + 1}`}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
                <textarea
                  value={faq.answer}
                  onChange={(e) => updateFaq(faq.id, { answer: e.target.value })}
                  placeholder="Answer"
                  aria-label={`Answer ${index + 1}`}
                  rows={2}
                  className={styles.input}
                />
              </div>
            ))}
            <button type="button" className={styles.secondaryBtn} onClick={addFaq}>
              <Plus size={16} aria-hidden="true" />
              <span>Add question</span>
            </button>
          </Block>

          {/* Thumbnail + publish */}
          <Block
            id="blk-media"
            icon={<ImagePlus size={18} />}
            title="Thumbnail and visibility"
            text="Images are converted to WebP and uploaded to Google Drive."
          >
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
                if (file) handleUpload(file);
              }}
            >
              {uploading ? <Loader2 size={24} className={styles.spin} /> : <UploadCloud size={24} />}
              <span className={styles.dropTitle}>
                {uploading ? "Optimizing and uploading…" : "Drop an image or browse"}
              </span>
              <span className={styles.hint}>PNG, JPG or WebP. Resized to 1600 px wide. Use a 16:9 image.</span>
              <input
                type="file"
                accept="image/*"
                className={styles.srOnly}
                disabled={uploading}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleUpload(file);
                  e.target.value = "";
                }}
              />
            </label>
            {form.imageUrl && (
              <div className={styles.thumbRow}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={form.imageUrl}
                  alt={seo.imageAlt || "Course thumbnail preview"}
                  width={160}
                  height={90}
                  className={styles.thumb}
                />
                <button type="button" className={styles.ghostBtn} onClick={() => update("imageUrl", "")}>
                  <Trash2 size={16} aria-hidden="true" />
                  <span>Remove</span>
                </button>
              </div>
            )}

            <div className={styles.switchRow}>
              <div>
                <span className={styles.label} id="publish-label">
                  Publish immediately
                </span>
                <p className={styles.hint}>
                  {form.isPublished ? "Students can see this course right away." : "Saved as a draft."}
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={form.isPublished}
                aria-labelledby="publish-label"
                className={`${styles.switch} ${form.isPublished ? styles.switchOn : ""}`}
                onClick={() => update("isPublished", !form.isPublished)}
              >
                <span className={styles.knob} />
              </button>
            </div>
          </Block>

          {/* SEO */}
          <Block
            id="blk-seo"
            icon={<Search size={18} />}
            title="Search appearance (SEO)"
            text="Filled in automatically from the details above. Edit any field to override it."
          >
            <div className={styles.serp} aria-label="Search result preview">
              <p className={styles.serpUrl}>{serpUrl}</p>
              <p className={styles.serpTitle}>{seo.title || "Your meta title appears here"}</p>
              <p className={styles.serpDesc}>{seo.description || "Your meta description appears here."}</p>
            </div>

            <SeoField
              id="seo-title"
              label="Meta title"
              value={seo.title}
              custom={seoOverrides.title !== undefined}
              onChange={(v) => setSeo("title", v)}
              onReset={() => resetSeo("title")}
              counter={LIMITS.title}
            />
            <SeoField
              id="seo-description"
              label="Meta description"
              value={seo.description}
              custom={seoOverrides.description !== undefined}
              onChange={(v) => setSeo("description", v)}
              onReset={() => resetSeo("description")}
              counter={LIMITS.description}
              multiline
            />
            <div className={styles.grid2}>
              <SeoField
                id="seo-keywords"
                label="Keywords"
                value={seoOverrides.keywords ?? generated.keywords.join(", ")}
                custom={seoOverrides.keywords !== undefined}
                onChange={(v) => setSeo("keywords", v)}
                onReset={() => resetSeo("keywords")}
                hint="Comma separated. Used for internal search and tags, Google ignores the keywords tag."
              />
              <SeoField
                id="seo-alt"
                label="Thumbnail alt text"
                value={seo.imageAlt}
                custom={seoOverrides.imageAlt !== undefined}
                onChange={(v) => setSeo("imageAlt", v)}
                onReset={() => resetSeo("imageAlt")}
                hint="Describes the image for screen readers and image search."
              />
            </div>

            <div className={styles.switchRow}>
              <div>
                <span className={styles.label} id="noindex-label">
                  Hide from search engines
                </span>
                <p className={styles.hint}>Adds noindex. Leave off for courses you want found on Google.</p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={noIndex}
                aria-labelledby="noindex-label"
                className={`${styles.switch} ${noIndex ? styles.switchOn : ""}`}
                onClick={() => setNoIndex((v) => !v)}
              >
                <span className={styles.knob} />
              </button>
            </div>

            <ul className={styles.checks} aria-label="SEO checklist">
              {[...audit.issues]
                .sort((a, b) => ({ error: 0, warn: 1, pass: 2 })[a.level] - ({ error: 0, warn: 1, pass: 2 })[b.level])
                .map((issue, i) => (
                  <li
                    key={i}
                    className={`${styles.check} ${issue.level === "error" ? styles.checkError : issue.level === "warn" ? styles.checkWarn : styles.checkPass
                      }`}
                  >
                    {issue.level === "pass" ? (
                      <CheckCircle2 size={16} aria-label="Passed" />
                    ) : issue.level === "warn" ? (
                      <AlertTriangle size={16} aria-label="Warning" />
                    ) : (
                      <AlertCircle size={16} aria-label="Error" />
                    )}
                    <span>{issue.text}</span>
                  </li>
                ))}
            </ul>

            <details className={styles.details}>
              <summary>Structured data (JSON-LD) saved with this course</summary>
              <pre className={styles.code}>{JSON.stringify(jsonLd, null, 2)}</pre>
            </details>
          </Block>

          <div className={styles.actions}>
            <p className={styles.actionsNote} aria-live="polite">
              SEO score <strong>{audit.score}</strong>
              {errorCount > 0 && ` · ${errorCount} error${errorCount > 1 ? "s" : ""}`}
              {warnCount > 0 && ` · ${warnCount} warning${warnCount > 1 ? "s" : ""}`}
            </p>
            <button type="submit" disabled={saving || uploading} className={styles.primaryBtn}>
              {saving ? <Loader2 size={18} className={styles.spin} /> : <Plus size={18} />}
              <span>
                {saving
                  ? courseId
                    ? "Updating…"
                    : "Creating…"
                  : courseId
                    ? "Update course"
                    : "Create course"}
              </span>
            </button>
          </div>
        </form>

        {/* Rail */}
        <aside className={styles.preview} aria-label="Course card preview">
          <p className={styles.previewLabel}>Live preview</p>
          <article className={styles.previewCard}>
            <div className={styles.previewMedia}>
              {form.imageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={form.imageUrl} alt="" className={styles.previewImg} />
              ) : (
                <Leaf size={36} aria-hidden="true" />
              )}
              {!form.isPublished && <span className={styles.draftBadge}>Draft</span>}
            </div>
            <div className={styles.previewBody}>
              {categoryName && <span className={styles.chip}>{categoryName}</span>}
              <h3 className={styles.previewTitle}>{form.title || "Your course title"}</h3>
              <p className={styles.previewText}>{form.subtitle || "A short description will appear here."}</p>
              <div className={styles.previewMeta}>
                <span>
                  <Clock size={14} aria-hidden="true" />
                  {durationShown || "No duration"}
                </span>
                <span>
                  <Gauge size={14} aria-hidden="true" />
                  {levelLabel}
                </span>
                <strong className={styles.price}>{priceLabel}</strong>
              </div>
            </div>
          </article>

          <div className={styles.scoreCard}>
            <div className={styles.scoreHead}>
              <span>SEO score</span>
              <strong className={scoreTone}>{audit.score}/100</strong>
            </div>
            <div className={styles.scoreTrack} role="progressbar" aria-valuenow={audit.score} aria-valuemin={0} aria-valuemax={100} aria-label="SEO score">
              <div className={`${styles.scoreFill} ${scoreTone}`} style={{ width: `${audit.score}%` }} />
            </div>
            <p className={styles.hint}>
              {errorCount === 0 && warnCount === 0
                ? "Nothing to fix."
                : `${errorCount} error${errorCount === 1 ? "" : "s"}, ${warnCount} warning${warnCount === 1 ? "" : "s"}. See Search appearance.`}
            </p>
          </div>
        </aside>
      </div>
    </section>
  );
}