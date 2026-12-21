import Link from "next/link";
import { ArrowRight, BookOpen, CalendarDays, ChevronDown, Clock3, Layers, MonitorPlay, Tag } from "lucide-react";
import JsonLd from "@/components/seo/JsonLd";
import { getRelatedSeoLinks } from "@/data/seo/seoInternalLinks";
import { SEO_AUTHORSHIP_NOTE } from "@/data/seo/seoConfig";
import type { SeoLandingData } from "@/lib/seo/generateSeoContent";
import { generateSeoLandingStructuredData } from "@/lib/seo/generateStructuredData";
import styles from "./SeoLandingView.module.css";

function formatPrice(price: number, currency: string) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency, maximumFractionDigits: 2 }).format(price);
}

const readable = (value: string) => value.replaceAll("_", " ").toLowerCase();
const unique = (values: string[]) => [...new Set(values)].join(", ");

const LEAVES = [
  ["leafDark", [[52, 92, 38], [100, 70, 48], [150, 94, 40], [100, 112, 44]]],
  ["leafMid", [[66, 74, 30], [122, 56, 34], [146, 108, 28], [62, 114, 26]]],
  ["leafLight", [[86, 48, 22], [52, 82, 16], [128, 84, 20], [104, 94, 15]]],
] as const;

/** Broadleaf tree drawn in a 200 x 220 box. */
function Tree() {
  return (
    <>
      <path className={styles.trunk} d="M88 220c10-32 10-60 6-84L62 108l5-4 30 20-3-48h8l4 40 30-30 6 4-34 40c-3 30 0 60 14 90-12-5-22-5-34 0Z" />
      {LEAVES.map(([tone, blobs]) => (
        <g key={tone} className={styles[tone]}>
          {blobs.map(([x, y, r]) => <circle key={`${x}-${y}`} cx={x} cy={y} r={r} />)}
        </g>
      ))}
    </>
  );
}

function Scene({ id, meditator = false }: { id: string; meditator?: boolean }) {
  return (
    <svg className={styles.scene} viewBox="0 0 1440 360" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={`${id}-hill`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" className={styles.stopLeaf} />
          <stop offset="1" className={styles.stopDeep} />
        </linearGradient>
        <linearGradient id={`${id}-water`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" className={styles.stopWater} />
          <stop offset="1" className={styles.stopWaterDeep} />
        </linearGradient>
      </defs>
      <path className={styles.farHill} d="M0 220C180 80 330 130 470 190S720 80 900 160s330-90 540 10v190H0Z" />
      <path fill={`url(#${id}-hill)`} d="M0 250c200-50 380-6 560 4s300-30 480-20 280-20 400 6v120H0Z" />
      {[[0, 60, 1.15], [215, 140, 0.65], [1055, 120, 0.75], [1215, 50, 1.2]].map(([x, y, scale]) => (
        <g key={x} transform={`translate(${x} ${y}) scale(${scale})`}>
          <g className={styles.sway}><Tree /></g>
        </g>
      ))}
      <path fill={`url(#${id}-water)`} d="M0 306c260-30 480 10 720-4s500-20 720 4v54H0Z" />
      <path className={styles.ripples} d="M130 336q40-8 80 0t80 0M620 344q40-6 80 0t80 0M1160 334q40-8 80 0t80 0" />

      {/* Deer */}
      <g transform="translate(430 292)">
        <path className={styles.legLine} d="M-28-42-32 0M-14-40-10 0M18-40 16 0M30-44 36 0" />
        <path className={styles.fur} d="M-42-58c10-20 50-14 70-12l12-36 16 2-6 40c-2 24-12 32-30 32h-38c-18 0-28-12-24-26Z" />
        <ellipse className={styles.fur} cx="54" cy="-108" rx="19" ry="11" transform="rotate(18 54 -108)" />
        <path className={styles.fur} d="m42-114-16-12 20 4ZM-40-60l-12-10 2 18Z" />
        <path className={styles.antler} d="M48-118c-8-14-6-24-14-32m12 16 14-14m-22 4-14-6m28 34c8-16 20-18 22-34m-10 16-8-12" />
        <path className={styles.belly} d="M-24-34q24 10 50-2-10 14-28 13t-22-11Z" />
        <circle className={styles.eye} cx="58" cy="-110" r="2" />
      </g>

      {/* Rabbit */}
      <g transform="translate(930 296)">
        <g className={styles.hop}>
          <path className={styles.rabbit} d="M-26 0c-6-26 14-38 34-28 2-10 10-14 18-10s10 16-2 21L14 0ZM12-32C2-54 4-64 10-62s10 16 9 30ZM22-33c2-24 10-32 14-28s-2 20-8 30Z" />
          <circle className={styles.belly} cx="-27" cy="-9" r="7" />
          <circle className={styles.eye} cx="24" cy="-26" r="2" />
        </g>
      </g>

      {/* Swan */}
      <g transform="translate(1035 328)">
        <g className={styles.float}>
          <path className={styles.swan} d="M-40-8-52-24l22 6c16-8 34-6 42 2 12-6 6-20 0-30s0-22 12-20 12 14 4 14-8 0-4 8c10 14 14 30 0 42-12 8-52 8-64-10Z" />
          <path className={styles.beak} d="m25-48 14 6-14 3Z" />
          <circle className={styles.eye} cx="20" cy="-48" r="1.8" />
        </g>
      </g>

      {/* Butterflies */}
      {[[555, 170], [870, 140]].map(([x, y]) => (
        <g key={x} transform={`translate(${x} ${y})`}>
          <path className={styles.butterfly} d="M0 0C-14-18-24-8-12 2-22 12-8 16 0 3 8 16 22 12 12 2 24-8 14-18 0 0Z" />
        </g>
      ))}

      {meditator && (
        <g transform="translate(720 292)">
          <g className={styles.aura}><circle cy="-60" r="70" /><circle cy="-60" r="98" /></g>
          <ellipse className={styles.rock} cy="8" rx="100" ry="20" />
          <path className={styles.robe} d="M-18-78c-15 6-20 24-21 52h78c-1-28-6-46-21-52-10 6-25 6-36 0Z" />
          <path className={styles.legs} d="M-68 0c4-28 40-26 68-20 28-6 64-8 68 20-20 14-48 8-68 2-20 6-48 12-68-2Z" />
          <path className={styles.arm} d="M-25-68c-18 14-20 34-30 54l24-2M25-68c18 14 20 34 30 54l-24-2" />
          <circle className={styles.skin} cy="-99" r="16" />
          <path className={styles.hair} d="M-16-99c-4-30 36-30 32 0-4-4-8-10-9-14-6 8-14 12-23 14Z" />
          <path className={styles.face} d="M-9-98q4 3 7 0M2-98q4 3 7 0M-4-90q4 3 8 0" />
        </g>
      )}
    </svg>
  );
}

function Sky() {
  return (
    <svg className={styles.sky} viewBox="0 0 1440 320" preserveAspectRatio="xMidYMin slice" aria-hidden="true" focusable="false">
      <circle className={styles.sunGlow} cx="1110" cy="90" r="76" />
      <circle className={styles.sun} cx="1110" cy="90" r="38" />
      <g className={styles.clouds}>
        <path d="M150 112c-30 0-30-34 4-34 2-30 46-40 62-14 26-18 56 2 48 24 34-2 34 24 4 24Z" />
        <path d="M820 70c-22 0-22-26 4-26 4-24 38-28 48-8 22-10 42 6 34 18 24 0 24 16 2 16Z" />
      </g>
      <path className={styles.birds} d="M960 140q10-10 20 0 10-10 20 0M1010 116q7-7 14 0 7-7 14 0M925 118q6-6 12 0 6-6 12 0" />
      <g className={styles.leaves}>
        <path d="M320 20q22 2 20 24-22-2-20-24Z" />
        <path d="M690 0q18 2 16 20-18-2-16-20Z" />
        <path d="M1310 40q22 2 20 24-22-2-20-24Z" />
      </g>
    </svg>
  );
}

export default function SeoLandingView({ data }: { data: SeoLandingData }) {
  const { page, courses, canonicalPath, categoryName, lastModified } = data;
  const faqs = page.questions ?? [];
  const steps = page.steps ?? [];
  const structuredData = generateSeoLandingStructuredData(page, canonicalPath, courses, lastModified);
  const updated = lastModified.toLocaleDateString("en-US", { dateStyle: "long", timeZone: "UTC" });
  const levels = [...new Set(courses.map((course) => String(course.level)))];
  const filterable = levels.length > 1 && levels.length <= 4;
  const sameCurrency = new Set(courses.map((course) => course.currency)).size === 1;
  const links = [
    ...getRelatedSeoLinks(page.category, page.slug, 5),
    { href: "/courses", label: "Browse all courses" },
    { href: "/about", label: "About SamaChitta" },
    { href: "/faq", label: "Help and FAQ" },
  ];
  const facts = courses.length
    ? [
        { Icon: BookOpen, label: "Published courses", value: String(courses.length) },
        { Icon: Layers, label: "Levels", value: levels.map(readable).join(", ") },
        { Icon: MonitorPlay, label: "Formats", value: unique(courses.map((course) => readable(course.deliveryType))) },
        ...(sameCurrency
          ? [{ Icon: Tag, label: "Starting price", value: formatPrice(Math.min(...courses.map((course) => course.price)), courses[0].currency) }]
          : []),
      ]
    : [];

  return (
    <>
      <JsonLd data={structuredData} />

      <header className={styles.hero}>
        <Sky />
        <div className={`container ${styles.heroInner}`}>
          <h1>{page.title}</h1>
          <p className={styles.lede}>{page.summary}</p>
          <Link className={`btnPrimary ${styles.button}`} href="/courses">Explore courses <ArrowRight size={17} aria-hidden="true" /></Link>
        </div>
        <Scene id="hero" meditator />
      </header>

      <div className={`container ${styles.answer}`}>
        <h2>The short answer</h2>
        <p>{page.answer}</p>
      </div>

      <nav className={styles.jump} aria-label="On this page">
        <a href="#courses">Courses</a>
        {steps.length > 0 && <a href="#steps">How to start</a>}
        {faqs.length > 0 && <a href="#faq">Questions</a>}
        <a href="#related">Related</a>
      </nav>

      <div className={`container ${styles.page}`}>
        <section className={styles.courses} aria-labelledby="courses">
          <h2 id="courses">Which {categoryName} courses can you compare?</h2>
          {facts.length > 0 && (
            <dl className={styles.facts}>
              {facts.map(({ Icon, label, value }) => (
                <div key={label}>
                  <dt><Icon size={16} aria-hidden="true" />{label}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
          )}
          {filterable && (
            <fieldset className={styles.filters}>
              <legend>Choose your level</legend>
              <label><input type="radio" name="level" value="all" defaultChecked />All levels</label>
              {levels.map((level, index) => (
                <label key={level}><input type="radio" name="level" value={index} />{readable(level)}</label>
              ))}
            </fieldset>
          )}
          <ul className={styles.list}>
            {courses.map((course) => {
              const originalPrice = course.originalPrice;
              const discounted = typeof originalPrice === "number" && originalPrice > course.price;
              return (
                <li className={styles.course} key={course.slug} data-level={levels.indexOf(String(course.level))}>
                  <div className={styles.cover}>
                    <svg viewBox="0 0 200 220" aria-hidden="true" focusable="false"><Tree /></svg>
                    <span className={styles.level}>{readable(String(course.level))}</span>
                    {discounted && <span className={styles.save}>Save {Math.floor((1 - course.price / originalPrice) * 100)}%</span>}
                  </div>
                  <div className={styles.info}>
                    <h3><Link href={`/courses/${encodeURIComponent(course.slug)}`}>{course.title}</Link></h3>
                    <p>{course.description}</p>
                    <ul className={styles.chips}>
                      <li><Clock3 size={15} aria-hidden="true" />{course.duration}</li>
                      <li><CalendarDays size={15} aria-hidden="true" />Sessions: {course.sessionCount}</li>
                      <li><MonitorPlay size={15} aria-hidden="true" />{readable(course.deliveryType)}</li>
                    </ul>
                  </div>
                  <div className={styles.buy}>
                    <p>
                      <strong>{formatPrice(course.price, course.currency)}</strong>
                      {discounted && <del aria-label={`Original price ${formatPrice(originalPrice, course.currency)}`}>{formatPrice(originalPrice, course.currency)}</del>}
                    </p>
                    <Link className={styles.viewCourse} href={`/courses/${encodeURIComponent(course.slug)}`}>
                      View Course <ArrowRight size={16} aria-hidden="true" />
                    </Link>
                  </div>
                </li>
              );
            })}
          </ul>
          {page.audience && <p>This guide is for {page.audience.toLowerCase()}. Check each course page for prerequisites, curriculum and enrollment availability.</p>}
        </section>

        {steps.length > 0 && (
          <section aria-labelledby="steps">
            <h2 id="steps">How to get started</h2>
            <ol className={styles.steps}>{steps.map((step) => <li key={step}>{step}</li>)}</ol>
          </section>
        )}

        {faqs.length > 0 && (
          <section className={styles.faq} aria-labelledby="faq">
            <h2 id="faq">Frequently asked questions</h2>
            <div className={styles.questions}>
              {faqs.map((item, index) => (
                <details className={styles.question} key={item.question} open={index === 0}>
                  <summary><h3>{item.question}</h3><ChevronDown size={18} aria-hidden="true" /></summary>
                  <p>{item.answer}</p>
                </details>
              ))}
            </div>
          </section>
        )}

        <section aria-labelledby="related">
          <h2 id="related">Explore related topics</h2>
          <ul className={styles.related}>
            {links.map((item) => <li key={item.href}><Link href={item.href}>{item.label}</Link></li>)}
          </ul>
          <p className={styles.meta}>
            {SEO_AUTHORSHIP_NOTE} {page.type === "learn" && "SamaChitta editorial content. "}
            Updated <time dateTime={lastModified.toISOString()}>{updated}</time>. Course facts come from the current public catalog.
          </p>
        </section>
      </div>
      <section className={styles.cta}>
        <div className={`container ${styles.ctaInner}`}>
          <h2>Continue learning online with SamaChitta</h2>
          <p>Compare course details and choose a program that fits your interests and experience.</p>
          <Link className={`btnPrimary ${styles.button}`} href="/courses">
            Browse all courses <ArrowRight size={17} aria-hidden="true" />
          </Link>
        </div>
        <Scene id="footer" />
      </section>
    </>
  );
}