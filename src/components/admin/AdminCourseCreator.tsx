"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertCircle,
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
  Tag,
  Trash2,
  UploadCloud,
  X,
} from "lucide-react";
import Breadcrumb from "@/components/common/Breadcrumb";
import styles from "./AdminCourseCreator.module.css";

type Level = "BEGINNER" | "INTERMEDIATE" | "ADVANCED";

interface CategoryOption {
  id: string;
  name: string;
  slug: string;
}

interface Lesson {
  id: number;
  title: string;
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
  durationLabel: "4 Weeks",
  level: "BEGINNER" as Level,
  imageUrl: "",
  isPublished: true,
  benefits: "",
  outcomes: "",
  audience: "",
  requirements: "",
};

const PLACEHOLDER_IMAGE = "/images/course-placeholder.png";
const LESSON_MINUTES = 15;

let nextId = 1;
const uid = () => nextId++;

const toLines = (text: string) =>
  text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

const toSlug = (value: string) =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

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

function SectionHeader({
  icon,
  title,
  text,
}: {
  icon: React.ReactNode;
  title: string;
  text: string;
}) {
  return (
    <header className={styles.cardHeader}>
      <span className={styles.cardIcon} aria-hidden="true">
        {icon}
      </span>
      <div>
        <h3 className={styles.cardTitle}>{title}</h3>
        <p className={styles.cardText}>{text}</p>
      </div>
    </header>
  );
}

export default function AdminCourseCreator({
  onCreated,
}: {
  onCreated?: () => void;
}) {
  const [form, setForm] = useState(INITIAL_FORM);
  const [categories, setCategories] = useState<CategoryOption[]>([]);
  const [showNewCategory, setShowNewCategory] = useState(false);
  const [newCategory, setNewCategory] = useState("");
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [faqs, setFaqs] = useState<Faq[]>([]);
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
      const res = await fetch("/api/admin/categories");
      if (!res.ok || !active) return;
      const data = await res.json();
      const list: CategoryOption[] = data.categories || [];
      setCategories(list);
      if (list.length > 0) {
        setForm((prev) => (prev.categoryId ? prev : { ...prev, categoryId: list[0].id }));
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (notice) noticeRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [notice]);

  const handleTitleChange = (value: string) =>
    setForm((prev) => ({ ...prev, title: value, slug: toSlug(value) }));

  const handleAddCategory = async () => {
    const name = newCategory.trim();
    if (!name) return;
    const res = await fetch("/api/admin/categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name }),
    });
    if (!res.ok) {
      setNotice({ type: "error", text: "Could not add the category. Try again." });
      return;
    }
    const data = await res.json();
    setCategories((prev) => [...prev, data.category]);
    update("categoryId", data.category.id);
    setNewCategory("");
    setShowNewCategory(false);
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
      fd.append("altText", form.title || compressed.name);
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
    } finally {
      setUploading(false);
    }
  };

  /* Chapters */
  const addChapter = () =>
    setChapters((prev) => [...prev, { id: uid(), title: "", lessons: [{ id: uid(), title: "" }] }]);
  const removeChapter = (id: number) => setChapters((prev) => prev.filter((c) => c.id !== id));
  const updateChapter = (id: number, patch: Partial<Chapter>) =>
    setChapters((prev) => prev.map((c) => (c.id === id ? { ...c, ...patch } : c)));
  const addLesson = (chapterId: number) =>
    setChapters((prev) =>
      prev.map((c) =>
        c.id === chapterId ? { ...c, lessons: [...c.lessons, { id: uid(), title: "" }] } : c
      )
    );
  const updateLesson = (chapterId: number, lessonId: number, title: string) =>
    setChapters((prev) =>
      prev.map((c) =>
        c.id === chapterId
          ? { ...c, lessons: c.lessons.map((l) => (l.id === lessonId ? { ...l, title } : l)) }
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setNotice(null);
    try {
      const modules = chapters
        .filter((c) => c.title.trim())
        .map((c) => ({
          title: c.title.trim(),
          lessons: c.lessons
            .filter((l) => l.title.trim())
            .map((l) => ({ title: l.title.trim(), durationMinutes: LESSON_MINUTES })),
        }));

      const cleanFaqs = faqs
        .filter((f) => f.question.trim())
        .map((f) => ({ question: f.question.trim(), answer: f.answer.trim() }));

      const res = await fetch("/api/admin/courses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: form.title,
          slug: form.slug,
          categoryId: form.categoryId,
          subtitle: form.subtitle,
          description: form.description,
          priceUsd: Math.round(Number(form.priceUsd) * 100),
          discountPriceUsd: form.discountPriceUsd
            ? Math.round(Number(form.discountPriceUsd) * 100)
            : null,
          sessionCount: Number(form.totalLectures) || 1,
          durationLabel: form.durationLabel,
          level: form.level,
          imageUrl: form.imageUrl || PLACEHOLDER_IMAGE,
          isPublished: form.isPublished,
          benefits: toLines(form.benefits),
          learningObjectives: toLines(form.outcomes),
          whoShouldEnroll: toLines(form.audience),
          requirements: toLines(form.requirements),
          modules,
          faqs: cleanFaqs,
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
      setNotice({ type: "success", text: "Course created and saved." });
      onCreated?.();
    } finally {
      setSaving(false);
    }
  };

  const priceNumber = Number(form.priceUsd);
  const priceLabel = priceNumber > 0 ? `$${priceNumber.toFixed(2)}` : "Free";
  const categoryName = categories.find((c) => c.id === form.categoryId)?.name;
  const levelLabel = LEVELS.find((l) => l.value === form.level)?.label;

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
          Create a new course
        </h2>
        <p className={styles.introText}>
          Fill in the details below. Your course card updates as you type.
        </p>
      </div>

      {notice && (
        <div
          ref={noticeRef}
          role={notice.type === "error" ? "alert" : "status"}
          className={notice.type === "error" ? styles.error : styles.success}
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
        <form onSubmit={handleSubmit} className={styles.form}>
          {/* Basics */}
          <fieldset className={styles.card}>
            <SectionHeader
              icon={<Leaf size={18} />}
              title="Course basics"
              text="The name, address and summary students see first."
            />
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
              <Field id="course-slug" label="URL slug" hint="Generated from the title. You can edit it.">
                <input
                  id="course-slug"
                  type="text"
                  value={form.slug}
                  onChange={(e) => update("slug", e.target.value)}
                  required
                  className={styles.input}
                />
              </Field>
            </div>

            <Field id="course-subtitle" label="Short description">
              <input
                id="course-subtitle"
                type="text"
                value={form.subtitle}
                onChange={(e) => update("subtitle", e.target.value)}
                placeholder="A calm, guided start to your day"
                className={styles.input}
              />
            </Field>

            <Field id="course-description" label="Detailed description">
              <textarea
                id="course-description"
                value={form.description}
                onChange={(e) => update("description", e.target.value)}
                required
                rows={4}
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
                  <Tag size={16} />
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
                    <Plus size={16} />
                    <span>Add</span>
                  </button>
                </div>
              )}
            </div>
          </fieldset>

          {/* Pricing */}
          <fieldset className={styles.card}>
            <SectionHeader
              icon={<Gauge size={18} />}
              title="Pricing and level"
              text="Set the price, length and who the course is pitched at."
            />
            <div className={styles.grid2}>
              <Field id="course-price" label="Original Price (USD)" hint="Enter 0 for a free course.">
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
              <Field id="course-discount" label="Discount Price (USD)" hint="Optional sale price.">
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
              <Field id="course-total-lectures" label="Total Sessions">
                <input
                  id="course-total-lectures"
                  type="number"
                  min="1"
                  value={form.totalLectures}
                  onChange={(e) => update("totalLectures", e.target.value)}
                  required
                  className={styles.input}
                />
              </Field>
              <Field id="course-duration" label="Duration">
                <input
                  id="course-duration"
                  type="text"
                  value={form.durationLabel}
                  onChange={(e) => update("durationLabel", e.target.value)}
                  placeholder="6 Weeks"
                  required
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
          </fieldset>

          {/* Lists */}
          <fieldset className={styles.card}>
            <SectionHeader
              icon={<ListChecks size={18} />}
              title="What students get"
              text="Write one item per line."
            />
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
          </fieldset>

          {/* Curriculum */}
          <fieldset className={styles.card}>
            <SectionHeader
              icon={<Layers size={18} />}
              title="Curriculum"
              text={`Group lessons into chapters. Each lesson is set to ${LESSON_MINUTES} minutes.`}
            />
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
                    <li key={lesson.id} className={styles.inlineRow}>
                      <BookOpen size={16} className={styles.lessonIcon} aria-hidden="true" />
                      <input
                        type="text"
                        value={lesson.title}
                        onChange={(e) => updateLesson(chapter.id, lesson.id, e.target.value)}
                        placeholder={`Lesson ${li + 1} title`}
                        aria-label={`Chapter ${index + 1}, lesson ${li + 1} title`}
                        className={styles.input}
                      />
                      <button
                        type="button"
                        className={styles.iconBtn}
                        onClick={() => removeLesson(chapter.id, lesson.id)}
                        aria-label={`Remove lesson ${li + 1}`}
                      >
                        <X size={16} />
                      </button>
                    </li>
                  ))}
                </ul>
                <button type="button" className={styles.ghostBtn} onClick={() => addLesson(chapter.id)}>
                  <Plus size={16} />
                  <span>Add lesson</span>
                </button>
              </div>
            ))}
            <button type="button" className={styles.secondaryBtn} onClick={addChapter}>
              <Plus size={16} />
              <span>Add chapter</span>
            </button>
          </fieldset>

          {/* FAQs */}
          <fieldset className={styles.card}>
            <SectionHeader
              icon={<HelpCircle size={18} />}
              title="Frequently asked questions"
              text="Answer what students usually ask before enrolling."
            />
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
              <Plus size={16} />
              <span>Add question</span>
            </button>
          </fieldset>

          {/* Thumbnail + publish */}
          <fieldset className={styles.card}>
            <SectionHeader
              icon={<ImagePlus size={18} />}
              title="Thumbnail and visibility"
              text="Images are converted to WebP and uploaded to Google Drive."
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
                if (file) handleUpload(file);
              }}
            >
              {uploading ? (
                <Loader2 size={24} className={styles.spin} />
              ) : (
                <UploadCloud size={24} />
              )}
              <span className={styles.dropTitle}>
                {uploading ? "Optimizing and uploading…" : "Drop an image or browse"}
              </span>
              <span className={styles.hint}>PNG, JPG or WebP. Resized to 1600 px wide.</span>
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
                <img src={form.imageUrl} alt="Course thumbnail preview" className={styles.thumb} />
                <button
                  type="button"
                  className={styles.ghostBtn}
                  onClick={() => update("imageUrl", "")}
                >
                  <Trash2 size={16} />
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
          </fieldset>

          <div className={styles.actions}>
            <button type="submit" disabled={saving || uploading} className={styles.primaryBtn}>
              {saving ? <Loader2 size={18} className={styles.spin} /> : <Plus size={18} />}
              <span>{saving ? "Creating…" : "Create course"}</span>
            </button>
          </div>
        </form>

        {/* Live preview */}
        <aside className={styles.preview} aria-label="Course card preview">
          <p className={styles.previewLabel}>Live preview</p>
          <article className={styles.previewCard}>
            <div className={styles.previewMedia}>
              {form.imageUrl ? (
                <img src={form.imageUrl} alt="" className={styles.previewImg} />
              ) : (
                <Leaf size={36} aria-hidden="true" />
              )}
              {!form.isPublished && <span className={styles.draftBadge}>Draft</span>}
            </div>
            <div className={styles.previewBody}>
              {categoryName && <span className={styles.chip}>{categoryName}</span>}
              <h3 className={styles.previewTitle}>{form.title || "Your course title"}</h3>
              <p className={styles.previewText}>
                {form.subtitle || "A short description will appear here."}
              </p>
              <div className={styles.previewMeta}>
                <span>
                  <Clock size={14} aria-hidden="true" />
                  {form.durationLabel || "Duration"}
                </span>
                <span>
                  <Gauge size={14} aria-hidden="true" />
                  {levelLabel}
                </span>
                <strong className={styles.price}>{priceLabel}</strong>
              </div>
            </div>
          </article>
        </aside>
      </div>
    </section>
  );
}