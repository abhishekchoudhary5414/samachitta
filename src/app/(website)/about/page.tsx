import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight, BookOpen, Briefcase, ChevronDown, CircleCheck, Compass, Eye, Flower2,
  Heart, Leaf, Palette, Sparkles, Sprout, Sun, Target, Wind, type LucideIcon,
} from "lucide-react";
import styles from "./About.module.css";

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

interface Item {
  Icon: LucideIcon;
  title: string;
  text: string;
}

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

const turns = (count: number) => Array.from({ length: count }, (_, i) => (360 / count) * i);

function Mandala({ className }: { className: string }) {
  return (
    <svg className={`${styles.mandala} ${className}`} viewBox="-200 -200 400 400" aria-hidden="true">
      {[52, 108, 150, 190].map((r) => <circle key={r} r={r} />)}
      {turns(12).map((a) => (
        <path key={`p${a}`} className={styles.petal} transform={`rotate(${a})`} d="M0-52C26-78 20-104 0-128C-20-104-26-78 0-52Z" />
      ))}
      {turns(24).map((a) => (
        <path key={`o${a}`} transform={`rotate(${a})`} d="M-20-148Q0-206 20-148" />
      ))}
      {turns(36).map((a) => (
        <circle key={`d${a}`} className={styles.bead} transform={`rotate(${a})`} cy="-170" r="3" />
      ))}
    </svg>
  );
}

// Simple sun: one soft halo and a solid disc.
function SunMark({ r = 34 }: { r?: number }) {
  return (
    <>
      <circle className={styles.sunGlow} r={r * 1.6} />
      <circle className={styles.sun} r={r} />
    </>
  );
}

function Cloud({ x, y, className }: { x: number; y: number; className: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <g className={`${styles.cloud} ${className}`}>
        <ellipse className={styles.cloudShade} cy="8" rx="48" ry="12" />
        <ellipse cx="-20" cy="-8" rx="24" ry="15" />
        <ellipse cx="14" cy="-12" rx="28" ry="18" />
        <ellipse cy="2" rx="48" ry="14" />
      </g>
    </g>
  );
}

function Scene() {
  return (
    <div className={styles.sceneWrap}>
      <span className={styles.ring} aria-hidden="true" />
      <div className={styles.scene}>
        <svg viewBox="0 0 520 460" role="img" aria-label="A person meditating on a rock beside a calm lake at sunrise">
          <rect className={styles.sky} width="520" height="460" />
          <g transform="translate(400 100)"><SunMark /></g>
          <Cloud x={110} y={92} className={styles.driftA} />
          <Cloud x={300} y={58} className={styles.driftB} />

          <path className={styles.hillFar} d="M0 282Q90 205 190 250T380 238T520 268V460H0Z" />
          <path className={styles.hillNear} d="M0 332Q120 262 250 322T520 312V460H0Z" />

          <ellipse className={styles.lake} cx="262" cy="396" rx="200" ry="36" />
          <ellipse className={styles.lakeDeep} cx="262" cy="404" rx="150" ry="22" />
          {[0, 1, 2].map((i) => (
            <ellipse key={i} className={styles.ripple} style={{ animationDelay: `${i * -1.4}s` }} cx="262" cy="400" rx="60" ry="10" />
          ))}
          <path className={styles.ground} d="M0 412Q130 384 260 414T520 398V460H0Z" />

          <g className={styles.tree}>
            <rect className={styles.trunk} x="434" y="252" width="14" height="90" rx="5" />
            <circle className={styles.leafDark} cx="441" cy="232" r="40" />
            <circle className={styles.leafLight} cx="412" cy="254" r="27" />
            <circle className={styles.leafLight} cx="470" cy="254" r="27" />
          </g>

          <path className={styles.rock} d="M140 336Q150 298 205 296Q262 298 272 336Z" />
          <path className={styles.rockDark} d="M205 296Q262 298 272 336L236 336Q240 312 205 296Z" />

          <g className={styles.figure}>
            <circle className={styles.aura} cx="205" cy="256" r="66" />
            <circle className={styles.auraGlow} cx="205" cy="256" r="52" />
            <path className={styles.body} d="M205 250C180 250 172 286 168 300H242C238 286 230 250 205 250Z" />
            <ellipse className={styles.legs} cx="205" cy="300" rx="46" ry="9" />
            <ellipse className={styles.hands} cx="205" cy="288" rx="12" ry="5" />
            <circle className={styles.head} cx="205" cy="232" r="16" />
          </g>

          {[[60, 200], [96, 150], [330, 190], [290, 120]].map(([x, y], i) => (
            <circle key={x} className={styles.spark} style={{ animationDelay: `${i * -1.1}s` }} cx={x} cy={y} r="3" />
          ))}
        </svg>
      </div>
      <span className={`${styles.chip} ${styles.chipA}`}><Wind size={16} aria-hidden="true" />Breathe</span>
      <span className={`${styles.chip} ${styles.chipB}`}><Sparkles size={16} aria-hidden="true" />Intend</span>
    </div>
  );
}

function Waves() {
  return (
    <svg className={styles.waves} viewBox="0 0 1200 160" preserveAspectRatio="none" aria-hidden="true">
      <path className={styles.waveBack} d="M0 70Q150 30 300 70T600 70T900 70T1200 70V160H0Z" />
      <path className={styles.waveMid} d="M0 100Q150 66 300 100T600 100T900 100T1200 100V160H0Z" />
      <path className={styles.waveFront} d="M0 128Q150 100 300 128T600 128T900 128T1200 128V160H0Z" />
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
        <Mandala className={styles.heroMandala} />
        <div className={`container ${styles.heroGrid}`}>
          <div className={styles.copy}>
            <span className="sectionEyebrow">About Samachitta</span>
            <h1 id="about-title" className={styles.title}>A Balanced Mind, A Life With Intention</h1>
            <p className={styles.subtitle}>
              Samachitta is a meditation and manifestation company. We help people across the United
              States find inner calm, emotional clarity and a clear sense of purpose.
            </p>
            <ul className={styles.perks}>
              {PERKS.map((perk) => (
                <li key={perk}><CircleCheck size={18} aria-hidden="true" />{perk}</li>
              ))}
            </ul>
            <Link href="/courses" className={`btnPrimary ${styles.button}`}>
              Explore Online Courses <ArrowRight size={18} aria-hidden="true" />
            </Link>
          </div>
          <Scene />
        </div>
      </section>

      <section className={styles.glance} aria-labelledby="glance-title">
        <div className={`container ${styles.narrow} ${styles.glanceGrid}`}>
          <div>
            <h2 id="glance-title" className={`${styles.heading} ${styles.headingLeft}`}>What Is Samachitta?</h2>
            <p className={styles.answer}>
              Samachitta is a meditation and manifestation company that teaches beginner-friendly online
              courses and 1-on-1 sessions to people across the United States. The name joins{" "}
              <em>sama</em> (even) and <em>chitta</em> (mind) and points to a steady, balanced mind. Lessons
              combine guided audio, simple breathwork, reflective journaling and supportive accountability.
            </p>
            <p className={styles.answer}>
              Whether you want to <Link href="/courses">learn meditation online</Link> through our courses or{" "}
              <Link href="/book-session">book a 1-on-1 session</Link> for personal guidance, every step
              starts from where you are right now.
            </p>
          </div>
          <dl className={styles.facts}>
            {FACTS.map(([term, detail]) => (
              <div key={term}>
                <dt>{term}</dt>
                <dd>{detail}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className={styles.offers} aria-labelledby="offer-title">
        <Mandala className={styles.cornerLeft} />
        <Mandala className={styles.cornerRight} />
        <div className={`container ${styles.narrow}`}>
          <h2 id="offer-title" className={styles.heading}>What We Offer</h2>
          <div className={styles.offerGrid}>
            {OFFERS.map(({ Icon, title, text, points }) => (
              <article key={title} className={styles.offer}>
                <Icon className={styles.watermark} strokeWidth={0.6} aria-hidden="true" />
                <span className={styles.badge}><Icon size={30} strokeWidth={1.5} aria-hidden="true" /></span>
                <h3>{title}</h3>
                <p>{text}</p>
                <ul>
                  {points.map((point) => (
                    <li key={point}><CircleCheck size={18} aria-hidden="true" />{point}</li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className={styles.values} aria-labelledby="values-title">
        <Mandala className={styles.cornerRight} />
        <div className={`container ${styles.narrow}`}>
          <h2 id="values-title" className={styles.heading}>Who We Are</h2>
          <div className={styles.valueGrid}>
            {VALUES.map(({ Icon, title, text }, i) => (
              <article key={title} className={styles.value}>
                <span className={styles.num} aria-hidden="true">{String(i + 1).padStart(2, "0")}</span>
                <span className={styles.badge}><Icon size={26} strokeWidth={1.5} aria-hidden="true" /></span>
                <h3>{title}</h3>
                <p>{text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className={styles.journey} aria-labelledby="journey-title">
        <div className={`container ${styles.narrow}`}>
          <h2 id="journey-title" className={styles.heading}>Your Practice, Step by Step</h2>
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

      <section className={styles.audience} aria-labelledby="audience-title">
        <div className={`container ${styles.narrow}`}>
          <h2 id="audience-title" className={styles.heading}>Who Samachitta Is For</h2>
          <div className={styles.audGrid}>
            {AUDIENCE.map(({ Icon, title, text }) => (
              <article key={title} className={styles.aud}>
                <Icon size={30} strokeWidth={1.5} aria-hidden="true" />
                <h3>{title}</h3>
                <p>{text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className={styles.faq} aria-labelledby="faq-title">
        <div className="container">
          <h2 id="faq-title" className={styles.heading}>Frequently Asked Questions</h2>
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

      <section className={styles.mission} aria-labelledby="mission-title">
        <svg className={styles.missionSun} viewBox="-100 -100 200 200" aria-hidden="true">
          <SunMark r={30} />
        </svg>
        <div className={`container ${styles.intro}`}>
          <h2 id="mission-title" className={styles.heading}>Mission &amp; Vision</h2>
          <p className={styles.subtitle}>
            Our mission is to make grounded meditation and personal growth accessible to busy
            professionals, creatives and seekers across the United States, so you can lead a
            calmer, more aligned life.
          </p>
          <div className={styles.actions}>
            <Link href="/courses" className={`${styles.button} ${styles.solid}`}>
              Explore Online Courses <ArrowRight size={18} aria-hidden="true" />
            </Link>
            <Link href="/book-session" className={`${styles.button} ${styles.outline}`}>
              Book a 1-on-1 Session
            </Link>
          </div>
        </div>
        <Waves />
      </section>
    </div>
  );
}