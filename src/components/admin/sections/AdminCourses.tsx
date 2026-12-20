"use client";

import { useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowUpDown,
  BadgeCheck,
  BookOpen,
  ExternalLink,
  Flower2,
  Pencil,
  PenLine,
  Percent,
  Plus,
  RotateCcw,
  Search,
  Tag,
  Trash2,
  X,
  Gauge,
  type LucideIcon,
} from "lucide-react";
import { formatUsd } from "@/lib/payment";
import DataTable from "@/components/common/DataTable";
import ConfirmModal from "@/components/ConfirmModal/ConfirmModal";
import styles from "./AdminCourses.module.css";

export interface AdminCourseRow {
  id: string;
  title: string;
  slug: string;
  priceUsd: number;
  discountPriceUsd?: number | null;
  level: string;
  isPublished: boolean;
  categoryName: string;
}

type StatusFilter = "ALL" | "PUBLISHED" | "DRAFT" | "DISCOUNT";
type SortKey = "default" | "title" | "priceLow" | "priceHigh";

const hasDiscount = (c: AdminCourseRow) => !!c.discountPriceUsd && c.discountPriceUsd < c.priceUsd;
const effectivePrice = (c: AdminCourseRow) => (hasDiscount(c) ? (c.discountPriceUsd as number) : c.priceUsd);
const percentOff = (c: AdminCourseRow) =>
  c.priceUsd > 0 ? Math.round((1 - effectivePrice(c) / c.priceUsd) * 100) : 0;

const TILES: { value: StatusFilter; label: string; Icon: LucideIcon; tone: string }[] = [
  { value: "ALL", label: "All Courses", Icon: BookOpen, tone: styles.toneAll },
  { value: "PUBLISHED", label: "Published", Icon: BadgeCheck, tone: styles.tonePublished },
  { value: "DRAFT", label: "Drafts", Icon: PenLine, tone: styles.toneDraft },
  { value: "DISCOUNT", label: "On Discount", Icon: Percent, tone: styles.toneDiscount },
];

const RAY_ANGLES = Array.from({ length: 12 }, (_, i) => i * 30);
const PETAL_ANGLES = [-55, -28, 0, 28, 55];
const PETAL_PATH = "M0 0 C-12 -16 -12 -40 0 -56 C12 -40 12 -16 0 0Z";
const FALLING_PETAL = "M0 0 C6 -9 16 -9 22 0 C16 9 6 9 0 0Z";
const FALLING = [0, 1, 2, 3, 4];
const BAMBOO = [
  { x: 70, h: 150 },
  { x: 98, h: 118 },
  { x: 1102, h: 138 },
  { x: 1130, h: 108 },
];

function SelectField({
  Icon,
  label,
  value,
  onChange,
  children,
}: {
  Icon: LucideIcon;
  label: string;
  value: string;
  onChange: (value: string) => void;
  children: ReactNode;
}) {
  return (
    <label className={styles.selectWrap}>
      <Icon size={16} aria-hidden="true" />
      <select value={value} onChange={(e) => onChange(e.target.value)} aria-label={label} className={styles.select}>
        {children}
      </select>
    </label>
  );
}

function SkyScene() {
  return (
    <svg className={styles.fill} viewBox="0 0 1200 320" preserveAspectRatio="xMidYMin slice" focusable="false">
      <g transform="translate(1000 120)">
        <g className={styles.rays}>
          {RAY_ANGLES.map((angle) => (
            <line key={angle} x1="0" y1="-64" x2="0" y2="-88" transform={`rotate(${angle})`} className={styles.ray} />
          ))}
        </g>
        <circle r="68" className={styles.sunGlow} />
        <circle r="44" className={styles.sun} />
      </g>

      <g transform="translate(190 150)">
        <circle r="100" className={`${styles.ring} ${styles.ringA}`} />
        <circle r="100" className={`${styles.ring} ${styles.ringB}`} />
        <circle r="100" className={`${styles.ring} ${styles.ringC}`} />
        <circle r="7" className={styles.ringDot} />
      </g>

      <g className={styles.cloudSlow}>
        <ellipse cx="560" cy="76" rx="70" ry="20" className={styles.cloud} />
        <ellipse cx="608" cy="64" rx="46" ry="20" className={styles.cloud} />
        <ellipse cx="518" cy="84" rx="40" ry="14" className={styles.cloudShade} />
      </g>
      <g className={styles.cloudFast}>
        <ellipse cx="800" cy="190" rx="58" ry="17" className={styles.cloud} />
        <ellipse cx="836" cy="178" rx="36" ry="17" className={styles.cloud} />
      </g>

      {FALLING.map((i) => (
        <g key={i} transform={`translate(${380 + i * 120} ${20 + (i % 2) * 40})`}>
          <path d={FALLING_PETAL} className={`${styles.fallingPetal} ${styles[`petalDelay${i}`]}`} />
        </g>
      ))}
    </svg>
  );
}

function GroundScene() {
  return (
    <>
      <svg className={styles.fill} viewBox="0 0 1200 200" preserveAspectRatio="none" focusable="false">
        <path className={styles.hillBack} d="M0 100 C200 40 380 50 560 100 C740 150 900 50 1060 70 C1130 80 1170 70 1200 60 V200 H0Z" />
        <path className={styles.hillFront} d="M0 146 C160 112 340 120 520 148 C700 176 880 112 1060 132 C1130 140 1170 134 1200 128 V200 H0Z" />
        <path className={styles.water} d="M0 178 C220 168 420 190 620 178 C820 166 1000 188 1200 176 V200 H0Z" />
        <path className={styles.wave} d="M0 186 C150 180 300 192 450 186 S750 180 900 186 S1100 190 1200 184" />
      </svg>

      <svg className={styles.fill} viewBox="0 0 1200 220" preserveAspectRatio="xMidYMax meet" focusable="false">
        {BAMBOO.map(({ x, h }, i) => (
          <g key={x} transform={`translate(${x} 205)`} className={i % 2 ? styles.swayReverse : styles.sway}>
            <rect x="-4" y={-h} width="8" height={h} rx="4" className={styles.stalk} />
            {[0.25, 0.5, 0.75].map((p) => (
              <line key={p} x1="-4" x2="4" y1={-h * p} y2={-h * p} className={styles.joint} />
            ))}
            <ellipse cx="14" cy={-h * 0.85} rx="16" ry="5" transform={`rotate(-25 14 ${-h * 0.85})`} className={styles.bambooLeaf} />
            <ellipse cx="-14" cy={-h * 0.6} rx="16" ry="5" transform={`rotate(25 -14 ${-h * 0.6})`} className={styles.bambooLeaf} />
          </g>
        ))}

        <g transform="translate(900 210)">
          <ellipse cx="0" cy="0" rx="34" ry="11" className={styles.rock} />
          <ellipse cx="0" cy="-14" rx="24" ry="9" className={styles.rockDark} />
          <ellipse cx="0" cy="-26" rx="14" ry="7" className={styles.rock} />
        </g>
        <ellipse cx="300" cy="208" rx="28" ry="10" className={styles.rock} />

        <g transform="translate(600 198)">
          <ellipse cx="0" cy="6" rx="170" ry="13" className={styles.pond} />
          <circle cx="-110" cy="5" r="13" className={styles.pad} />
          <circle cx="116" cy="7" r="11" className={styles.pad} />
          <g className={styles.lotus}>
            {PETAL_ANGLES.map((angle) => (
              <path
                key={angle}
                d={PETAL_PATH}
                transform={`rotate(${angle})`}
                className={angle === 0 ? styles.petalCenter : styles.petal}
              />
            ))}
          </g>
        </g>

        <circle cx="440" cy="140" r="3" className={styles.firefly} />
        <circle cx="780" cy="120" r="3" className={styles.fireflyLate} />
      </svg>
    </>
  );
}

export default function AdminCourses({
  courses,
  onTogglePublish,
  onAddCourse,
  onEditCourse,
}: {
  courses: AdminCourseRow[];
  onTogglePublish: (courseId: string, current: boolean) => void;
  onAddCourse?: () => void;
  onEditCourse?: (courseId: string) => void;
}) {
  const router = useRouter();
  const [deleteTarget, setDeleteTarget] = useState<AdminCourseRow | null>(null);
  const [deletedIds, setDeletedIds] = useState<Set<string>>(() => new Set());
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<StatusFilter>("ALL");
  const [category, setCategory] = useState("ALL");
  const [level, setLevel] = useState("ALL");
  const [sort, setSort] = useState<SortKey>("default");

  const categories = useMemo(() => [...new Set(courses.map((c) => c.categoryName))].sort(), [courses]);
  const levels = useMemo(() => [...new Set(courses.map((c) => c.level))].sort(), [courses]);

  const counts = useMemo<Record<StatusFilter, number>>(
    () => ({
      ALL: courses.length,
      PUBLISHED: courses.filter((c) => c.isPublished).length,
      DRAFT: courses.filter((c) => !c.isPublished).length,
      DISCOUNT: courses.filter(hasDiscount).length,
    }),
    [courses]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = courses.filter((c) => {
      if (status === "PUBLISHED" && !c.isPublished) return false;
      if (status === "DRAFT" && c.isPublished) return false;
      if (status === "DISCOUNT" && !hasDiscount(c)) return false;
      if (category !== "ALL" && c.categoryName !== category) return false;
      if (level !== "ALL" && c.level !== level) return false;
      return !q || [c.title, c.slug, c.categoryName].some((v) => v.toLowerCase().includes(q));
    });
    if (sort === "title") return [...list].sort((a, b) => a.title.localeCompare(b.title));
    if (sort === "priceLow") return [...list].sort((a, b) => effectivePrice(a) - effectivePrice(b));
    if (sort === "priceHigh") return [...list].sort((a, b) => effectivePrice(b) - effectivePrice(a));
    return list;
  }, [courses, search, status, category, level, sort]);

  const isFiltered = Boolean(search) || status !== "ALL" || category !== "ALL" || level !== "ALL" || sort !== "default";

  const resetFilters = () => {
    setSearch("");
    setStatus("ALL");
    setCategory("ALL");
    setLevel("ALL");
    setSort("default");
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setError("");
    try {
      const res = await fetch(`/api/admin/courses/${deleteTarget.id}`, { method: "DELETE" });
      if (!res.ok) throw new Error();
      setDeletedIds((prev) => new Set(prev).add(deleteTarget.id));
      setDeleteTarget(null);
      router.refresh();
    } catch {
      setDeleteTarget(null);
      setError(`Could not delete "${deleteTarget.title}". Please try again.`);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <section className={styles.panel}>
      <div className={styles.sky} aria-hidden="true">
        <SkyScene />
      </div>

      <div className={styles.content}>
        <header className={styles.header}>
          <div className={styles.headerText}>
            <span className={styles.eyebrow}>
              <Flower2 size={16} aria-hidden="true" />
              Paths to Inner Peace
            </span>
            <p className={styles.subtitle}>
              Shape your teachings: publish, price and refine every course on the journey.
            </p>
          </div>
          {onAddCourse && (
            <button type="button" onClick={onAddCourse} className={styles.addBtn}>
              <Plus size={18} aria-hidden="true" />
              Add Course
            </button>
          )}
        </header>

        {error && (
          <div className={styles.alert} role="alert">
            <AlertCircle size={18} aria-hidden="true" />
            <span>{error}</span>
            <button type="button" onClick={() => setError("")} aria-label="Dismiss error" className={styles.alertClose}>
              <X size={16} aria-hidden="true" />
            </button>
          </div>
        )}

        <div className={styles.tiles} role="group" aria-label="Filter courses">
          {TILES.map(({ value, label, Icon, tone }) => (
            <button
              key={value}
              type="button"
              aria-pressed={status === value}
              onClick={() => setStatus(value)}
              className={`${styles.tile} ${tone} ${status === value ? styles.tileActive : ""}`}
            >
              <span className={styles.tileIcon}>
                <Icon size={20} aria-hidden="true" />
              </span>
              <span className={styles.tileBody}>
                <strong className={styles.tileCount}>{counts[value]}</strong>
                <span className={styles.tileLabel}>{label}</span>
              </span>
            </button>
          ))}
        </div>

        <div className={styles.tableCard}>
          <div className={styles.toolbar}>
            <div className={styles.searchWrap}>
              <Search size={18} className={styles.searchIcon} aria-hidden="true" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search title, slug or category..."
                aria-label="Search courses"
                className={styles.search}
              />
              {search && (
                <button type="button" onClick={() => setSearch("")} aria-label="Clear search" className={styles.clear}>
                  <X size={16} aria-hidden="true" />
                </button>
              )}
            </div>

            <div className={styles.selects}>
              <SelectField Icon={Tag} label="Filter by category" value={category} onChange={setCategory}>
                <option value="ALL">All categories</option>
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </SelectField>
              <SelectField Icon={Gauge} label="Filter by level" value={level} onChange={setLevel}>
                <option value="ALL">All levels</option>
                {levels.map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </SelectField>
              <SelectField Icon={ArrowUpDown} label="Sort courses" value={sort} onChange={(v) => setSort(v as SortKey)}>
                <option value="default">Default order</option>
                <option value="title">Title A–Z</option>
                <option value="priceLow">Price: low to high</option>
                <option value="priceHigh">Price: high to low</option>
              </SelectField>
            </div>

            <div className={styles.toolbarFoot}>
              <span className={styles.resultCount} aria-live="polite">
                Showing {filtered.length} of {courses.length}
              </span>
              {isFiltered && (
                <button type="button" onClick={resetFilters} className={styles.resetBtn}>
                  <RotateCcw size={14} aria-hidden="true" />
                  Reset filters
                </button>
              )}
            </div>
          </div>

          <DataTable
            title="Course Management"
            filename="serena-courses"
            data={filtered}
            columns={[
              {
                key: "title",
                header: "Title",
                exportValue: (c) => c.title,
                render: (c) => (
                  <span className={styles.titleCell}>
                    <strong className={styles.courseTitle}>{c.title}</strong>
                    <small className={styles.slug}>/{c.slug}</small>
                  </span>
                ),
              },
              {
                key: "category",
                header: "Category",
                exportValue: (c) => c.categoryName,
                render: (c) => <span className={styles.chip}>{c.categoryName}</span>,
              },
              {
                key: "level",
                header: "Level",
                exportValue: (c) => c.level,
                render: (c) => <span className={styles.levelChip}>{c.level}</span>,
              },
              {
                key: "price",
                header: "Price",
                exportValue: (c) =>
                  hasDiscount(c)
                    ? `${formatUsd(effectivePrice(c))} (was ${formatUsd(c.priceUsd)})`
                    : formatUsd(c.priceUsd),
                render: (c) =>
                  hasDiscount(c) ? (
                    <span className={styles.price}>
                      <strong>{formatUsd(effectivePrice(c))}</strong>
                      <s className={styles.oldPrice}>{formatUsd(c.priceUsd)}</s>
                      <span className={styles.offBadge}>-{percentOff(c)}%</span>
                    </span>
                  ) : (
                    <strong>{formatUsd(c.priceUsd)}</strong>
                  ),
              },
              {
                key: "status",
                header: "Status",
                exportValue: (c) => (c.isPublished ? "Published" : "Draft"),
                render: (c) => (
                  <button
                    type="button"
                    role="switch"
                    aria-checked={c.isPublished}
                    aria-label={`${c.isPublished ? "Unpublish" : "Publish"} ${c.title}`}
                    onClick={() => onTogglePublish(c.id, c.isPublished)}
                    className={`${styles.switch} ${c.isPublished ? styles.switchOn : ""}`}
                  >
                    <span className={styles.track}>
                      <span className={styles.thumb} />
                    </span>
                    <span className={styles.switchLabel}>{c.isPublished ? "Published" : "Draft"}</span>
                  </button>
                ),
              },
              {
                key: "action",
                header: "Action",
                render: (c) => (
                  <div className={styles.actions}>
                    <Link
                      href={`/courses/${c.slug}`}
                      className={styles.action}
                      title="View Course"
                      aria-label={`View ${c.title}`}
                    >
                      <ExternalLink size={16} aria-hidden="true" />
                    </Link>
                    <button
                      type="button"
                      onClick={() => (onEditCourse ? onEditCourse(c.id) : router.push(`/courses/${c.slug}`))}
                      className={styles.action}
                      title="Edit Course"
                      aria-label={`Edit ${c.title}`}
                    >
                      <Pencil size={16} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(c)}
                      className={`${styles.action} ${styles.danger}`}
                      title="Delete Course"
                      aria-label={`Delete ${c.title}`}
                    >
                      <Trash2 size={16} aria-hidden="true" />
                    </button>
                  </div>
                ),
              },
            ]}
          />
        </div>
      </div>

      <div className={styles.ground} aria-hidden="true">
        <GroundScene />
      </div>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Course"
        message={`Are you sure you want to delete "${deleteTarget?.title || "this course"}"?`}
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </section>
  );
}