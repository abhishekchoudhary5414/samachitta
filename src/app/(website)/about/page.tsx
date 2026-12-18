import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight, BookOpen, Briefcase, ChevronDown, CircleCheck, Compass, Eye, Flower2, Heart,
  Laptop, Leaf, MapPin, Palette, Sparkles, Sprout, Sun, Target, Users, Wind, type LucideIcon,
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

const FACTS: readonly (readonly [LucideIcon, string, string])[] = [
  [Flower2, "What we teach", "Meditation, breathwork and manifestation"],
  [Laptop, "Formats", "Online courses and 1-on-1 sessions"],
  [Users, "Who it’s for", "Beginners, busy professionals, creatives and seekers"],
  [MapPin, "Where", "Online, for people across the United States"],
  [Compass, "Our approach", "Guided audio, reflection and supportive accountability"],
];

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
const range = (n: number) => Array.from({ length: n }, (_, i) => i);

const PETAL = "M0 0C-9 -10 -9 -26 0 -38C9 -26 9 -10 0 0Z";
const PETAL_ANGLES = [-62, -32, 0, 32, 62] as const;
const WINGS = [
  "M20 14C16 2 4 0 2 8C0 15 10 19 20 16Z",
  "M20 14C24 2 36 0 38 8C40 15 30 19 20 16Z",
  "M20 16C12 18 6 24 10 29C14 32 19 25 20 18Z",
  "M20 16C28 18 34 24 30 29C26 32 21 25 20 18Z",
] as const;

/** Seamless wave that can slide by exactly two periods (1440 units). */
const wave = (base: number, amp: number, bottom: number) =>
  `M0 ${base}Q180 ${base - amp} 360 ${base}` +
  Array.from({ length: 7 }, (_, i) => `T${720 + i * 360} ${base}`).join("") +
  `V${bottom}H0Z`;

const STAR = "M0 -7L2 -2L7 0L2 2L0 7L-2 2L-7 0L-2 -2Z";
const ARCS = [200, 184, 168, 152, 136, 120] as const;
const SPARKLES = [[240, 22, 1.1], [130, 40, 0.8], [350, 40, 0.9], [26, 150, 0.9], [454, 150, 0.8]] as const;
const BIRDS = [[300, 90], [370, 65], [440, 105]] as const;
const CLOUDS = [[220, 70], [760, 50], [1230, 85]] as const;
const LOTUSES = [[330, 200, 0.8], [700, 206, 0.65], [1050, 200, 0.75]] as const;
const FIREFLIES = [[260, 90], [640, 120], [980, 80], [1240, 110]] as const;

/* Foliage blobs as [x, y, rx, ry?]; a missing ry makes a circle. */
type Blob = readonly [number, number, number, number?];
type Leaves = Record<"dark" | "mid" | "light", readonly Blob[]>;
const OAK_LEAVES: Leaves = {
  dark: [[0, -160, 54], [-52, -140, 40], [52, -142, 42], [-34, -190, 38], [36, -194, 40], [0, -212, 34]],
  mid: [[-6, -166, 44], [-46, -146, 30], [48, -150, 32], [-30, -196, 28], [34, -198, 30], [2, -218, 24]],
  light: [[-24, -186, 22], [14, -212, 16], [-52, -152, 14], [30, -176, 14]],
};
const BIRCH_LEAVES: Leaves = {
  dark: [[0, -158, 34, 44], [-22, -136, 22, 28], [24, -138, 22, 28], [0, -190, 22, 24]],
  mid: [[-4, -164, 26, 36], [-18, -140, 15, 20], [20, -142, 15, 20], [0, -192, 14, 16]],
  light: [[-12, -178, 10, 16], [10, -150, 8, 12]],
};

/* A few trees frame each scene and leave the centre open: kind, x, base y, scale. */
const HERO_TREES = [
  { kind: "oak", x: 120, y: 272, s: 0.55 },
  { kind: "birch", x: 215, y: 270, s: 0.5 },
  { kind: "birch", x: 1225, y: 270, s: 0.5 },
  { kind: "oak", x: 1320, y: 272, s: 0.55 },
] as const;
const POND_TREES = [
  { kind: "oak", x: 120, y: 184, s: 0.6 },
  { kind: "birch", x: 225, y: 182, s: 0.55 },
  { kind: "birch", x: 1215, y: 182, s: 0.55 },
  { kind: "oak", x: 1320, y: 184, s: 0.6 },
] as const;

/* ---------- Scene parts ---------- */
function Blobs({ items, className }: { items: readonly Blob[]; className: string }) {
  return (
    <g className={className}>
      {items.map(([x, y, rx, ry]) => (
        <ellipse key={`${x},${y}`} cx={x} cy={y} rx={rx} ry={ry ?? rx} />
      ))}
    </g>
  );
}

function Foliage({ leaves }: { leaves: Leaves }) {
  return (
    <g className={styles.canopy}>
      <Blobs items={leaves.dark} className={styles.leavesDark} />
      <g className={styles.rustle}>
        <Blobs items={leaves.mid} className={styles.leavesMid} />
      </g>
      <Blobs items={leaves.light} className={styles.leavesLight} />
    </g>
  );
}

/** A broad oak with a forked trunk. */
function Oak() {
  return (
    <>
      <ellipse className={styles.treeShadow} cx="0" cy="2" rx="46" ry="6" />
      <path
        className={styles.trunk}
        d="M-17 2C-12 -22 -10 -52 -9 -82L-10 -100L-34 -128L-29 -132L-8 -112L-5 -160H5L6 -110L28 -138L33 -134L10 -98L10 -80C11 -52 13 -22 19 2Z"
      />
      <Foliage leaves={OAK_LEAVES} />
    </>
  );
}

/** A slender birch with pale bark. */
function Birch() {
  return (
    <>
      <ellipse className={styles.treeShadow} cx="0" cy="2" rx="22" ry="4" />
      <path className={styles.birchTrunk} d="M-5 2L-3 -90L-16 -128L-13 -130L-2 -110L-1 -150L3 -150L4 -108L16 -134L19 -131L5 -92L6 2Z" />
      <path className={styles.birchMark} d="M-4 -20H2M-3 -48H3M-4 -70H2" />
      <Foliage leaves={BIRCH_LEAVES} />
    </>
  );
}

const TREE_BY_KIND = { oak: Oak, birch: Birch } as const;

function Trees({ trees }: { trees: readonly { kind: keyof typeof TREE_BY_KIND; x: number; y: number; s: number }[] }) {
  return (
    <g className={styles.trees}>
      {trees.map(({ kind, x, y, s }) => {
        const Tree = TREE_BY_KIND[kind];
        return (
          <g key={x} transform={`translate(${x} ${y}) scale(${s})`}>
            <Tree />
          </g>
        );
      })}
    </g>
  );
}

/** A butterfly whose wings beat while it travels along one of the flight paths. */
function Butterfly({ x, y, path, tone }: { x: number; y: number; path: "hopRight" | "hopLeft" | "loopA" | "loopB"; tone: "wingGold" | "wingBlue" }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <g className={styles[path]}>
        <g transform="translate(-14 -11) scale(0.7)">
          <g className={styles.wings}>
            {WINGS.map((d) => (
              <path key={d} className={`${styles.wing} ${styles[tone]}`} d={d} />
            ))}
          </g>
          <ellipse className={styles.butterflyBody} cx="20" cy="18" rx="1.6" ry="7" />
        </g>
      </g>
    </g>
  );
}

/** A soft cloud made of overlapping ellipses. */
function CloudShape() {
  return (
    <>
      <ellipse className={styles.cloudShade} cy="8" rx="54" ry="12" />
      <ellipse className={styles.cloud} cx="-22" cy="-8" rx="26" ry="16" />
      <ellipse className={styles.cloud} cx="16" cy="-12" rx="30" ry="19" />
      <ellipse className={styles.cloud} cy="2" rx="54" ry="14" />
    </>
  );
}

/** Hero visual: a nature-toned rainbow that draws itself, resting on clouds, with sparkles and butterflies. */
function Rainbow() {
  return (
    <svg className={styles.rainbow} viewBox="0 0 480 270" aria-hidden="true" focusable="false">
      <g className={styles.arcs}>
        {ARCS.map((r) => (
          <path key={r} className={styles.arc} pathLength="1" d={`M${240 - r} 252A${r} ${r} 0 0 1 ${240 + r} 252`} />
        ))}
      </g>
      <g>
        {SPARKLES.map(([x, y, k]) => (
          <g key={x} transform={`translate(${x} ${y}) scale(${k})`}>
            <path className={styles.sparkle} d={STAR} />
          </g>
        ))}
      </g>
      {[80, 400].map((x, i) => (
        <g key={x} transform={`translate(${x} 252) scale(1.3)`}>
          <g className={i ? styles.nudgeB : styles.nudgeA}>
            <CloudShape />
          </g>
        </g>
      ))}
      <Butterfly x={120} y={150} path="loopA" tone="wingGold" />
      <Butterfly x={380} y={130} path="loopB" tone="wingBlue" />
    </svg>
  );
}

/** Hero background: a soft sunrise over layered mountains, with a few trees. Scales with width, never cropped. */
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
            <CloudShape />
          </g>
        </g>
      ))}
      <g className={styles.birds}>
        {BIRDS.map(([x, y]) => (
          <g key={x} transform={`translate(${x} ${y})`}>
            <path className={styles.bird} d="M0 0Q8 -9 16 0Q24 -9 32 0" />
          </g>
        ))}
      </g>
      <path className={styles.mountFar} d="M0 200L200 120L340 180L520 90L720 190L900 110L1100 190L1280 100L1440 170V300H0Z" />
      <path className={styles.mountMid} d="M0 250L240 170L420 230L660 160L880 240L1100 180L1300 240L1440 200V300H0Z" />
      <ellipse className={styles.mist} cx="500" cy="235" rx="520" ry="14" />
      <path className={styles.hill} d="M0 280Q360 225 720 268T1440 258V300H0Z" />
      <Trees trees={HERO_TREES} />
      <path className={styles.edge} d={wave(288, 10, 300)} />
    </svg>
  );
}

/** Closing background: a calm lake with lotus flowers, a few trees, fireflies and butterflies. */
function Pond() {
  return (
    <svg className={styles.pond} viewBox="0 0 1440 260" preserveAspectRatio="xMidYMax meet" aria-hidden="true" focusable="false">
      <path className={styles.mountFar} d="M0 120Q200 50 420 100T820 70T1180 100T1440 60V260H0Z" />
      <path className={styles.mountMid} d="M0 165Q260 100 520 150T1000 120T1440 145V260H0Z" />
      <Trees trees={POND_TREES} />
      <g className={styles.fireflies}>
        {FIREFLIES.map(([x, y]) => (
          <g key={x} transform={`translate(${x} ${y})`}>
            <g className={styles.firefly}>
              <circle className={styles.fireflyGlow} r="11" />
              <circle className={styles.sun} r="2.4" />
            </g>
          </g>
        ))}
      </g>
      <path className={styles.waveBack} d={wave(176, 22, 260)} />
      {LOTUSES.map(([x, y, s]) => (
        <g key={x} transform={`translate(${x} ${y}) scale(${s})`}>
          <g className={styles.lotus}>
            <ellipse className={styles.pad} cy="3" rx="32" ry="7" />
            {PETAL_ANGLES.map((a) => (
              <path key={a} className={styles.petal} transform={`rotate(${a})`} d={PETAL} />
            ))}
            <circle className={styles.sun} cy="-8" r="4" />
          </g>
        </g>
      ))}
      <Butterfly x={330} y={166} path="hopRight" tone="wingGold" />
      <Butterfly x={1050} y={168} path="hopLeft" tone="wingBlue" />
      <path className={styles.waveFront} d={wave(214, 18, 260)} />
    </svg>
  );
}

/** A few leaves drifting down behind a section. */
function Drift() {
  return (
    <div className={styles.drift} aria-hidden="true">
      {range(5).map((i) => (
        <Leaf key={i} size={28} strokeWidth={1.25} />
      ))}
    </div>
  );
}

function Heading({ id, left, children }: { id: string; left?: boolean; children: React.ReactNode }) {
  return (
    <header className={`${styles.head} ${left ? styles.headLeft : ""}`}>
      <span className={styles.ornament} aria-hidden="true">
        <Flower2 size={20} strokeWidth={1.5} />
      </span>
      <h2 id={id} className={styles.heading}>{children}</h2>
    </header>
  );
}

export default function AboutPage() {
  const [feature, ...values] = VALUES;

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
            <span className={styles.eyebrow}><Leaf size={16} aria-hidden="true" />About Samachitta</span>
            <h1 id="about-title" className={styles.title}>A balanced mind, a life with intention</h1>
            <p className={styles.lead}>
              Samachitta is a meditation and manifestation company. We help people across the United
              States find inner calm, emotional clarity and a clear sense of purpose.
            </p>
            <ul className={styles.perks}>
              {PERKS.map((perk) => <li key={perk}><CircleCheck size={18} aria-hidden="true" />{perk}</li>)}
            </ul>
            <div className={styles.actions}>
              <Link href="/courses" className={`${styles.btn} ${styles.solid}`}>
                Explore online courses <ArrowRight size={18} aria-hidden="true" />
              </Link>
              <Link href="/book-session" className={`${styles.btn} ${styles.outline}`}>
                Book a 1-on-1 session
              </Link>
            </div>
          </div>
          <div className={styles.heroVisual}>
            <Rainbow />
            <BreathOrb />
          </div>
        </div>
      </section>

      <section className={`${styles.block} ${styles.plain}`} aria-labelledby="glance-title">
        <div className={`container ${styles.narrow} ${styles.glanceGrid}`}>
          <div>
            <Heading id="glance-title" left>What is Samachitta?</Heading>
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
            {FACTS.map(([Icon, term, detail]) => (
              <div key={term} className={styles.fact}>
                <dt><Icon size={18} aria-hidden="true" />{term}</dt>
                <dd>{detail}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className={`${styles.block} ${styles.tint}`} aria-labelledby="offer-title">
        <Drift />
        <div className={`container ${styles.narrow}`}>
          <Heading id="offer-title">What we offer</Heading>
          <div className={styles.offerGrid}>
            {OFFERS.map(({ Icon, title, text, points }) => (
              <article key={title} className={styles.offer}>
                <span className={styles.badge}><Icon size={28} strokeWidth={1.5} aria-hidden="true" /></span>
                <h3>{title}</h3>
                <p>{text}</p>
                <ul>{points.map((p) => <li key={p}><CircleCheck size={20} aria-hidden="true" />{p}</li>)}</ul>
                <Link href="/courses" className={styles.more}>
                  Explore courses <ArrowRight size={18} aria-hidden="true" />
                </Link>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className={`${styles.block} ${styles.plain}`} aria-labelledby="values-title">
        <div className={`container ${styles.narrow}`}>
          <Heading id="values-title">Who we are</Heading>
          <div className={styles.valueGrid}>
            <article className={`${styles.value} ${styles.feature}`}>
              <span className={styles.valueIcon}><feature.Icon size={32} strokeWidth={1.5} aria-hidden="true" /></span>
              <h3>{feature.title}</h3>
              <p>{feature.text}</p>
              <p className={styles.equation} aria-hidden="true">
                <span><em>sama</em> even</span>
                <span><em>chitta</em> mind</span>
              </p>
            </article>
            {values.map(({ Icon, title, text }) => (
              <article key={title} className={styles.value}>
                <span className={styles.valueIcon}><Icon size={28} strokeWidth={1.5} aria-hidden="true" /></span>
                <div>
                  <h3>{title}</h3>
                  <p>{text}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className={`${styles.block} ${styles.tint}`} aria-labelledby="journey-title">
        <Drift />
        <div className={`container ${styles.narrow}`}>
          <Heading id="journey-title">Your practice, step by step</Heading>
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
          <Heading id="audience-title">Who Samachitta is for</Heading>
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
          <div className={styles.faqIntro}>
            <Heading id="faq-title" left>Frequently asked questions</Heading>
            <Link href="/book-session" className={`${styles.btn} ${styles.outline}`}>
              Book a 1-on-1 session
            </Link>
          </div>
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
          <Heading id="mission-title">Mission &amp; vision</Heading>
          <p className={styles.lead}>
            Our mission is to make grounded meditation and personal growth accessible to busy
            professionals, creatives and seekers across the United States, so you can lead a
            calmer, more aligned life.
          </p>
          <div className={styles.actions}>
            <Link href="/courses" className={`${styles.btn} ${styles.solid}`}>
              Explore online courses <ArrowRight size={18} aria-hidden="true" />
            </Link>
            <Link href="/book-session" className={`${styles.btn} ${styles.outline}`}>
              Book a 1-on-1 session
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}