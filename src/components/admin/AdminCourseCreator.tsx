"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  Check,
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
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  Tag,
  Trash2,
  UploadCloud,
  X,
} from "lucide-react";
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
import s from "./AdminCourseCreator.module.css";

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

interface ApiCourse {
  title?: string;
  slug?: string;
  categoryId?: string;
  subtitle?: string;
  description?: string;
  priceUsd?: number;
  discountPriceUsd?: number;
  sessionCount?: number;
  durationLabel?: string;
  level?: Level;
  imageUrl?: string;
  isPublished?: boolean;
  benefits?: string[];
  learningObjectives?: string[];
  whoShouldEnroll?: string[];
  requirements?: string[];
  faqs?: Array<{ question?: string; answer?: string }>;
  metaTitle?: string;
  metaDescription?: string;
  noIndex?: boolean;
  modules?: Array<{
    title?: string;
    lessons?: Array<{ title?: string; description?: string; durationMinutes?: number | null }>;
  }>;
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
const SEVERITY = { error: 0, warn: 1, pass: 2 } as const;

let nextId = 1;
const uid = () => nextId++;
const newLesson = (): Lesson => ({ id: uid(), title: "", description: "", durationMinutes: "" });
const cx = (...names: Array<string | false | undefined>) => names.filter(Boolean).join(" ");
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
      const scale = img.width > 1600 ? 1600 / img.width : 1;
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      const ctx = canvas.getContext("2d");
      if (!ctx) return resolve(file);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      canvas.toBlob(
        (blob) =>
          resolve(blob ? new File([blob], file.name.replace(/\.[^.]+$/, "") + ".webp", { type: "image/webp" }) : file),
        "image/webp",
        0.82,
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(file);
    };
    img.src = url;
  });
}

/* ---------- Scenes ---------- */

const wave = (y: number, amplitude: number) => `M0 ${y} q90 ${-amplitude} 180 0${" t180 0".repeat(15)} V260 H0 Z`;

function SkyScene() {
  return (
    <svg className={cx(s.scene, s.sky)} viewBox="0 0 1440 320" preserveAspectRatio="xMidYMin slice" aria-hidden="true" focusable="false">
      <circle className={s.sunGlow} cx="240" cy="110" r="130" />
      <circle className={s.sunRing} cx="240" cy="110" r="70" />
      <circle className={s.sun} cx="240" cy="110" r="46" />

      <g transform="translate(760 70)">
        <g className={cx(s.cloud, s.driftSlow)}>
          <ellipse className={s.cloudShade} cx="0" cy="14" rx="76" ry="14" />
          <circle className={s.cloudBody} cx="-30" cy="2" r="20" />
          <circle className={s.cloudBody} cx="2" cy="-10" r="27" />
          <circle className={s.cloudBody} cx="36" cy="3" r="19" />
        </g>
      </g>
      <g transform="translate(1160 120)">
        <g className={cx(s.cloud, s.driftFast)}>
          <ellipse className={s.cloudShade} cx="0" cy="12" rx="56" ry="11" />
          <circle className={s.cloudBody} cx="-20" cy="2" r="15" />
          <circle className={s.cloudBody} cx="6" cy="-8" r="21" />
          <circle className={s.cloudBody} cx="30" cy="3" r="14" />
        </g>
      </g>

      <path className={s.mountFar} d="M0 240 L200 140 L340 210 L520 100 L700 220 L880 130 L1060 230 L1240 150 L1440 220 V320 H0 Z" />
      <path className={s.mountNear} d="M0 286 Q260 210 520 258 T1040 246 T1440 262 V320 H0 Z" />

      <g className={s.leaves}>
        {[360, 640, 980, 1260].map((x, index) => (
          <ellipse key={x} className={s.leaf} cx={x} cy="10" rx="7" ry="3.5" transform={`rotate(${index % 2 ? 35 : -35} ${x} 10)`} />
        ))}
      </g>
    </svg>
  );
}

function PondScene() {
  return (
    <svg className={cx(s.scene, s.pond)} viewBox="0 0 1440 260" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">
      <defs>
        <g id="course-lotus">
          {[-52, -26, 0, 26, 52].map((angle) => (
            <ellipse key={angle} className={s.petal} cx="0" cy="-14" rx="7" ry="16" transform={`rotate(${angle})`} />
          ))}
          <circle className={s.lotusHeart} cx="0" cy="-8" r="4" />
        </g>
      </defs>

      <path className={cx(s.wave, s.waveBack)} d={wave(72, 26)} />
      <path className={cx(s.wave, s.waveMid)} d={wave(110, 22)} />
      <path className={cx(s.wave, s.waveFront)} d={wave(152, 18)} />

      <g className={s.ripples}>
        <ellipse cx="420" cy="198" rx="34" ry="8" />
        <ellipse cx="820" cy="214" rx="30" ry="7" />
        <ellipse cx="1100" cy="192" rx="34" ry="8" />
      </g>

      {[
        [240, 178, s.bobA],
        [610, 206, s.bobB],
        [980, 184, s.bobC],
      ].map(([x, y, motion]) => (
        <g key={String(x)} transform={`translate(${x} ${y})`}>
          <g className={cx(s.floater, String(motion))}>
            <ellipse className={s.pad} cx="0" cy="0" rx="38" ry="9" />
            <use href="#course-lotus" y="-2" />
          </g>
        </g>
      ))}

      <g className={s.bamboo}>
        {[40, 74, 1360, 1396].map((x, index) => (
          <g key={x} className={cx(s.stalk, index % 2 ? s.swayB : s.swayA)}>
            <path d={`M${x} 260 V${120 + index * 14}`} />
            <path d={`M${x - 5} 220 h10 M${x - 5} 180 h10 M${x - 5} ${146 + index * 8} h10`} />
          </g>
        ))}
      </g>

      <g className={s.fireflies}>
        <circle cx="330" cy="124" r="3" />
        <circle cx="700" cy="98" r="2.5" />
        <circle cx="900" cy="134" r="3" />
        <circle cx="1180" cy="106" r="2.5" />
      </g>
    </svg>
  );
}

function LotusLoader() {
  return (
    <svg className={s.lotusLoader} viewBox="0 0 100 80" aria-hidden="true" focusable="false">
      <ellipse className={s.loaderPad} cx="50" cy="64" rx="38" ry="9" />
      <g transform="translate(50 62)">
        {[-60, -30, 0, 30, 60].map((angle, index) => (
          <ellipse key={angle} className={cx(s.loaderPetal, index % 2 ? s.petalB : s.petalA)} cx="0" cy="-16" rx="8" ry="20" transform={`rotate(${angle})`} />
        ))}
        <circle className={s.lotusHeart} cx="0" cy="-10" r="5" />
      </g>
    </svg>
  );
}

const RADIUS = 40;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

function ProgressRing({ done, total }: { done: number; total: number }) {
  const length = (done / total) * CIRCUMFERENCE;
  return (
    <svg className={s.ring} viewBox="0 0 100 100" role="img" aria-label={`${done} of ${total} sections complete`}>
      <circle className={s.ringTrack} cx="50" cy="50" r={RADIUS} />
      <circle className={s.ringFill} cx="50" cy="50" r={RADIUS} strokeDasharray={`${length} ${CIRCUMFERENCE - length}`} transform="rotate(-90 50 50)" />
      <text className={s.ringValue} x="50" y="55" textAnchor="middle">{done}/{total}</text>
    </svg>
  );
}

/* ---------- Small building blocks ---------- */

function Field({ id, label, hint, children }: { id: string; label: string; hint?: string; children: ReactNode }) {
  return (
    <div className={s.field}>
      <label htmlFor={id} className={s.label}>{label}</label>
      {children}
      {hint && <p className={s.hint}>{hint}</p>}
    </div>
  );
}

function Block({ id, icon, title, text, children }: { id: string; icon: ReactNode; title: string; text: string; children: ReactNode }) {
  return (
    <section id={id} className={cx(s.glass, s.block)} aria-labelledby={`${id}-title`}>
      <header className={s.blockHeader}>
        <span className={s.blockIcon} aria-hidden="true">{icon}</span>
        <div>
          <h3 id={`${id}-title`} className={s.blockTitle}>{title}</h3>
          <p className={s.blockText}>{text}</p>
        </div>
      </header>
      {children}
    </section>
  );
}

function Counter({ value, min, max }: { value: number; min: number; max: number }) {
  const tone = value === 0 || value > max ? s.counterBad : value < min ? s.counterWarn : s.counterOk;
  return <span className={cx(s.counter, tone)}>{value}/{max}</span>;
}

function SeoField({
  id, label, value, custom, onChange, onReset, multiline, counter, hint,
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
    <div className={s.field}>
      <div className={s.labelRow}>
        <label htmlFor={id} className={s.label}>{label}</label>
        <span className={s.labelTools}>
          {counter && <Counter value={value.length} min={counter.min} max={counter.max} />}
          <span className={custom ? s.badgeCustom : s.badgeAuto}>{custom ? "Edited" : "Auto"}</span>
          {custom && (
            <button type="button" className={s.linkBtn} onClick={onReset}>
              <RotateCcw size={12} aria-hidden="true" /> Reset
            </button>
          )}
        </span>
      </div>
      {multiline ? (
        <textarea id={id} rows={3} value={value} onChange={(e) => onChange(e.target.value)} className={s.input} />
      ) : (
        <input id={id} type="text" value={value} onChange={(e) => onChange(e.target.value)} className={s.input} />
      )}
      {hint && <p className={s.hint}>{hint}</p>}
    </div>
  );
}

/* ---------- Main component ---------- */

export default function AdminCourseCreator({
  courseId,
  onCreated,
  onBack,
}: {
  courseId?: string | null;
  onCreated?: () => void;
  /** Return to the previous dashboard view (for example the course list). */
  onBack?: () => void;
}) {
  const router = useRouter();
  const [form, setForm] = useState(INITIAL_FORM);
  const [categories, setCategories] = useState<CategoryOption[]>([]);
  const [showNewCategory, setShowNewCategory] = useState(false);
  const [newCategory, setNewCategory] = useState("");
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [faqs, setFaqs] = useState<Faq[]>([]);
  const [seoOverrides, setSeoOverrides] = useState<Partial<Record<SeoKey, string>>>({});
  const [noIndex, setNoIndex] = useState(false);
  const [loading, setLoading] = useState(Boolean(courseId));
  const [loadFailed, setLoadFailed] = useState(false);
  const [reload, setReload] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);
  const noticeRef = useRef<HTMLDivElement>(null);

  const update = <K extends keyof typeof INITIAL_FORM>(key: K, value: (typeof INITIAL_FORM)[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  /* ---------- Back: stay inside the dashboard ---------- */

  const leave = useCallback(() => {
    if (onBack) {
      onBack();
      return;
    }
    router.push("/admin?tab=courses");
  }, [onBack, router]);

  useEffect(() => {
    // One history entry for this editor, so the browser Back button closes it instead of leaving the dashboard.
    if (!window.history.state?.courseEditor) window.history.pushState({ ...window.history.state, courseEditor: true }, "");
    window.addEventListener("popstate", leave);
    return () => window.removeEventListener("popstate", leave);
  }, [leave]);

  const goBack = () => (window.history.state?.courseEditor ? window.history.back() : leave());

  /* ---------- Data loading ---------- */

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch("/api/admin/categories");
        if (!res.ok || !active) return;
        const list: CategoryOption[] = (await res.json()).categories || [];
        setCategories(list);
        if (list.length > 0) setForm((prev) => (prev.categoryId ? prev : { ...prev, categoryId: list[0].id }));
      } catch {
        if (active) setNotice({ type: "error", text: "Could not load categories. Refresh the page to try again." });
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!courseId) return;
    let active = true;
    setLoading(true);
    setLoadFailed(false);
    (async () => {
      try {
        const res = await fetch(`/api/admin/courses/${courseId}`);
        const data = res.ok ? await res.json() : null;
        const c: ApiCourse | undefined = data?.course;
        if (!active) return;
        if (!c) throw new Error();

        setForm((prev) => ({
          ...prev,
          title: c.title || "",
          slug: c.slug || "",
          categoryId: c.categoryId || prev.categoryId,
          subtitle: c.subtitle || "",
          description: c.description || "",
          priceUsd: c.priceUsd ? (c.priceUsd / 100).toFixed(2) : "0",
          discountPriceUsd: c.discountPriceUsd ? (c.discountPriceUsd / 100).toFixed(2) : "",
          totalLectures: String(c.sessionCount || 1),
          durationLabel: c.durationLabel || "",
          level: c.level || "BEGINNER",
          imageUrl: c.imageUrl || "",
          isPublished: Boolean(c.isPublished),
          benefits: (c.benefits ?? []).join("\n"),
          outcomes: (c.learningObjectives ?? []).join("\n"),
          audience: (c.whoShouldEnroll ?? []).join("\n"),
          requirements: (c.requirements ?? []).join("\n"),
        }));
        setFaqs((c.faqs ?? []).map((f) => ({ id: uid(), question: f.question || "", answer: f.answer || "" })));
        setSeoOverrides({
          ...(c.metaTitle ? { title: c.metaTitle } : {}),
          ...(c.metaDescription ? { description: c.metaDescription } : {}),
        });
        setNoIndex(Boolean(c.noIndex));
        setChapters(
          (c.modules ?? []).map((m) => ({
            id: uid(),
            title: m.title || "",
            lessons: m.lessons?.length
              ? m.lessons.map((l) => ({
                  id: uid(),
                  title: l.title || "",
                  description: l.description || "",
                  durationMinutes: l.durationMinutes ? String(l.durationMinutes) : "",
                }))
              : [newLesson()],
          })),
        );
      } catch {
        if (active) {
          setLoadFailed(true);
          setNotice({ type: "error", text: "Could not load this course. Check your connection and try again." });
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [courseId, reload]);

  useEffect(() => {
    if (notice) noticeRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [notice]);

  /* ---------- Derived values ---------- */

  const stats = useMemo(() => {
    const all = chapters.flatMap((c) => c.lessons.filter((l) => l.title.trim()));
    const timed = all.filter((l) => Number(l.durationMinutes) > 0);
    return { count: all.length, timedCount: timed.length, minutes: timed.reduce((sum, l) => sum + Number(l.durationMinutes), 0) };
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
    [form, categoryName, levelLabel, priceNumber, discountNumber, sessionCount, durationShown, stats, faqs],
  );

  const generated = useMemo(() => generateSeo(seoInput), [seoInput]);

  const seo: SeoFields = useMemo(
    () => ({
      ...generated,
      title: seoOverrides.title ?? generated.title,
      description: seoOverrides.description ?? generated.description,
      imageAlt: seoOverrides.imageAlt ?? generated.imageAlt,
      keywords:
        seoOverrides.keywords !== undefined
          ? seoOverrides.keywords.split(",").map((k) => k.trim()).filter(Boolean)
          : generated.keywords,
    }),
    [generated, seoOverrides],
  );

  const audit = useMemo(() => auditSeo(seoInput, seo, { noIndex, published: form.isPublished }), [seoInput, seo, noIndex, form.isPublished]);
  const jsonLd = useMemo(() => buildJsonLd(seoInput, seo), [seoInput, seo]);

  const setSeo = (key: SeoKey, value: string) => setSeoOverrides((p) => ({ ...p, [key]: value }));
  const resetSeo = (key: SeoKey) =>
    setSeoOverrides((p) => {
      const { [key]: _removed, ...rest } = p;
      return rest;
    });

  const errorCount = audit.issues.filter((i) => i.level === "error").length;
  const warnCount = audit.issues.filter((i) => i.level === "warn").length;
  const scoreTone = audit.score >= 85 ? s.scoreGood : audit.score >= 60 ? s.scoreOk : s.scoreBad;

  const steps = [
    { id: "blk-basics", label: "Basics", icon: Leaf, done: Boolean(form.title.trim() && form.description.trim() && form.categoryId) },
    { id: "blk-pricing", label: "Pricing", icon: Gauge, done: discountNumber === null || discountNumber < priceNumber },
    { id: "blk-lists", label: "Details", icon: ListChecks, done: toLines(form.benefits).length > 0 && toLines(form.outcomes).length > 0 },
    { id: "blk-curriculum", label: "Curriculum", icon: Layers, done: stats.count > 0 },
    { id: "blk-faq", label: "FAQ", icon: HelpCircle, done: faqs.some((f) => f.question.trim() && f.answer.trim()) },
    { id: "blk-media", label: "Thumbnail", icon: ImagePlus, done: Boolean(form.imageUrl) },
    { id: "blk-seo", label: "SEO", icon: Search, done: errorCount === 0 },
  ];
  const doneCount = steps.filter((step) => step.done).length;
  const goTo = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });

  /* ---------- Handlers ---------- */

  // An existing course keeps its URL; only new courses follow the title.
  const handleTitleChange = (value: string) =>
    setForm((prev) => ({ ...prev, title: value, slug: courseId ? prev.slug : toSlug(value) }));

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
      const { category } = await res.json();
      setCategories((prev) => [...prev, category]);
      update("categoryId", category.id);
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
      setNotice({ type: "success", text: `Thumbnail optimized to ${Math.round(compressed.size / 1024)} KB and uploaded.` });
    } catch {
      setNotice({ type: "error", text: "Thumbnail upload failed. Check your connection and try again." });
    } finally {
      setUploading(false);
    }
  };

  const addChapter = () => setChapters((prev) => [...prev, { id: uid(), title: "", lessons: [newLesson()] }]);
  const removeChapter = (id: number) => setChapters((prev) => prev.filter((c) => c.id !== id));
  const updateChapter = (id: number, patch: Partial<Chapter>) =>
    setChapters((prev) => prev.map((c) => (c.id === id ? { ...c, ...patch } : c)));
  const addLesson = (chapterId: number) =>
    setChapters((prev) => prev.map((c) => (c.id === chapterId ? { ...c, lessons: [...c.lessons, newLesson()] } : c)));
  const updateLesson = (chapterId: number, lessonId: number, patch: Partial<Lesson>) =>
    setChapters((prev) =>
      prev.map((c) =>
        c.id === chapterId ? { ...c, lessons: c.lessons.map((l) => (l.id === lessonId ? { ...l, ...patch } : l)) } : c,
      ),
    );
  const removeLesson = (chapterId: number, lessonId: number) =>
    setChapters((prev) =>
      prev.map((c) => (c.id === chapterId ? { ...c, lessons: c.lessons.filter((l) => l.id !== lessonId) } : c)),
    );

  const addFaq = () => setFaqs((prev) => [...prev, { id: uid(), question: "", answer: "" }]);
  const removeFaq = (id: number) => setFaqs((prev) => prev.filter((f) => f.id !== id));
  const updateFaq = (id: number, patch: Partial<Faq>) =>
    setFaqs((prev) => prev.map((f) => (f.id === id ? { ...f, ...patch } : f)));

  const handleSubmit = async (e: FormEvent) => {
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

      const res = await fetch(courseId ? `/api/admin/courses/${courseId}` : "/api/admin/courses", {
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
          faqs: faqs.filter((f) => f.question.trim()).map((f) => ({ question: f.question.trim(), answer: f.answer.trim() })),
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
        setNotice({ type: "error", text: data.error || `Failed to ${courseId ? "update" : "create"} the course.` });
        return;
      }
      if (!courseId) {
        setForm({ ...INITIAL_FORM, categoryId: form.categoryId });
        setChapters([]);
        setFaqs([]);
        setSeoOverrides({});
        setNoIndex(false);
      }
      setNotice({ type: "success", text: courseId ? "Course updated." : "Course created and saved." });
      onCreated?.();
    } catch {
      setNotice({ type: "error", text: "Could not reach the server. Your entries are still here, try again." });
    } finally {
      setSaving(false);
    }
  };

  const priceLabel = priceNumber > 0 ? `$${(discountNumber ?? priceNumber).toFixed(2)}` : "Free";
  const serpUrl = `${SITE_URL.replace(/^https?:\/\//, "") || "yourdomain.com"}${seo.canonicalPath.replace(/\//g, " › ")}`;
  const busy = saving || uploading;

  return (
    <section className={s.shell} aria-labelledby="course-heading" aria-busy={loading}>
      <SkyScene />
      <PondScene />

      <div className={s.content}>
        <header className={cx(s.glass, s.header)}>
          <button type="button" className={s.backBtn} onClick={goBack}>
            <ArrowLeft size={16} aria-hidden="true" />
            <span>Courses</span>
          </button>
          <div className={s.heading}>
            <span className={s.headingIcon}><Leaf size={22} aria-hidden="true" /></span>
            <div>
              <h2 id="course-heading">{courseId ? "Edit course" : "Create a new course"}</h2>
              <p>Fill in the details. The course card and search listing update as you type.</p>
            </div>
          </div>
        </header>

        {notice && (
          <div ref={noticeRef} role={notice.type === "error" ? "alert" : "status"} className={cx(s.notice, notice.type === "error" ? s.error : s.success)}>
            {notice.type === "error" ? <AlertCircle size={18} aria-hidden="true" /> : <CheckCircle2 size={18} aria-hidden="true" />}
            <span className={s.noticeText}>{notice.text}</span>
            <button type="button" className={s.iconBtn} onClick={() => setNotice(null)} aria-label="Dismiss message">
              <X size={16} aria-hidden="true" />
            </button>
          </div>
        )}

        {loading ? (
          <div className={cx(s.glass, s.loader)} role="status" aria-live="polite">
            <LotusLoader />
            <p className={s.loaderTitle}>Opening your course…</p>
            <p className={s.hint}>Loading the details, curriculum and search settings.</p>
            <div className={s.skeletons} aria-hidden="true">
              <span className={s.skeleton} />
              <span className={cx(s.skeleton, s.skeletonShort)} />
              <span className={s.skeleton} />
            </div>
          </div>
        ) : loadFailed ? (
          <div className={cx(s.glass, s.loader)}>
            <AlertCircle size={32} className={s.failIcon} aria-hidden="true" />
            <p className={s.loaderTitle}>This course did not open</p>
            <p className={s.hint}>The form stays closed so nothing is overwritten.</p>
            <div className={s.failActions}>
              <button type="button" className={s.primaryBtn} onClick={() => setReload((n) => n + 1)}>
                <RefreshCw size={16} aria-hidden="true" /> <span>Try again</span>
              </button>
              <button type="button" className={s.secondaryBtn} onClick={goBack}>Back to courses</button>
            </div>
          </div>
        ) : (
          <>
            <nav className={cx(s.glass, s.stepNav)} aria-label="Form sections">
              {steps.map(({ id, label, icon: Icon, done }) => (
                <button key={id} type="button" className={cx(s.step, done && s.stepDone)} onClick={() => goTo(id)}>
                  {done ? <Check size={14} aria-hidden="true" /> : <Icon size={14} aria-hidden="true" />}
                  {label}
                </button>
              ))}
            </nav>

            <div className={s.layout}>
              <form onSubmit={handleSubmit} className={s.form}>
                <Block id="blk-basics" icon={<Leaf size={18} />} title="Course basics" text="The name, address and summary students see first.">
                  <div className={s.grid2}>
                    <Field id="course-title" label="Course title">
                      <input id="course-title" type="text" value={form.title} onChange={(e) => handleTitleChange(e.target.value)} placeholder="Mindful Mornings" required className={s.input} />
                    </Field>
                    <Field id="course-slug" label="URL slug" hint={courseId ? "Keep this as is so existing links keep working." : "Built from the title. Lowercase and hyphens only."}>
                      <input id="course-slug" type="text" value={form.slug} onChange={(e) => update("slug", toSlug(e.target.value))} required className={s.input} />
                    </Field>
                  </div>

                  <Field id="course-subtitle" label="Short description" hint="Used as the lead of the search description.">
                    <input id="course-subtitle" type="text" value={form.subtitle} onChange={(e) => update("subtitle", e.target.value)} placeholder="A calm, guided start to your day" className={s.input} />
                  </Field>

                  <Field id="course-description" label="Detailed description" hint="Aim for 300+ characters.">
                    <textarea id="course-description" value={form.description} onChange={(e) => update("description", e.target.value)} required rows={5} className={s.input} />
                  </Field>

                  <div className={s.field}>
                    <label htmlFor="course-category" className={s.label}>Category</label>
                    <div className={s.inlineRow}>
                      <select id="course-category" value={form.categoryId} onChange={(e) => update("categoryId", e.target.value)} required className={s.input}>
                        <option value="">Select a category</option>
                        {categories.map((c) => (
                          <option key={c.id} value={c.id}>{c.name}</option>
                        ))}
                      </select>
                      <button type="button" className={s.secondaryBtn} onClick={() => setShowNewCategory((v) => !v)} aria-expanded={showNewCategory}>
                        <Tag size={16} aria-hidden="true" /> <span>New</span>
                      </button>
                    </div>
                    {showNewCategory && (
                      <div className={s.inlineRow}>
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
                          className={s.input}
                          autoFocus
                        />
                        <button type="button" onClick={handleAddCategory} className={s.secondaryBtn}>
                          <Plus size={16} aria-hidden="true" /> <span>Add</span>
                        </button>
                      </div>
                    )}
                  </div>
                </Block>

                <Block id="blk-pricing" icon={<Gauge size={18} />} title="Pricing and level" text="Set the price, length and who the course is for.">
                  <div className={s.grid2}>
                    <Field id="course-price" label="Original price (USD)" hint="Enter 0 for a free course.">
                      <input id="course-price" type="number" min="0" step="0.01" value={form.priceUsd} onChange={(e) => update("priceUsd", e.target.value)} required className={s.input} />
                    </Field>
                    <Field id="course-discount" label="Discount price (USD)" hint="Optional. Must be lower than the original.">
                      <input id="course-discount" type="number" min="0" step="0.01" value={form.discountPriceUsd} onChange={(e) => update("discountPriceUsd", e.target.value)} className={s.input} />
                    </Field>
                    <Field id="course-total-lectures" label="Total sessions" hint={stats.count > 0 ? `Counted from your curriculum (${stats.count}).` : "Used when no curriculum is added."}>
                      <input id="course-total-lectures" type="number" min="1" value={stats.count > 0 ? String(stats.count) : form.totalLectures} onChange={(e) => update("totalLectures", e.target.value)} disabled={stats.count > 0} required className={s.input} />
                    </Field>
                    <Field id="course-duration" label="Duration label" hint={stats.minutes > 0 ? `Leave blank to show ${formatMinutes(stats.minutes)} from session times.` : "Optional, for example 6 Weeks. Left empty if blank."}>
                      <input id="course-duration" type="text" value={form.durationLabel} onChange={(e) => update("durationLabel", e.target.value)} placeholder="6 Weeks" className={s.input} />
                    </Field>
                  </div>
                  <div className={s.field}>
                    <span className={s.label} id="level-label">Level</span>
                    <div className={s.segmented} role="radiogroup" aria-labelledby="level-label">
                      {LEVELS.map((l) => (
                        <button key={l.value} type="button" role="radio" aria-checked={form.level === l.value} className={cx(s.segment, form.level === l.value && s.segmentActive)} onClick={() => update("level", l.value)}>
                          {l.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </Block>

                <Block id="blk-lists" icon={<ListChecks size={18} />} title="What students get" text="Write one item per line.">
                  <div className={s.grid2}>
                    <Field id="course-benefits" label="Benefits">
                      <textarea id="course-benefits" value={form.benefits} onChange={(e) => update("benefits", e.target.value)} rows={4} className={s.input} />
                    </Field>
                    <Field id="course-outcomes" label="What you will learn">
                      <textarea id="course-outcomes" value={form.outcomes} onChange={(e) => update("outcomes", e.target.value)} rows={4} className={s.input} />
                    </Field>
                    <Field id="course-audience" label="Who should enroll">
                      <textarea id="course-audience" value={form.audience} onChange={(e) => update("audience", e.target.value)} rows={3} className={s.input} />
                    </Field>
                    <Field id="course-requirements" label="Requirements">
                      <textarea id="course-requirements" value={form.requirements} onChange={(e) => update("requirements", e.target.value)} rows={3} className={s.input} />
                    </Field>
                  </div>
                </Block>

                <Block id="blk-curriculum" icon={<Layers size={18} />} title="Curriculum" text="Group sessions into chapters. Set minutes per session, or leave the box empty.">
                  {stats.count > 0 && (
                    <p className={s.summaryLine}>
                      <Clock size={14} aria-hidden="true" />
                      {stats.timedCount === 0
                        ? "No session has a duration yet, so durations will be empty."
                        : `${formatMinutes(stats.minutes)} total across ${stats.timedCount} of ${stats.count} sessions.${stats.timedCount < stats.count ? " The rest will be empty." : ""}`}
                    </p>
                  )}
                  {chapters.length === 0 && <p className={s.empty}>No chapters yet. Add your first chapter to begin.</p>}
                  {chapters.map((chapter, index) => (
                    <div key={chapter.id} className={s.nested}>
                      <div className={s.inlineRow}>
                        <input type="text" value={chapter.title} onChange={(e) => updateChapter(chapter.id, { title: e.target.value })} placeholder={`Chapter ${index + 1} title`} aria-label={`Chapter ${index + 1} title`} className={cx(s.input, s.chapterInput)} />
                        <button type="button" className={s.iconBtn} onClick={() => removeChapter(chapter.id)} aria-label={`Remove chapter ${index + 1}`}>
                          <Trash2 size={16} aria-hidden="true" />
                        </button>
                      </div>
                      <ul className={s.lessonList}>
                        {chapter.lessons.map((lesson, li) => (
                          <li key={lesson.id} className={s.lessonItem}>
                            <BookOpen size={16} className={s.lessonIcon} aria-hidden="true" />
                            <div className={s.lessonBody}>
                              <input type="text" value={lesson.title} onChange={(e) => updateLesson(chapter.id, lesson.id, { title: e.target.value })} placeholder={`Session ${li + 1} title`} aria-label={`Chapter ${index + 1}, session ${li + 1} title`} className={s.input} />
                              <div className={s.lessonMeta}>
                                <textarea rows={2} value={lesson.description} onChange={(e) => updateLesson(chapter.id, lesson.id, { description: e.target.value })} placeholder="What happens in this session (optional)" aria-label={`Chapter ${index + 1}, session ${li + 1} description`} className={s.input} />
                                <div className={s.minutesBox}>
                                  <input type="number" min="1" max="600" step="1" inputMode="numeric" value={lesson.durationMinutes} onChange={(e) => updateLesson(chapter.id, lesson.id, { durationMinutes: e.target.value })} placeholder="Not set" aria-label={`Chapter ${index + 1}, session ${li + 1} duration in minutes`} className={s.input} />
                                  <span className={s.minutesUnit}>min</span>
                                </div>
                              </div>
                            </div>
                            <button type="button" className={s.iconBtn} onClick={() => removeLesson(chapter.id, lesson.id)} aria-label={`Remove session ${li + 1}`}>
                              <X size={16} aria-hidden="true" />
                            </button>
                          </li>
                        ))}
                      </ul>
                      <button type="button" className={s.ghostBtn} onClick={() => addLesson(chapter.id)}>
                        <Plus size={16} aria-hidden="true" /> <span>Add session</span>
                      </button>
                    </div>
                  ))}
                  <button type="button" className={s.secondaryBtn} onClick={addChapter}>
                    <Plus size={16} aria-hidden="true" /> <span>Add chapter</span>
                  </button>
                </Block>

                <Block id="blk-faq" icon={<HelpCircle size={18} />} title="Frequently asked questions" text="Complete questions are also published as FAQ structured data for search.">
                  {faqs.length === 0 && <p className={s.empty}>No questions yet. Add one if students often ask it.</p>}
                  {faqs.map((faq, index) => (
                    <div key={faq.id} className={s.nested}>
                      <div className={s.inlineRow}>
                        <input type="text" value={faq.question} onChange={(e) => updateFaq(faq.id, { question: e.target.value })} placeholder="Question" aria-label={`Question ${index + 1}`} className={s.input} />
                        <button type="button" className={s.iconBtn} onClick={() => removeFaq(faq.id)} aria-label={`Remove question ${index + 1}`}>
                          <Trash2 size={16} aria-hidden="true" />
                        </button>
                      </div>
                      <textarea value={faq.answer} onChange={(e) => updateFaq(faq.id, { answer: e.target.value })} placeholder="Answer" aria-label={`Answer ${index + 1}`} rows={2} className={s.input} />
                    </div>
                  ))}
                  <button type="button" className={s.secondaryBtn} onClick={addFaq}>
                    <Plus size={16} aria-hidden="true" /> <span>Add question</span>
                  </button>
                </Block>

                <Block id="blk-media" icon={<ImagePlus size={18} />} title="Thumbnail and visibility" text="Images are converted to WebP and uploaded to Google Drive.">
                  <label
                    className={cx(s.dropzone, dragging && s.dropzoneActive)}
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
                    {uploading ? <Loader2 size={24} className={s.spin} aria-hidden="true" /> : <UploadCloud size={24} aria-hidden="true" />}
                    <span className={s.dropTitle}>{uploading ? "Optimizing and uploading…" : "Drop an image or browse"}</span>
                    <span className={s.hint}>PNG, JPG or WebP. Resized to 1600 px wide. Use a 16:9 image.</span>
                    <input
                      type="file"
                      accept="image/*"
                      className={s.srOnly}
                      disabled={uploading}
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleUpload(file);
                        e.target.value = "";
                      }}
                    />
                  </label>
                  {form.imageUrl && (
                    <div className={s.thumbRow}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={form.imageUrl} alt={seo.imageAlt || "Course thumbnail preview"} width={160} height={90} className={s.thumb} />
                      <button type="button" className={s.ghostBtn} onClick={() => update("imageUrl", "")}>
                        <Trash2 size={16} aria-hidden="true" /> <span>Remove</span>
                      </button>
                    </div>
                  )}

                  <div className={s.switchRow}>
                    <div>
                      <span className={s.label} id="publish-label">Publish immediately</span>
                      <p className={s.hint}>{form.isPublished ? "Students can see this course right away." : "Saved as a draft."}</p>
                    </div>
                    <button type="button" role="switch" aria-checked={form.isPublished} aria-labelledby="publish-label" className={cx(s.switch, form.isPublished && s.switchOn)} onClick={() => update("isPublished", !form.isPublished)}>
                      <span className={s.knob} />
                    </button>
                  </div>
                </Block>

                <Block id="blk-seo" icon={<Search size={18} />} title="Search appearance (SEO)" text="Filled in automatically from the details above. Edit any field to override it.">
                  <div className={s.serp} aria-label="Search result preview">
                    <p className={s.serpUrl}>{serpUrl}</p>
                    <p className={s.serpTitle}>{seo.title || "Your meta title appears here"}</p>
                    <p className={s.serpDesc}>{seo.description || "Your meta description appears here."}</p>
                  </div>

                  <SeoField id="seo-title" label="Meta title" value={seo.title} custom={seoOverrides.title !== undefined} onChange={(v) => setSeo("title", v)} onReset={() => resetSeo("title")} counter={LIMITS.title} />
                  <SeoField id="seo-description" label="Meta description" value={seo.description} custom={seoOverrides.description !== undefined} onChange={(v) => setSeo("description", v)} onReset={() => resetSeo("description")} counter={LIMITS.description} multiline />
                  <div className={s.grid2}>
                    <SeoField id="seo-keywords" label="Keywords" value={seoOverrides.keywords ?? generated.keywords.join(", ")} custom={seoOverrides.keywords !== undefined} onChange={(v) => setSeo("keywords", v)} onReset={() => resetSeo("keywords")} hint="Comma separated. Used for internal search and tags, Google ignores the keywords tag." />
                    <SeoField id="seo-alt" label="Thumbnail alt text" value={seo.imageAlt} custom={seoOverrides.imageAlt !== undefined} onChange={(v) => setSeo("imageAlt", v)} onReset={() => resetSeo("imageAlt")} hint="Describes the image for screen readers and image search." />
                  </div>

                  <div className={s.switchRow}>
                    <div>
                      <span className={s.label} id="noindex-label">Hide from search engines</span>
                      <p className={s.hint}>Adds noindex. Leave off for courses you want found on Google.</p>
                    </div>
                    <button type="button" role="switch" aria-checked={noIndex} aria-labelledby="noindex-label" className={cx(s.switch, noIndex && s.switchOn)} onClick={() => setNoIndex((v) => !v)}>
                      <span className={s.knob} />
                    </button>
                  </div>

                  <ul className={s.checks} aria-label="SEO checklist">
                    {[...audit.issues]
                      .sort((a, b) => SEVERITY[a.level] - SEVERITY[b.level])
                      .map((issue, i) => (
                        <li key={i} className={cx(s.check, issue.level === "error" ? s.checkError : issue.level === "warn" ? s.checkWarn : s.checkPass)}>
                          {issue.level === "pass" ? <CheckCircle2 size={16} aria-label="Passed" /> : issue.level === "warn" ? <AlertTriangle size={16} aria-label="Warning" /> : <AlertCircle size={16} aria-label="Error" />}
                          <span>{issue.text}</span>
                        </li>
                      ))}
                  </ul>

                  <details className={s.details}>
                    <summary>Structured data (JSON-LD) saved with this course</summary>
                    <pre className={s.code}>{JSON.stringify(jsonLd, null, 2)}</pre>
                  </details>
                </Block>

                <div className={cx(s.glass, s.actions)}>
                  <p className={s.actionsNote} aria-live="polite">
                    SEO score <strong>{audit.score}</strong>
                    {errorCount > 0 && ` · ${errorCount} error${errorCount > 1 ? "s" : ""}`}
                    {warnCount > 0 && ` · ${warnCount} warning${warnCount > 1 ? "s" : ""}`}
                  </p>
                  <button type="button" className={s.secondaryBtn} onClick={goBack} disabled={saving}>
                    Cancel
                  </button>
                  <button type="submit" disabled={busy} className={s.primaryBtn}>
                    {saving ? <Loader2 size={18} className={s.spin} aria-hidden="true" /> : courseId ? <Save size={18} aria-hidden="true" /> : <Plus size={18} aria-hidden="true" />}
                    <span>{saving ? (courseId ? "Updating…" : "Creating…") : courseId ? "Update course" : "Create course"}</span>
                  </button>
                </div>
              </form>

              <aside className={s.rail} aria-label="Course preview and progress">
                <article className={cx(s.glass, s.previewCard)}>
                  <div className={s.previewMedia}>
                    {form.imageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={form.imageUrl} alt="" className={s.previewImg} />
                    ) : (
                      <Leaf size={36} aria-hidden="true" />
                    )}
                    {!form.isPublished && <span className={s.draftBadge}>Draft</span>}
                  </div>
                  <div className={s.previewBody}>
                    {categoryName && <span className={s.chip}>{categoryName}</span>}
                    <h3 className={s.previewTitle}>{form.title || "Your course title"}</h3>
                    <p className={s.previewText}>{form.subtitle || "A short description will appear here."}</p>
                    <div className={s.previewMeta}>
                      <span><Clock size={14} aria-hidden="true" /> {durationShown || "No duration"}</span>
                      <span><Gauge size={14} aria-hidden="true" /> {levelLabel}</span>
                      <strong className={s.price}>{priceLabel}</strong>
                    </div>
                  </div>
                </article>

                <div className={cx(s.glass, s.progressCard)}>
                  <div className={s.progressHead}>
                    <ProgressRing done={doneCount} total={steps.length} />
                    <div>
                      <strong>Course progress</strong>
                      <p className={s.hint}>Jump to any section.</p>
                    </div>
                  </div>
                  <ul className={s.stepList}>
                    {steps.map(({ id, label, icon: Icon, done }) => (
                      <li key={id}>
                        <button type="button" className={cx(s.stepRow, done && s.stepDone)} onClick={() => goTo(id)}>
                          {done ? <CheckCircle2 size={16} aria-hidden="true" /> : <Icon size={16} aria-hidden="true" />}
                          {label}
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className={cx(s.glass, s.scoreCard)}>
                  <div className={s.scoreHead}>
                    <span>SEO score</span>
                    <strong className={scoreTone}>{audit.score}/100</strong>
                  </div>
                  <svg className={cx(s.scoreBar, scoreTone)} viewBox="0 0 100 6" preserveAspectRatio="none" role="img" aria-label={`SEO score ${audit.score} out of 100`}>
                    <rect className={s.barTrack} width="100" height="6" rx="3" />
                    <rect className={s.barFill} width={audit.score} height="6" rx="3" />
                  </svg>
                  <p className={s.hint}>
                    {errorCount === 0 && warnCount === 0
                      ? "Nothing to fix."
                      : `${errorCount} error${errorCount === 1 ? "" : "s"}, ${warnCount} warning${warnCount === 1 ? "" : "s"}. See Search appearance.`}
                  </p>
                </div>
              </aside>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
