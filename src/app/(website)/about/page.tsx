import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight, BookOpen, Briefcase, ChevronDown, CircleCheck, Compass, Eye, Flower2,
  Heart, Leaf, Palette, Sparkles, Sprout, Sun, Target, Wind, type LucideIcon,
} from "lucide-react";
import styles from "./About.module.css";
import BreathOrb from "./BreathOrb";

// TODO: replace with your real domain.
const SITE_URL = "https://www.samachitta.com";
const PAGE_URL = `${SITE_URL}/about`;
const TITLE = "About Samachitta | Meditation & Manifestation Courses";
const DESCRIPTION =
  "Samachitta offers beginner-friendly meditation and manifestation courses and 1-on-1 sessions online for people across the United States.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/about" },
  openGraph: { type: "website", url: "/about", siteName: "Samachitta", locale: "en_US", title: TITLE, description: DESCRIPTION },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION },
};

interface Item { Icon: LucideIcon; title: string; text: string }

const PERKS = ["Beginner-friendly", "Guided audio", "1-on-1 support"] as const;

const FACTS = [
  ["What we teach", "Meditation, breathwork and manifestation"],
  ["Formats", "Online courses and 1-on-1 sessions"],
  ["Who it’s for", "Beginners, busy professionals, creatives and seekers"],
  ["Where", "Online, for people across the United States"],
  ["Our approach", "Guided audio, reflection and supportive accountability"],
] as const;

const VALUES: readonly Item[] = [
  { Icon: Sparkles, title: "Our Name", text: "Sama means even and chitta means mind. Samachitta stands for a steady, balanced mind, and that is what we help you practice." },
  { Icon: Heart, title: "Meditation Philosophy", text: "You don’t need to empty your mind or do it perfectly. Meditation is a gentle, consistent space to notice your thoughts and come back to the present." },
  { Icon: Compass, title: "Manifestation Approach", text: "Clear intention works best with aligned daily action. We help you build habits that reflect the life you want, without unrealistic promises." },
  { Icon: BookOpen, title: "Teaching Method", text: "Every course and 1-on-1 session is structured, practical and beginner-friendly, with guided audio, reflection and supportive accountability." },
];

const OFFERS = [
  { Icon: Flower2, title: "Meditation", text: "Settle your nervous system and find calm in a busy day.", points: ["Guided audio practice", "Simple breathwork", "Beginner-friendly lessons"] },
  { Icon: Sun, title: "Manifestation", text: "Turn a clear intention into small, steady actions.", points: ["Intention setting", "Reflective journaling", "Supportive accountability"] },
];

const STEPS: readonly Item[] = [
  { Icon: Wind, title: "Breathe", text: "Settle your body with simple, guided breathwork." },
  { Icon: Eye, title: "Notice", text: "Observe thoughts and feelings without judging them." },
  { Icon: Compass, title: "Intend", text: "Choose one clear, honest intention to move toward." },
  { Icon: Sprout, title: "Act", text: "Take small daily steps that match your intention." },
];

const AUDIENCE: readonly Item[] = [
  { Icon: Briefcase, title: "Busy Professionals", text: "Short, practical tools to reset during a demanding day." },
  { Icon: Palette, title: "Creatives", text: "Build a calm, steady mind that makes space for ideas." },
  { Icon: Leaf, title: "Complete Beginners", text: "No experience needed. We start with the basics." },
  { Icon: Target, title: "Goal-Driven Seekers", text: "Turn a clear intention into aligned daily action." },
];

// Single source for the visible FAQ and the FAQPage structured data.
const FAQS = [
  { q: "What is Samachitta?", a: "Samachitta is a meditation and manifestation company that offers beginner-friendly online courses and 1-on-1 sessions for people across the United States. We teach simple, practical tools for inner calm, emotional clarity and a clear sense of purpose." },
  { q: "What does Samachitta mean?", a: "Samachitta comes from Sanskrit. Sama means even or balanced and chitta means mind, so the name stands for a steady, balanced mind. That is the quality our courses and sessions help you practice." },
  { q: "Do I need experience to start meditating?", a: "No. Every course and session is beginner-friendly. You don’t need to empty your mind or sit perfectly still. You learn simple breathwork and guided practices that you can begin with a few quiet minutes a day." },
  { q: "What is manifestation?", a: "Manifestation is the practice of setting a clear intention and backing it with aligned daily action. We teach it through intention setting, reflective journaling and supportive accountability, and we don’t promise guaranteed outcomes." },
  { q: "What is the difference between an online course and a 1-on-1 session?", a: "An online course gives you structured lessons with guided audio and reflection. A 1-on-1 session adds personal attention, so you can work on your own questions and goals with a teacher." },
  { q: "How long does it take to feel calmer?", a: "It varies from person to person. Some people notice small changes in how they respond to stress after practicing consistently, but results are not guaranteed. Short, regular practice usually matters more than long, occasional sessions." },
  { q: "Are your courses available across the United States?", a: "Yes. Our courses are online, so you can join from anywhere in the United States. You can also book a 1-on-1 session through our booking page." },
  { q: "Is meditation a substitute for medical or mental health care?", a: "No. Meditation and manifestation support everyday wellbeing, but they do not replace professional medical or mental health care. If you are struggling, please talk with a licensed professional." },
  { q: "How do I get started with Samachitta?", a: "Browse our online courses and choose the one that fits your goal, or book a 1-on-1 session if you would like personal guidance. Both start from where you are right now." },
] as const;

const ORG_ID = `${SITE_URL}/#organization`;

const JSON_LD = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": ORG_ID,
      name: "Samachitta",
      url: SITE_URL,
      description: DESCRIPTION,
      areaServed: { "@type": "Country", name: "United States" },
      knowsAbout: ["Meditation", "Manifestation", "Breathwork", "Mindfulness", "Journaling"],
    },
    {
      "@type": "AboutPage",
      "@id": `${PAGE_URL}#webpage`,
      url: PAGE_URL,
      name: TITLE,
      description: DESCRIPTION,
      inLanguage: "en-US",
      about: { "@id": ORG_ID },
      breadcrumb: { "@id": `${PAGE_URL}#breadcrumb` },
    },
    {
      "@type": "BreadcrumbList",
      "@id": `${PAGE_URL}#breadcrumb`,
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
        { "@type": "ListItem", position: 2, name: "About", item: PAGE_URL },
      ],
    },
    {
      "@type": "FAQPage",
      "@id": `${PAGE_URL}#faq`,
      mainEntity: FAQS.map(({ q, a }) => ({
        "@type": "Question",
        name: q,
        acceptedAnswer: { "@type": "Answer", text: a },
      })),
    },
  ],
};

/* ---------- SVG scene data ---------- */
const PETAL = "M0 0C-9 -10 -9 -26 0 -38C9 -26 9 -10 0 0Z";
const PETAL_ANGLES = [-62, -32, 0, 32, 62] as const;

/** Seamless wave that can slide by exactly two periods (1440 units). */
const wave = (base: number, amp: number, bottom: number) =>
  `M0 ${base}Q180 ${base - amp} 360 ${base}` +
  Array.from({ length: 7 }, (_, i) => `T${720 + i * 360} ${base}`).join("") +
  `V${bottom}H0Z`;

const BIRDS = [[300, 90], [370, 65], [440, 105]] as const;
const CLOUDS = [[220, 70], [760, 50], [1230, 85]] as const;
const PINES = [[110, 0.8], [170, 0.55], [1230, 0.6], [1300, 0.85]] as const;
const LOTUSES = [[330, 200, 0.8], [700, 206, 0.65], [1050, 200, 0.75]] as const;
const FIREFLIES = [[260, 90], [640, 120], [980, 80], [1240, 110]] as const;

/** Hero background scene: sunrise over layered mountains. Scales with width, never cropped. */
function Sunrise() {
  return (
    <svg className={styles.sunrise} viewBox="0 0 1440 300" preserveAspectRatio="xMidYMax meet" aria-hidden="true" focusable="false">
      <g transform="translate(720 190)">
        <circle className={styles.sunRing} r="150" />
        <circle className={styles.sunGlow} r="100" />
        <circle className={styles.sun} r="52" />
      </g>
      {CLOUDS.map(([x, y], i) => (
        <g key={x} transform={`translate(${x} ${y})`}>
          <g className={i % 2 ? styles.driftB : styles.driftA}>
            <ellipse className={styles.cloudShade} cy="8" rx="54" ry="12" />
            <ellipse className={styles.cloud} cx="-22" cy="-8" rx="26" ry="16" />
            <ellipse className={styles.cloud} cx="16" cy="-12" rx="30" ry="19" />
            <ellipse className={styles.cloud} cy="2" rx="54" ry="14" />
          </g>
        </g>
      ))}
      {BIRDS.map(([x, y], i) => (
        <g key={x} transform={`translate(${x} ${y})`}>
          <path className={styles.bird} data-i={i} d="M0 0Q8 -9 16 0Q24 -9 32 0" />
        </g>
      ))}
      <path className={styles.mountFar} d="M0 200L200 120L340 180L520 90L720 190L900 110L1100 190L1280 100L1440 170V300H0Z" />
      <path className={styles.mountMid} d="M0 250L240 170L420 230L660 160L880 240L1100 180L1300 240L1440 200V300H0Z" />
      <ellipse className={styles.mist} cx="500" cy="235" rx="520" ry="14" />
      <path className={styles.hill} d="M0 280Q360 225 720 268T1440 258V300H0Z" />
      <path className={styles.edge} d={wave(288, 10, 300)} />
    </svg>
  );
}

/** Closing background scene: pines, a lotus pond and fireflies. Scales with width, never cropped. */
function Pond() {
  return (
    <svg className={styles.pond} viewBox="0 0 1440 260" preserveAspectRatio="xMidYMax meet" aria-hidden="true" focusable="false">
      <path className={styles.mountFar} d="M0 120Q200 50 420 100T820 70T1180 100T1440 60V260H0Z" />
      <path className={styles.mountMid} d="M0 165Q260 100 520 150T1000 120T1440 145V260H0Z" />
      {PINES.map(([x, s]) => (
        <path key={x} className={styles.pine} transform={`translate(${x} 150) scale(${s})`} d="M0 -88L22 -48H11L30 -14H-30L-11 -48H-22Z" />
      ))}
      {FIREFLIES.map(([x, y], i) => (
        <g key={x} transform={`translate(${x} ${y})`}>
          <g className={styles.firefly} data-i={i}>
            <circle className={styles.fireflyGlow} r="11" />
            <circle className={styles.sun} r="2.4" />
          </g>
        </g>
      ))}
      <path className={styles.waveBack} d={wave(176, 22, 260)} />
      {LOTUSES.map(([x, y, s], i) => (
        <g key={x} transform={`translate(${x} ${y}) scale(${s})`}>
          <g className={styles.lotus} data-i={i}>
            <ellipse className={styles.pad} cy="3" rx="32" ry="7" />
            {PETAL_ANGLES.map((a) => (
              <path key={a} className={styles.petal} transform={`rotate(${a})`} d={PETAL} />
            ))}
            <circle className={styles.sun} cy="-8" r="4" />
          </g>
        </g>
      ))}
      <path className={styles.waveFront} d={wave(214, 18, 260)} />
    </svg>
  );
}

export default function AboutPage() {
  return (
    <div className={styles.page}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(JSON_LD).replace(/</g, "\\u003c") }}
      />

      <section className={styles.hero} aria-labelledby="about-title">
        <Sunrise />
        <div className={`container ${styles.heroGrid}`}>
          <div className={styles.copy}>
            <h1 id="about-title" className={styles.title}>A balanced mind, a life with intention</h1>
            <p className={styles.lead}>
              Samachitta is a meditation and manifestation company. We help people across the United
              States find inner calm, emotional clarity and a clear sense of purpose.
            </p>
            <ul className={styles.perks}>
              {PERKS.map((perk) => <li key={perk}><CircleCheck size={20} aria-hidden="true" />{perk}</li>)}
            </ul>
            <Link href="/courses" className={`btnPrimary ${styles.button}`}>
              Explore online courses <ArrowRight size={18} aria-hidden="true" />
            </Link>
          </div>
          <BreathOrb />
        </div>
      </section>

      <section className={`${styles.block} ${styles.plain}`} aria-labelledby="glance-title">
        <div className={`container ${styles.narrow} ${styles.glanceGrid}`}>
          <div>
            <h2 id="glance-title" className={`${styles.heading} ${styles.left}`}>What is Samachitta?</h2>
            <p className={styles.text}>
              Samachitta is a meditation and manifestation company that teaches beginner-friendly online
              courses and 1-on-1 sessions to people across the United States. The name joins{" "}
              <em>sama</em> (even) and <em>chitta</em> (mind) and points to a steady, balanced mind. Lessons
              combine guided audio, simple breathwork, reflective journaling and supportive accountability.
            </p>
            <p className={styles.text}>
              Whether you want to <Link href="/courses">learn meditation online</Link> through our courses or{" "}
              <Link href="/book-session">book a 1-on-1 session</Link> for personal guidance, every step
              starts from where you are right now.
            </p>
          </div>
          <dl className={styles.facts}>
            {FACTS.map(([term, detail]) => (
              <div key={term}><dt>{term}</dt><dd>{detail}</dd></div>
            ))}
          </dl>
        </div>
      </section>

      <section className={`${styles.block} ${styles.tint}`} aria-labelledby="offer-title">
        <div className={`container ${styles.narrow}`}>
          <h2 id="offer-title" className={styles.heading}>What we offer</h2>
          <div className={styles.offerGrid}>
            {OFFERS.map(({ Icon, title, text, points }) => (
              <article key={title} className={styles.offer}>
                <span className={styles.badge}><Icon size={28} strokeWidth={1.5} aria-hidden="true" /></span>
                <h3>{title}</h3>
                <p>{text}</p>
                <ul>{points.map((p) => <li key={p}><CircleCheck size={20} aria-hidden="true" />{p}</li>)}</ul>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className={`${styles.block} ${styles.plain}`} aria-labelledby="values-title">
        <div className={`container ${styles.narrow}`}>
          <h2 id="values-title" className={styles.heading}>Who we are</h2>
          <div className={styles.valueGrid}>
            {VALUES.map(({ Icon, title, text }) => (
              <article key={title} className={styles.value}>
                <Icon size={32} strokeWidth={1.5} aria-hidden="true" />
                <h3>{title}</h3>
                <p>{text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className={`${styles.block} ${styles.tint}`} aria-labelledby="journey-title">
        <div className={`container ${styles.narrow}`}>
          <h2 id="journey-title" className={styles.heading}>Your practice, step by step</h2>
          <ol className={styles.steps}>
            {STEPS.map(({ Icon, title, text }, i) => (
              <li key={title} className={styles.step}>
                <span className={styles.stepBadge}>
                  <Icon size={28} strokeWidth={1.5} aria-hidden="true" />
                  <span className={styles.stepNum} aria-hidden="true">{i + 1}</span>
                </span>
                <h3>{title}</h3>
                <p>{text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className={`${styles.block} ${styles.plain}`} aria-labelledby="audience-title">
        <div className={`container ${styles.narrow}`}>
          <h2 id="audience-title" className={styles.heading}>Who Samachitta is for</h2>
          <div className={styles.audList}>
            {AUDIENCE.map(({ Icon, title, text }) => (
              <article key={title} className={styles.aud}>
                <span className={styles.badge}><Icon size={24} strokeWidth={1.5} aria-hidden="true" /></span>
                <div>
                  <h3>{title}</h3>
                  <p>{text}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className={`${styles.block} ${styles.tint}`} aria-labelledby="faq-title">
        <div className={`container ${styles.narrow} ${styles.faqGrid}`}>
          <h2 id="faq-title" className={`${styles.heading} ${styles.left}`}>Frequently asked questions</h2>
          <div className={styles.faqList}>
            {FAQS.map(({ q, a }) => (
              <details key={q} className={styles.faqItem}>
                <summary>
                  <h3>{q}</h3>
                  <ChevronDown className={styles.chev} size={22} aria-hidden="true" />
                </summary>
                <p>{a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className={`${styles.block} ${styles.mission}`} aria-labelledby="mission-title">
        <Pond />
        <div className={`container ${styles.intro}`}>
          <h2 id="mission-title" className={styles.heading}>Mission &amp; vision</h2>
          <p className={styles.lead}>
            Our mission is to make grounded meditation and personal growth accessible to busy
            professionals, creatives and seekers across the United States, so you can lead a
            calmer, more aligned life.
          </p>
          <div className={styles.actions}>
            <Link href="/courses" className={`${styles.button} ${styles.solid}`}>
              Explore online courses <ArrowRight size={18} aria-hidden="true" />
            </Link>
            <Link href="/book-session" className={`${styles.button} ${styles.outline}`}>
              Book a 1-on-1 session
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}