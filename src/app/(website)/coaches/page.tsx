import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BadgeCheck, Flower2, HeartHandshake, Languages, Sparkles, Users, Wind } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { pageMetadata } from "@/lib/seo/metadata";
import CoachAvatar from "@/components/LifeCoaches/CoachAvatar";
import styles from "./coaches.module.css";

export const dynamic = "force-dynamic";
export const metadata: Metadata = pageMetadata("/coaches");

const steps = [
  { Icon: HeartHandshake, title: "Share what matters", text: "Talk about your goals, what feels hard and what you hope to change." },
  { Icon: Wind, title: "Find a steady practice", text: "Try meditation and mindfulness tools that fit your everyday life." },
  { Icon: BadgeCheck, title: "Grow at your pace", text: "Reflect, adjust and keep going with encouraging support." },
];

function Sky() {
  return (
    <svg className={styles.sky} viewBox="0 0 1440 600" preserveAspectRatio="xMidYMin slice" aria-hidden="true">
      <defs>
        <path id="cloud" d="M20 50a22 22 0 0 1 8-43 34 34 0 0 1 62-2 26 26 0 0 1 36 21 13 13 0 0 1-4 24Z" />
        <path id="leaf" d="M0 0C14-14 30-8 32 0 22 14 6 12 0 0Z" />
      </defs>
      <circle className={styles.sunHalo} cx="1180" cy="120" r="85" />
      <circle className={styles.sun} cx="1180" cy="120" r="48" />
      {[[80, 60], [620, 30], [980, 210]].map(([x, y]) => (
        <g key={x} transform={`translate(${x} ${y})`}><use href="#cloud" className={styles.cloud} /></g>
      ))}
      {[[180, 0], [520, -20], [860, 10], [1320, -40]].map(([x, y]) => (
        <g key={x} transform={`translate(${x} ${y})`}><use href="#leaf" className={styles.leaf} /></g>
      ))}
      <g transform="translate(760 100)"><path className={styles.birds} d="M0 10q10-12 20 0 10-12 20 0M55 34q8-10 16 0 8-10 16 0" /></g>
    </svg>
  );
}

// Golden-angle spiral gives each tuft a natural, uneven spread of leaves
const tuft = Array.from({ length: 32 }, (_, i) => {
  const radius = 8 * Math.sqrt(i);
  const angle = i * 2.4;
  return `translate(${(radius * Math.cos(angle)).toFixed(1)} ${(radius * Math.sin(angle) * 0.8).toFixed(1)}) rotate(${(i * 67) % 360}) scale(${0.5 + (i % 4) * 0.12})`;
});

const canopy = [
  [-75, -175, "Dark"], [70, -185, "Dark"], [0, -235, "Dark"], [-25, -160, "Dark"],
  [-95, -205, "Mid"], [35, -175, "Mid"], [90, -220, "Mid"], [-40, -250, "Mid"],
  [-60, -225, "Light"], [20, -275, "Light"], [55, -240, "Light"],
] as const;

function Tree({ x, y, size }: { x: number; y: number; size: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${size})`}>
      <path className={styles.trunk} d="M-34 4Q-12-8-13-60L-16-120Q-40-150-80-172L-75-180Q-38-165-12-145L-8-235H4L6-155Q30-185 68-202L73-195Q30-165 14-120L13-60Q14-10 36 4Q8-4 0 3Q-12-4-34 4Z" />
      <path className={styles.bark} d="M-4-8Q2-60-5-118M6-25q-3-30 2-55" />
      <g className={styles.sway}>
        {canopy.map(([cx, cy, shade]) => (
          <g key={`${cx}${cy}`} transform={`translate(${cx} ${cy})`}><use href="#tuft" className={styles[`leaf${shade}`]} /></g>
        ))}
      </g>
    </g>
  );
}

const trees = [
  [720, 345, 0.55], [540, 350, 0.6], [900, 350, 0.6], [260, 365, 0.7], [1180, 362, 0.72],
  [390, 385, 0.8], [1045, 385, 0.82], [125, 400, 0.9], [1315, 402, 0.92],
] as const;

function Deer({ x, y, flip = 1 }: { x: number; y: number; flip?: 1 | -1 }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${flip} 1)`}>
      <path className={styles.deerLeg} d="M-26-30-30 0m14-28 3 28m28-28-3 28m17-32 6 32" />
      <ellipse className={styles.deer} cy="-40" rx="36" ry="18" />
      <g className={styles.graze}>
        <path className={styles.deer} d="M18-48 36-84 52-86 70-72 66-66 48-68 36-34Z" />
        <path className={styles.antler} d="M42-86q-6-16-16-22m12 12-2-16m16 26q2-18 14-24m-10 11 12 1" />
        <circle className={styles.eye} cx="52" cy="-77" r="2.5" />
      </g>
      <path className={styles.tail} d="M-34-48-46-56-38-38Z" />
    </g>
  );
}

function Rabbit({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <g className={styles.hop}>
        <path className={styles.rabbit} d="M8-30Q2-58 9-58t6 28Zm9 1q4-28 11-24t-4 27Z" />
        <ellipse className={styles.rabbit} cy="-12" rx="18" ry="13" />
        <circle className={styles.rabbit} cx="15" cy="-23" r="10" />
        <circle className={styles.tail} cx="-19" cy="-13" r="6" />
        <circle className={styles.eye} cx="19" cy="-25" r="2" />
      </g>
    </g>
  );
}

function Duck({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <g className={styles.swim}>
        <path className={styles.duck} d="M-26-12q4 18 28 14t20-18q-10 6-18 2 10-20-6-22t-10 20q-6 6-14 4Z" />
        <path className={styles.beak} d="m9-28 13 3-13 5Z" />
        <circle className={styles.eye} cx="3" cy="-28" r="2" />
      </g>
    </g>
  );
}

function Landscape() {
  return (
    <svg className={styles.landscape} viewBox="0 0 1440 460" aria-hidden="true">
      <defs>
        <g id="tuft">{tuft.map((transform) => <use key={transform} href="#leaf" transform={transform} />)}</g>
      </defs>
      <path className={styles.hillFar} d="M0 330 240 170l170 110 280-170 270 180 210-120 270 160v130H0Z" />
      <path className={styles.hillNear} d="M0 355q360-50 720-5t720-5v115H0Z" />
      {trees.map(([x, y, size]) => <Tree key={x} x={x} y={y} size={size} />)}
      <g transform="translate(720 350)">
        <g className={styles.float}>
          <circle className={styles.halo} cy="-5" r="62" />
          <path className={styles.hair} d="M-17-30a17 19 0 0 1 34 0l5 22h-44Z" />
          <circle className={styles.skin} cy="-28" r="13" />
          <path className={styles.robe} d="M0-13c-22 0-28 14-31 50h62C28 1 22-13 0-13Z" />
          <path className={styles.arm} d="M-23 2q-8 22-24 34M23 2q8 22 24 34" />
          <path className={styles.legs} d="M-58 52q14-25 58-18 44-7 58 18-58 14-116 0Z" />
        </g>
      </g>
      <Deer x={520} y={415} />
      <Deer x={940} y={415} flip={-1} />
      <Rabbit x={270} y={418} />
      <Rabbit x={1155} y={418} />
      <path className={styles.water} d="M0 425q360-20 720 0t720 0v35H0Z" />
      <path className={styles.ripple} d="M180 447h130m160-5h90m190 8h150m180-6h120" />
      <Duck x={620} y={442} />
      <Duck x={830} y={448} />
      {[[350, 290], [860, 250], [1100, 300]].map(([x, y]) => (
        <g key={x} transform={`translate(${x} ${y})`}>
          <g className={styles.butterfly}><path className={styles.beak} d="M0 0q-18-20-20-4t20 4q18-20 20-4T0 0Z" /></g>
        </g>
      ))}
      {Array.from({ length: 48 }, (_, i) => (
        <g key={i} transform={`translate(${i * 31} 430)`}><path className={styles.grass} d="M0 0q-2-18-12-28Q6-20 5-2 6-28 14-38q-4 22-2 38 5-18 15-23-7 11-8 23Z" /></g>
      ))}
    </svg>
  );
}

export default async function CoachesPage() {
  const coaches = await prisma.lifeCoach.findMany({
    where: { status: "ACTIVE" },
    orderBy: { createdAt: "asc" },
    include: {
      user: { select: { name: true } },
      courses: { select: { course: { select: { title: true } } } },
      _count: { select: { assignments: true } },
    },
  });

  return (
    <section className={styles.page} aria-labelledby="coaches-title">
      <Sky />
      <div className={styles.container}>
        <header className={styles.hero}>
          <div>
            <h1 id="coaches-title">Find the guide for your meditation journey</h1>
            <p className={styles.lead}>Our life coaches help you build a practice, find balance and move toward the change you want, one calm step at a time.</p>
            <a href="#our-coaches" className={styles.button}>Meet the coaches <ArrowRight size={16} aria-hidden="true" /></a>
            <details className={styles.breathe}>
              <summary><Wind size={16} aria-hidden="true" /> Take a calming breath</summary>
              <div className={styles.breathStage}>
                <span className={styles.orb} aria-hidden="true" />
                <p className={styles.phases}><span>Breathe in</span><span>Breathe out</span></p>
              </div>
            </details>
          </div>
        </header>

        <section id="our-coaches" className={styles.directory} aria-labelledby="directory-title">
          <header className={styles.heading}>
            <h2 id="directory-title">Meet the coaches</h2>
            <p>{coaches.length > 0 ? <>Explore their approach and focus, or <Link href="/courses">browse courses to find your next step</Link>.</> : "New coach profiles are on the way."}</p>
          </header>

          {coaches.length > 0 ? (
            <div className={styles.grid}>
              {coaches.map((coach) => {
                const { name } = coach.user;
                return (
                  <article key={coach.id} className={styles.card}>
                    <div className={styles.identity}>
                      <div className={styles.avatar}><CoachAvatar name={name} imageUrl={coach.profileImage} /></div>
                      <div>
                        <h3>{name}</h3>
                        <p>{coach.designation}</p>
                      </div>
                    </div>
                    <p>{coach.shortBio}</p>
                    {coach.specializations.length > 0 && (
                      <ul className={styles.tags} aria-label="Specializations">
                        {coach.specializations.slice(0, 4).map((tag) => <li key={tag}>{tag}</li>)}
                      </ul>
                    )}
                    <ul className={styles.facts}>
                      <li><Sparkles size={15} aria-hidden="true" />{coach.experienceYears}+ years of experience</li>
                      <li><Users size={15} aria-hidden="true" />{coach._count.assignments} students guided</li>
                      <li><Languages size={15} aria-hidden="true" />{coach.languages.join(", ")}</li>
                      {coach.courses.length > 0 && <li><Flower2 size={15} aria-hidden="true" />{coach.courses.map(({ course }) => course.title).join(", ")}</li>}
                    </ul>
                    <div className={styles.actions}>
                      <Link href={`/coaches/${coach.id}`} className={styles.textLink}>View profile</Link>
                      <Link href={`/dashboard?requestCoach=${encodeURIComponent(coach.id)}`} className={styles.button}>Request coach</Link>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className={styles.empty}>
              <Flower2 size={32} aria-hidden="true" />
              <p>Tell us what support you need and our team will suggest a next step.</p>
              <Link href="/courses" className={styles.button}>Explore courses</Link>
            </div>
          )}
        </section>

        <section aria-labelledby="how-title">
          <header className={styles.heading}><h2 id="how-title">How coaching supports you</h2></header>
          <ol className={styles.steps}>
            {steps.map(({ Icon, title, text }) => (
              <li key={title}><Icon size={28} aria-hidden="true" /><h3>{title}</h3><p>{text}</p></li>
            ))}
          </ol>
        </section>

        <aside className={styles.cta}>
          <div><h2>Not sure where to start?</h2><p>Tell us what you’re looking for and we’ll explore your options together.</p></div>
          <Link href="/courses" className={styles.button}>Explore courses <ArrowRight size={16} aria-hidden="true" /></Link>
        </aside>
      </div>
      <Landscape />
    </section>
  );
}