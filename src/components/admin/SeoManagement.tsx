"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  BookOpen,
  Braces,
  ChevronLeft,
  ChevronRight,
  Copy,
  ExternalLink,
  FileSearch,
  FileWarning,
  Flower2,
  Gift,
  Globe,
  GraduationCap,
  ImageOff,
  Layers,
  Leaf,
  Link2Off,
  Pause,
  Play,
  RefreshCw,
  Search,
  SearchCheck,
  Sparkles,
  Users,
  type LucideIcon,
} from "lucide-react";
import styles from "./SeoManagement.module.css";

/* ───────────────────────── Types ───────────────────────── */

type Metrics = {
  totalPublicPages: number;
  indexablePages: number;
  noindexPages: number;
  searchIntentPages: number;
  sitemapUrlCount: number;
  sitemapFileCount: number;
  pagesWithMissingMetadata: number;
  duplicateMetaTitles: number;
  duplicateMetaDescriptions: number;
  missingCanonicalUrls: number;
  missingOgImages: number;
  structuredDataRecords: number;
  staticPages: number;
  dynamicPages: number;
  coursePages: number;
  blogPages: number;
  freeResourcePages: number;
  coachPages: number;
  cityPages: number;
};

type PageItem = { title: string; path: string; url: string; type: string; metaTitle: string; canonicalUrl: string; indexable: boolean };
type CityCategory = { name: string; slug: string };
type CityUrlItem = { city: string; state: string; country: string; h1: string; metaTitle: string; metaDescription: string; canonicalUrl: string; indexingDirective: string; sitemapIncluded: boolean; potentialLowValueRisk: boolean; url: string };
type CityUrlPage = { category: CityCategory; page: number; pages: number; total: number; filters: { countries: string[]; states: string[] }; publishedCourseEvidenceCount: number; urls: CityUrlItem[] };
type CourseItem = { title: string; slug: string; metaTitle: string | null; metaDescription: string | null; noIndex: boolean; isPublished: boolean; isArchived: boolean; hasOgImage: boolean };
type BlogItem = { title: string; slug: string; metaTitle: string | null; metaDescription: string | null; canonicalUrl: string | null; status: string };
type DuplicateGroup = { value: string; pages: Array<{ url: string; title: string; type: string }> };

type SeoData = { metrics: Metrics; items: { pages: PageItem[]; cityCategories: CityCategory[]; courses: CourseItem[]; blogs: BlogItem[] }; issues: { duplicateMetaTitleDetails: DuplicateGroup[]; duplicateMetaDescriptionDetails: DuplicateGroup[] } };

type MetricConfig = { key: keyof Metrics; label: string; icon: LucideIcon; issue?: boolean };
type StatusRow = { id: string; title: string; note: string; chips: Array<{ label: string; set: boolean }>; href?: string };
type PageSize = number | "all";

type Props = { onViewCourses: () => void; onViewBlogs: () => void };

/* ───────────────────────── Constants ───────────────────────── */

const LOAD_ERROR = "SEO overview could not be loaded.";
const REVALIDATE_ERROR = "Could not revalidate public SEO files.";
const PAGE_SIZES = [10, 20, 50] as const;

const HEALTH_METRICS: MetricConfig[] = [
  { key: "totalPublicPages", label: "Public pages", icon: Globe },
  { key: "indexablePages", label: "Indexable pages", icon: SearchCheck },
  { key: "noindexPages", label: "Noindex pages", icon: FileWarning },
  { key: "pagesWithMissingMetadata", label: "Missing metadata", icon: FileWarning, issue: true },
  { key: "duplicateMetaTitles", label: "Duplicate titles", icon: Copy, issue: true },
  { key: "duplicateMetaDescriptions", label: "Duplicate descriptions", icon: Copy, issue: true },
  { key: "missingCanonicalUrls", label: "Missing canonicals", icon: Link2Off, issue: true },
  { key: "missingOgImages", label: "Missing OG images", icon: ImageOff, issue: true },
  { key: "structuredDataRecords", label: "Structured-data records", icon: Braces },
];

const INVENTORY_METRICS: MetricConfig[] = [
  { key: "staticPages", label: "Static pages", icon: Layers },
  { key: "dynamicPages", label: "Dynamic pages", icon: Sparkles },
  { key: "coursePages", label: "Course/category pages", icon: GraduationCap },
  { key: "blogPages", label: "Blog pages", icon: BookOpen },
  { key: "freeResourcePages", label: "Free resource pages", icon: Gift },
  { key: "coachPages", label: "Coach profiles", icon: Users },
  { key: "cityPages", label: "City landing pages", icon: Globe },
  { key: "searchIntentPages", label: "Eligible search-intent pages", icon: SearchCheck },
  { key: "sitemapUrlCount", label: "Sitemap URLs", icon: FileSearch },
  { key: "sitemapFileCount", label: "Sitemap files", icon: Layers },
];

const ISSUE_KEYS = HEALTH_METRICS.filter((metric) => metric.issue).map((metric) => metric.key);

const SEO_FILES = ["llms.txt", "llms-full.txt", "llms.full.txt", "robots.txt", "sitemap.xml"];

const RING_RADIUS = 26;
const RING_LENGTH = 2 * Math.PI * RING_RADIUS;

/** One long, seamlessly repeating wave (period 200) that the CSS slides sideways. */
const WAVE_PATH = `M-200 0 q50 -12 100 0${" t100 0".repeat(15)} V90 H-200 Z`;

/* ───────────────────────── Helpers ───────────────────────── */

const cx = (...names: Array<string | false | undefined>) => names.filter(Boolean).join(" ");
const formatType = (type: string) => type.replace(/([A-Z])/g, " $1").trim();

/* ───────────────────────── Decorative scenery (SVG) ───────────────────────── */

function Ambient() {
  return (
    <div className={styles.ambient} aria-hidden="true">
      {Array.from({ length: 6 }, (_, index) => {
        const Icon = index % 2 ? Flower2 : Leaf;
        return <Icon key={index} className={styles.drift} size={28} />;
      })}
    </div>
  );
}

function HeroScene() {
  return (
    <svg className={styles.heroScene} viewBox="0 0 1200 400" preserveAspectRatio="xMaxYMax slice" aria-hidden="true" focusable="false">
      <defs>
        <g id="seo-cloud">
          <ellipse className={styles.cloudShade} cx="0" cy="10" rx="74" ry="20" />
          <ellipse className={styles.cloud} cx="0" cy="4" rx="70" ry="20" />
          <circle className={styles.cloud} cx="-22" cy="-10" r="24" />
          <circle className={styles.cloud} cx="12" cy="-18" r="30" />
          <circle className={styles.cloud} cx="40" cy="-4" r="20" />
        </g>
        <g id="seo-pine">
          <rect className={styles.trunk} x="-4" y="-6" width="8" height="30" />
          <polygon className={styles.pine} points="-34,-4 0,-58 34,-4" />
          <polygon className={styles.pine} points="-28,-34 0,-84 28,-34" />
          <polygon className={styles.pine} points="-20,-64 0,-108 20,-64" />
        </g>
      </defs>

      {/* sky */}
      <circle className={styles.sunGlow} cx="950" cy="175" r="140" />
      <circle className={styles.sun} cx="950" cy="175" r="62" />
      <use href="#seo-cloud" className={styles.cloudA} x="210" y="80" />
      <use href="#seo-cloud" className={styles.cloudB} x="640" y="55" />
      <use href="#seo-cloud" className={styles.cloudC} x="1090" y="110" />

      {/* hills + lake */}
      <path className={styles.hillFar} d="M0 250 Q150 170 320 232 T640 222 T960 214 T1200 232 V400 H0Z" />
      <path className={styles.hillMid} d="M0 292 Q200 232 420 282 T820 272 T1200 284 V400 H0Z" />
      <rect className={styles.lake} x="0" y="298" width="1200" height="102" />
      <g transform="translate(0 312)"><path className={styles.waveA} d={WAVE_PATH} /></g>
      <g transform="translate(0 344)"><path className={styles.waveB} d={WAVE_PATH} /></g>

      {/* forest */}
      <g transform="translate(70 304)"><g className={styles.sway}><use href="#seo-pine" /></g></g>
      <g transform="translate(140 300)"><g className={styles.swayAlt}><use href="#seo-pine" /></g></g>
      <g transform="translate(215 308)"><g className={styles.sway}><use href="#seo-pine" /></g></g>
      <g transform="translate(1130 316)"><g className={styles.swayAlt}><use href="#seo-pine" /></g></g>
      <g transform="translate(1175 312)"><g className={styles.sway}><use href="#seo-pine" /></g></g>
      <path className={styles.hillNear} d="M0 400 V318 Q110 276 240 316 Q290 332 330 400Z" />
      <path className={styles.hillNear} d="M1200 400 V326 Q1130 296 1060 332 Q1030 348 1010 400Z" />

      {/* meditating figure on a rock */}
      <g transform="translate(950 306)">
        <circle className={styles.aura} cx="0" cy="-70" r="92" />
        <circle className={styles.auraRing} cx="0" cy="-70" r="104" />
        <ellipse className={styles.rock} cx="0" cy="14" rx="112" ry="22" />
        <ellipse className={styles.rockDark} cx="-34" cy="8" rx="52" ry="14" />
        <ellipse className={styles.robeDark} cx="0" cy="-8" rx="62" ry="16" />
        <path className={styles.robe} d="M-28 -14 Q-34 -80 -16 -100 L16 -100 Q34 -80 28 -14Z" />
        <path className={styles.robe} d="M-22 -92 Q-52 -50 -40 -16 L-26 -18 Q-34 -50 -12 -86Z" />
        <path className={styles.robe} d="M22 -92 Q52 -50 40 -16 L26 -18 Q34 -50 12 -86Z" />
        <circle className={styles.skin} cx="-34" cy="-14" r="7" />
        <circle className={styles.skin} cx="34" cy="-14" r="7" />
        <circle className={styles.skin} cx="0" cy="-118" r="20" />
        <path className={styles.hair} d="M-20 -120 A20 20 0 0 1 20 -120 Q0 -134 -20 -120Z" />
        <path className={styles.face} d="M-9 -114 q4 4 8 0 M1 -114 q4 4 8 0" />
      </g>
      <ellipse className={styles.ripple} cx="950" cy="326" rx="120" ry="14" />
      <ellipse className={styles.rippleLate} cx="950" cy="326" rx="120" ry="14" />
      <g transform="translate(0 372)"><path className={styles.waveC} d={WAVE_PATH} /></g>

      {/* life */}
      <g transform="translate(0 70)"><path className={styles.bird} d="M0 0 q8 -9 16 0 q8 -9 16 0" /></g>
      <g transform="translate(0 120)"><path className={styles.birdLate} d="M0 0 q6 -7 12 0 q6 -7 12 0" /></g>
      <g>
        <circle className={styles.spark} cx="880" cy="210" r="3" />
        <circle className={styles.spark} cx="1030" cy="240" r="2.5" />
        <circle className={styles.spark} cx="905" cy="120" r="2.5" />
        <circle className={styles.spark} cx="1010" cy="130" r="3" />
      </g>
    </svg>
  );
}

function FooterScene() {
  return (
    <svg className={styles.footScene} viewBox="0 0 1200 220" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">
      <defs>
        <g id="seo-lotus">
          <ellipse className={styles.pad} cx="0" cy="4" rx="44" ry="9" />
          <ellipse className={styles.petal} cx="0" cy="-20" rx="9" ry="22" transform="rotate(-62)" />
          <ellipse className={styles.petal} cx="0" cy="-20" rx="9" ry="22" transform="rotate(62)" />
          <ellipse className={styles.petal} cx="0" cy="-20" rx="9" ry="22" transform="rotate(-30)" />
          <ellipse className={styles.petal} cx="0" cy="-20" rx="9" ry="22" transform="rotate(30)" />
          <ellipse className={styles.petal} cx="0" cy="-22" rx="9" ry="24" />
          <circle className={styles.pollen} cx="0" cy="-8" r="5" />
        </g>
        <g id="seo-reed">
          <path className={styles.reedStem} d="M0 0 C4 -40 -6 -80 2 -120" />
          <ellipse className={styles.reedTip} cx="2" cy="-112" rx="4" ry="12" />
        </g>
      </defs>

      <path className={styles.hillFar} d="M0 120 Q200 60 420 110 T860 100 T1200 110 V220 H0Z" />
      <rect className={styles.lake} x="0" y="138" width="1200" height="82" />
      <g transform="translate(0 146)"><path className={styles.waveA} d={WAVE_PATH} /></g>
      <g transform="translate(0 176)"><path className={styles.waveB} d={WAVE_PATH} /></g>

      {/* stacked stones */}
      <g transform="translate(130 160)">
        <ellipse className={styles.rock} cx="0" cy="0" rx="38" ry="12" />
        <ellipse className={styles.rockDark} cx="0" cy="-14" rx="26" ry="9" />
        <ellipse className={styles.rock} cx="0" cy="-25" rx="15" ry="6" />
      </g>

      {/* lotus blossoms */}
      <g transform="translate(330 176)"><g className={styles.bloom}><use href="#seo-lotus" /></g></g>
      <g transform="translate(620 188)"><g className={styles.bloomLate}><use href="#seo-lotus" /></g></g>
      <g transform="translate(900 174)"><g className={styles.bloom}><use href="#seo-lotus" /></g></g>
      <ellipse className={styles.ripple} cx="620" cy="196" rx="70" ry="9" />
      <ellipse className={styles.rippleLate} cx="620" cy="196" rx="70" ry="9" />

      {/* reeds */}
      <g transform="translate(1085 196)"><g className={styles.sway}><use href="#seo-reed" /></g></g>
      <g transform="translate(1110 200)"><g className={styles.swayAlt}><use href="#seo-reed" /></g></g>
      <g transform="translate(1136 196)"><g className={styles.sway}><use href="#seo-reed" /></g></g>

      <g transform="translate(0 206)"><path className={styles.waveC} d={WAVE_PATH} /></g>
      <g>
        <circle className={styles.spark} cx="470" cy="110" r="3" />
        <circle className={styles.spark} cx="760" cy="90" r="2.5" />
        <circle className={styles.spark} cx="1000" cy="120" r="3" />
      </g>
    </svg>
  );
}

/* ───────────────────────── Small building blocks ───────────────────────── */

function MetricCard({ config, value }: { config: MetricConfig; value: number }) {
  const Icon = config.icon;
  return (
    <article className={cx(styles.metric, config.issue && value > 0 && styles.flagged)}>
      <span className={styles.metricIcon}><Icon size={18} aria-hidden="true" /></span>
      <div>
        <span className={styles.metricLabel}>{config.label}</span>
        <strong>{value.toLocaleString()}</strong>
      </div>
    </article>
  );
}

type StatusListProps = { id: string; title: string; openLabel: string; onOpen: () => void; rows: StatusRow[]; emptyText: string };

function StatusList({ id, title, openLabel, onOpen, rows, emptyText }: StatusListProps) {
  return (
    <section className={cx(styles.card, styles.flush)} aria-labelledby={id}>
      <div className={styles.cardBar}>
        <h2 id={id}>{title}</h2>
        <button type="button" className={styles.ghostBtn} onClick={onOpen}>{openLabel}</button>
      </div>
      {rows.length ? (
        <ul className={styles.rowList}>
          {rows.map((row) => (
            <li key={row.id} className={styles.row}>
              <div className={styles.rowMain}><strong>{row.title}</strong><span>{row.note}</span></div>
              <div className={styles.chips}>
                {row.chips.map((chip) => <span key={chip.label} className={cx(styles.chip, chip.set && styles.chipSet)}>{chip.label}</span>)}
                {row.href && <a className={styles.iconLink} href={row.href} target="_blank" rel="noreferrer" aria-label={`Preview ${row.title}`}><ExternalLink size={15} aria-hidden="true" /></a>}
              </div>
            </li>
          ))}
        </ul>
      ) : <p className={styles.empty}>{emptyText}</p>}
    </section>
  );
}

/* ───────────────────────── Main component ───────────────────────── */

export default function SeoManagement({ onViewCourses, onViewBlogs }: Props) {
  const [data, setData] = useState<SeoData | null>(null);
  const [error, setError] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const [checkedAt, setCheckedAt] = useState<Date | null>(null);
  const [calm, setCalm] = useState(false);
  const [query, setQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [pageSize, setPageSize] = useState<PageSize>(10);
  const [page, setPage] = useState(1);
  const [cityCategory, setCityCategory] = useState("");
  const [cityUrlPage, setCityUrlPage] = useState(1);
  const [cityCountry, setCityCountry] = useState("");
  const [cityState, setCityState] = useState("");
  const [cityName, setCityName] = useState("");
  const [cityUrls, setCityUrls] = useState<CityUrlPage | null>(null);
  const [cityUrlsLoading, setCityUrlsLoading] = useState(false);
  const [cityUrlsError, setCityUrlsError] = useState("");

  const load = useCallback(async () => {
    setError("");
    try {
      const response = await fetch("/api/admin/seo", { cache: "no-store" });
      if (!response.ok) throw new Error(LOAD_ERROR);
      setData((await response.json()) as SeoData);
      setCheckedAt(new Date());
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : LOAD_ERROR);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => { void load(); }, 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  useEffect(() => {
    let active = true;
    const categories = data?.items.cityCategories ?? [];
    if (!categories.length) return () => { active = false; };
    const selectedCategory = categories.some((category) => category.slug === cityCategory)
      ? cityCategory
      : categories[0].slug;
    const timer = window.setTimeout(() => {
      if (selectedCategory !== cityCategory) {
        setCityCategory(selectedCategory);
        setCityUrlPage(1);
        return;
      }

      setCityUrlsLoading(true);
      setCityUrlsError("");
      const params = new URLSearchParams({ category: selectedCategory, page: String(cityUrlPage) });
      if (cityCountry) params.set("country", cityCountry);
      if (cityState) params.set("state", cityState);
      if (cityName.trim()) params.set("city", cityName.trim());
      fetch(`/api/admin/seo/cities?${params}`, { cache: "no-store" })
        .then(async (response) => {
          if (!response.ok) throw new Error("City landing URLs could not be loaded.");
          return await response.json() as CityUrlPage;
        })
        .then((result) => { if (active) setCityUrls(result); })
        .catch((reason: unknown) => {
          if (active) setCityUrlsError(reason instanceof Error ? reason.message : "City landing URLs could not be loaded.");
        })
        .finally(() => { if (active) setCityUrlsLoading(false); });
    }, cityName ? 250 : 0);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [data, cityCategory, cityUrlPage, cityCountry, cityState, cityName]);

  const revalidate = async () => {
    setRefreshing(true);
    try {
      const response = await fetch("/api/admin/seo", { method: "POST" });
      if (!response.ok) throw new Error(REVALIDATE_ERROR);
      await load();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : REVALIDATE_ERROR);
    } finally {
      setRefreshing(false);
    }
  };

  /* derived: overview */
  const overview = useMemo(() => {
    if (!data) return null;
    const { metrics } = data;
    const issues = ISSUE_KEYS.reduce((sum, key) => sum + metrics[key], 0);
    const coverage = metrics.totalPublicPages ? Math.round((metrics.indexablePages / metrics.totalPublicPages) * 100) : 0;
    return { issues, coverage };
  }, [data]);

  /* derived: course / blog status rows */
  const courseRows = useMemo<StatusRow[]>(() => (data?.items.courses ?? []).map((course) => ({
    id: course.slug,
    title: course.title,
    note: [course.isPublished && !course.isArchived ? "Public listing" : "Not public", course.noIndex && "noindex"].filter(Boolean).join(" · "),
    chips: [
      { label: course.metaTitle ? "Override title" : "Auto title", set: Boolean(course.metaTitle) },
      { label: course.metaDescription ? "Override description" : "Auto description", set: Boolean(course.metaDescription) },
      { label: course.hasOgImage ? "Image ready" : "Generated fallback", set: course.hasOgImage },
    ],
    href: `/courses/${encodeURIComponent(course.slug)}`,
  })), [data]);

  const blogRows = useMemo<StatusRow[]>(() => (data?.items.blogs ?? []).map((blog) => ({
    id: blog.slug,
    title: blog.title,
    note: blog.status === "PUBLISHED" ? "Published" : blog.status.toLowerCase(),
    chips: [
      { label: blog.metaTitle ? "Override title" : "Auto title", set: Boolean(blog.metaTitle) },
      { label: blog.metaDescription ? "Override description" : "Auto description", set: Boolean(blog.metaDescription) },
      { label: blog.canonicalUrl ? "Custom canonical" : "Default canonical", set: Boolean(blog.canonicalUrl) },
    ],
    href: blog.status === "PUBLISHED" ? `/blog/${encodeURIComponent(blog.slug)}` : undefined,
  })), [data]);

  /* derived: page inventory (search → type filter → pagination) */
  const pages = data?.items.pages;
  const pageTypes = useMemo(() => Array.from(new Set((pages ?? []).map((item) => item.type))).sort(), [pages]);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return (pages ?? []).filter((item) =>
      (typeFilter === "all" || item.type === typeFilter) &&
      (!needle || item.title.toLowerCase().includes(needle) || item.path.toLowerCase().includes(needle) || item.url.toLowerCase().includes(needle)));
  }, [pages, query, typeFilter]);

  const totalPages = pageSize === "all" ? 1 : Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, totalPages);

  const visibleRows = useMemo(() => {
    if (pageSize === "all") return filtered;
    const start = (currentPage - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, currentPage, pageSize]);

  const firstShown = visibleRows.length ? (pageSize === "all" ? 1 : (currentPage - 1) * pageSize + 1) : 0;
  const lastShown = firstShown ? firstShown + visibleRows.length - 1 : 0;

  return (
    <section className={cx(styles.panel, calm && styles.calm)} aria-labelledby="seo-title">
      <Ambient />

      {/* ── Hero ── */}
      <header className={styles.hero}>
        <HeroScene />
        <div className={styles.heroBody}>
          <span className={styles.eyebrow}><Leaf size={15} aria-hidden="true" /> Search visibility</span>
          <h1 id="seo-title">SEO, AEO &amp; GEO</h1>
          <p>Database-backed visibility checks for public SamaChitta pages and content, so every seeker can find the path to stillness.</p>
          <div className={styles.heroActions}>
            <button className={cx(styles.primaryBtn, refreshing && styles.spin)} type="button" onClick={revalidate} disabled={refreshing}>
              <RefreshCw size={17} aria-hidden="true" /> {refreshing ? "Refreshing…" : "Revalidate public files"}
            </button>
            <button className={styles.ghostBtn} type="button" onClick={() => setCalm((value) => !value)} aria-pressed={calm}>
              {calm ? <Play size={16} aria-hidden="true" /> : <Pause size={16} aria-hidden="true" />} {calm ? "Play scenery" : "Pause scenery"}
            </button>
          </div>
        </div>
      </header>

      {error && <p className={styles.error} role="alert">{error}</p>}
      {!data && !error && <p className={styles.loading} role="status">Loading SEO coverage…</p>}

      {data && overview && <>
        {/* ── Overview ── */}
        <section className={cx(styles.card, styles.overview)} aria-label="Overview">
          <svg className={styles.ring} viewBox="0 0 64 64" role="img" aria-label={`${overview.coverage}% of public pages are indexable`}>
            <circle className={styles.ringTrack} cx="32" cy="32" r={RING_RADIUS} />
            <circle className={styles.ringValue} cx="32" cy="32" r={RING_RADIUS} strokeDasharray={`${(overview.coverage / 100) * RING_LENGTH} ${RING_LENGTH}`} />
            <text className={styles.ringText} x="32" y="36" textAnchor="middle">{overview.coverage}%</text>
          </svg>
          <div className={styles.overviewText}>
            <h2>{overview.issues === 0 ? "Everything looks balanced" : `${overview.issues} item${overview.issues === 1 ? "" : "s"} need attention`}</h2>
            <p>
              {overview.coverage}% of public pages are indexable.
              {checkedAt && <> Checked {checkedAt.toLocaleTimeString()}.</>}
            </p>
          </div>
        </section>

        {/* ── Metrics ── */}
        <section aria-labelledby="health-title">
          <h2 id="health-title" className={styles.sectionTitle}>Health checks</h2>
          <div className={styles.metrics}>
            {HEALTH_METRICS.map((config) => <MetricCard key={config.key} config={config} value={data.metrics[config.key]} />)}
          </div>
          {(data.issues.duplicateMetaTitleDetails.length > 0 || data.issues.duplicateMetaDescriptionDetails.length > 0) && (
            <section className={styles.duplicateReports} aria-label="Duplicate metadata details">
              {data.issues.duplicateMetaTitleDetails.length > 0 && <article className={styles.duplicateReport}>
                <h3>Duplicate title details ({data.issues.duplicateMetaTitleDetails.length} groups)</h3>
                {data.issues.duplicateMetaTitleDetails.map((group) => <div className={styles.duplicateGroup} key={group.value}>
                  <strong>{group.value}</strong>
                  <ul>{group.pages.map((item) => <li key={item.url}><span>{item.type}</span><a href={item.url} target="_blank" rel="noreferrer">{item.url} <ExternalLink size={13} aria-hidden="true" /></a></li>)}</ul>
                </div>)}
              </article>}
              {data.issues.duplicateMetaDescriptionDetails.length > 0 && <article className={styles.duplicateReport}>
                <h3>Duplicate description details ({data.issues.duplicateMetaDescriptionDetails.length} groups)</h3>
                {data.issues.duplicateMetaDescriptionDetails.map((group) => <div className={styles.duplicateGroup} key={group.value}>
                  <strong>{group.value}</strong>
                  <ul>{group.pages.map((item) => <li key={item.url}><span>{item.type}</span><a href={item.url} target="_blank" rel="noreferrer">{item.url} <ExternalLink size={13} aria-hidden="true" /></a></li>)}</ul>
                </div>)}
              </article>}
            </section>
          )}
        </section>
        <section aria-labelledby="inventory-title">
          <h2 id="inventory-title" className={styles.sectionTitle}>Content inventory</h2>
          <div className={styles.metrics}>
            {INVENTORY_METRICS.map((config) => <MetricCard key={config.key} config={config} value={data.metrics[config.key]} />)}
          </div>
        </section>
        <p className={styles.note}>
          Metadata, canonical URLs and OG fallbacks are computed from public route configuration and published records. Broken links and all image alt text require a rendered-site crawl and are not represented as fabricated pass/fail scores.
        </p>

        {/* ── Tools ── */}
        <div className={styles.grid}>
          <article className={styles.card}>
            <div className={styles.cardHeading}><FileSearch size={20} aria-hidden="true" /><h2>AI search files</h2></div>
            <p>Public plain-text resources and crawler directives. They contain public catalog content only.</p>
            <ul className={styles.linkList}>
              {SEO_FILES.map((file) => (
                <li key={file}><a href={`/${file}`} target="_blank" rel="noreferrer">{file} <ExternalLink size={14} aria-hidden="true" /></a></li>
              ))}
            </ul>
          </article>
          <article className={styles.card}>
            <div className={styles.cardHeading}><SearchCheck size={20} aria-hidden="true" /><h2>Content management</h2></div>
            <p>Course and article overrides are available through existing management editors.</p>
            <div className={styles.actions}>
              <button type="button" className={styles.ghostBtn} onClick={onViewCourses}>Manage course SEO</button>
              <button type="button" className={styles.ghostBtn} onClick={onViewBlogs}>Manage blog SEO</button>
            </div>
            <p className={styles.small}>Search Console, Bing Webmaster Tools and GA4 are not connected until verified credentials and permissions are configured.</p>
          </article>
        </div>

        <div className={styles.grid}>
          <StatusList id="course-seo-title" title="Course SEO status" openLabel="Open courses" onOpen={onViewCourses} rows={courseRows} emptyText="No courses found." />
          <StatusList id="blog-seo-title" title="Blog SEO status" openLabel="Open blogs" onOpen={onViewBlogs} rows={blogRows} emptyText="No articles found." />
        </div>

        {/* ── Page inventory ── */}
        <section className={cx(styles.card, styles.flush)} aria-labelledby="analyzed-pages-title">
          <div className={styles.cardBar}>
            <div>
              <h2 id="analyzed-pages-title">Analyzed sitemap pages</h2>
              <p className={styles.subtle}>{filtered.length} of {data.items.pages.length} public pages are listed, including eligible generated search-intent and learning landings. City landing URLs are counted above and distributed through the paginated sitemap index.</p>
            </div>
          </div>

          <div className={styles.toolbar}>
            <label className={styles.searchBox}>
              <Search size={16} aria-hidden="true" />
              <span className={styles.srOnly}>Search pages</span>
              <input type="search" placeholder="Search title, path or URL…" value={query} onChange={(event) => { setQuery(event.target.value); setPage(1); }} />
            </label>
            <label className={styles.field}>
              <span>Type</span>
              <select value={typeFilter} onChange={(event) => { setTypeFilter(event.target.value); setPage(1); }}>
                <option value="all">All types</option>
                {pageTypes.map((type) => <option key={type} value={type}>{formatType(type)}</option>)}
              </select>
            </label>
            <label className={styles.field}>
              <span>Rows</span>
              <select value={pageSize} onChange={(event) => { const { value } = event.target; setPageSize(value === "all" ? "all" : Number(value)); setPage(1); }}>
                {PAGE_SIZES.map((size) => <option key={size} value={size}>{size}</option>)}
                <option value="all">All</option>
              </select>
            </label>
          </div>

          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr><th scope="col">Page</th><th scope="col">Full URL</th><th scope="col">Type</th><th scope="col">Meta title</th><th scope="col">Canonical</th><th scope="col">Status</th><th scope="col">Preview</th></tr>
              </thead>
              <tbody>
                {visibleRows.map((item) => (
                  <tr key={item.url}>
                    <td data-label="Page" className={styles.pageName}><strong>{item.title}</strong><span>{item.path}</span></td>
                    <td data-label="Full URL" className={styles.fullUrl}><a href={item.url} target="_blank" rel="noreferrer">{item.url}</a></td>
                    <td data-label="Type"><span className={cx(styles.badge, styles.badgeMuted)}>{formatType(item.type)}</span></td>
                    <td data-label="Meta title">{item.metaTitle ? <span className={styles.truncate}>{item.metaTitle}</span> : <span className={cx(styles.badge, styles.badgeWarn)}>Missing</span>}</td>
                    <td data-label="Canonical"><span className={cx(styles.badge, item.canonicalUrl ? styles.badgeOk : styles.badgeWarn)}>{item.canonicalUrl ? "Configured" : "Missing"}</span></td>
                    <td data-label="Status"><span className={cx(styles.badge, item.indexable ? styles.badgeOk : styles.badgeWarn)}>{item.indexable ? "Indexable" : "Noindex"}</span></td>
                    <td data-label="Preview"><a className={styles.iconLink} href={item.url} target="_blank" rel="noreferrer" aria-label={`Preview ${item.title}`}><ExternalLink size={16} aria-hidden="true" /></a></td>
                  </tr>
                ))}
              </tbody>
            </table>
            {visibleRows.length === 0 && <p className={styles.empty}>No pages match your filters.</p>}
          </div>

          <nav className={styles.pagination} aria-label="Analyzed pages pagination">
            <span>Showing {firstShown}–{lastShown} of {filtered.length}</span>
            {pageSize !== "all" && (
              <div className={styles.pager}>
                <button type="button" className={styles.ghostBtn} disabled={currentPage <= 1} onClick={() => setPage(currentPage - 1)}><ChevronLeft size={16} aria-hidden="true" /> Previous</button>
                <span>Page {currentPage} of {totalPages}</span>
                <button type="button" className={styles.ghostBtn} disabled={currentPage >= totalPages} onClick={() => setPage(currentPage + 1)}>Next <ChevronRight size={16} aria-hidden="true" /></button>
              </div>
            )}
          </nav>
        </section>

        {data.items.cityCategories.length > 0 && (
          <section className={cx(styles.card, styles.flush)} aria-labelledby="city-urls-title">
            <div className={styles.cardBar}>
              <div>
                <h2 id="city-urls-title">City landing page URLs</h2>
                <p className={styles.subtle}>
                  {cityUrls?.total.toLocaleString() ?? data.metrics.cityPages.toLocaleString()} matching city/category URLs. Browse 50 at a time; metadata is generated from the same public route helpers.
                </p>
              </div>
              <a className={styles.ghostBtn} href="/sitemap.xml" target="_blank" rel="noreferrer">Open sitemap index <ExternalLink size={14} aria-hidden="true" /></a>
            </div>

            <div className={styles.toolbar}>
              <label className={styles.field}>
                <span>Course category</span>
                <select value={cityCategory || data.items.cityCategories[0].slug} onChange={(event) => { setCityCategory(event.target.value); setCityUrlPage(1); }}>
                  {data.items.cityCategories.map((category) => <option key={category.slug} value={category.slug}>{category.name}</option>)}
                </select>
              </label>
              <label className={styles.field}>
                <span>Country</span>
                <select value={cityCountry} onChange={(event) => { setCityCountry(event.target.value); setCityState(""); setCityUrlPage(1); }}>
                  <option value="">All countries</option>
                  {(cityUrls?.filters.countries ?? []).map((country) => <option key={country} value={country}>{country}</option>)}
                </select>
              </label>
              <label className={styles.field}>
                <span>State / region</span>
                <select value={cityState} onChange={(event) => { setCityState(event.target.value); setCityUrlPage(1); }}>
                  <option value="">All states</option>
                  {(cityUrls?.filters.states ?? []).map((state) => <option key={state} value={state}>{state}</option>)}
                </select>
              </label>
              <label className={styles.searchBox}>
                <Search size={16} aria-hidden="true" />
                <span className={styles.srOnly}>Filter city names</span>
                <input type="search" placeholder="Filter city name…" value={cityName} onChange={(event) => { setCityName(event.target.value); setCityUrlPage(1); }} />
              </label>
            </div>

            {cityUrlsError && <p className={styles.error} role="alert">{cityUrlsError}</p>}
            {cityUrlsLoading && <p className={styles.loading} role="status">Loading city URLs…</p>}
            {cityUrls && !cityUrlsLoading && (
              <>
                <div className={styles.tableWrap}>
                  <table className={styles.table}>
                    <thead><tr><th scope="col">City / generated H1</th><th scope="col">State / country</th><th scope="col">Metadata / indexing</th><th scope="col">Canonical URL</th><th scope="col">Sitemap</th><th scope="col">Open</th></tr></thead>
                    <tbody>
                      {cityUrls.urls.map((item) => (
                        <tr key={item.url}>
                          <td data-label="City / generated H1" className={styles.pageName}><strong>{item.city}</strong><span>{item.h1}</span></td>
                          <td data-label="State / country">{item.state}, {item.country}</td>
                          <td data-label="Metadata / indexing" className={styles.pageName}><strong>{item.metaTitle}</strong><span>{item.metaDescription}</span><span>{item.indexingDirective}{item.potentialLowValueRisk ? " · Potential low-value risk: no published indexable course evidence" : ""}</span></td>
                          <td data-label="Canonical URL" className={styles.fullUrl}><a href={item.canonicalUrl} target="_blank" rel="noreferrer">{item.canonicalUrl}</a></td>
                          <td data-label="Sitemap">{item.sitemapIncluded ? "Included" : "Not included"}</td>
                          <td data-label="Open"><a className={styles.iconLink} href={item.url} target="_blank" rel="noreferrer" aria-label={`Open ${item.city} city landing page`}><ExternalLink size={16} aria-hidden="true" /></a></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {cityUrls.urls.length === 0 && <p className={styles.empty}>No city URLs are available for this category.</p>}
                </div>
                <nav className={styles.pagination} aria-label="City landing URL pagination">
                  <span>Showing {(cityUrls.page - 1) * 50 + (cityUrls.urls.length ? 1 : 0)}–{(cityUrls.page - 1) * 50 + cityUrls.urls.length} of {cityUrls.total.toLocaleString()}</span>
                  <div className={styles.pager}>
                    <button type="button" className={styles.ghostBtn} disabled={cityUrls.page <= 1 || cityUrlsLoading} onClick={() => setCityUrlPage((value) => value - 1)}><ChevronLeft size={16} aria-hidden="true" /> Previous</button>
                    <span>Page {cityUrls.page} of {cityUrls.pages}</span>
                    <button type="button" className={styles.ghostBtn} disabled={cityUrls.page >= cityUrls.pages || cityUrlsLoading} onClick={() => setCityUrlPage((value) => value + 1)}>Next <ChevronRight size={16} aria-hidden="true" /></button>
                  </div>
                </nav>
              </>
            )}
          </section>
        )}
      </>}

      <FooterScene />
    </section>
  );
}