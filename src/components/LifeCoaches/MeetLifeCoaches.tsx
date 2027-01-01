import Link from "next/link";
import SectionRetryButton from "@/components/common/SectionRetryButton";
import {
  ArrowRight,
  Award,
  BookOpen,
  Flower2,
  Languages,
  MessageCircle,
  Users,
} from "lucide-react";
import styles from "./MeetLifeCoaches.module.css";
import CoachAvatar from "./CoachAvatar";
import CoachChatLink from "./CoachChatLink";
import { getSession } from "@/lib/auth";
import { getCoachChatHref } from "@/lib/messaging";
import { unstable_rethrow } from "next/navigation";
import { getHomepageCoaches } from "@/lib/homepage-data";

/* ---------- Shared shapes ---------- */
const CLOUD = "M0 44Q-2 22 22 22Q28 0 54 6Q74 -8 92 12Q122 8 124 44Z";
const SPARKLE = "M0 -7L2 -2L7 0L2 2L0 7L-2 2L-7 0L-2 -2Z";
const LEAF = "M0 0C-8 -8 -8 -22 0 -30C8 -22 8 -8 0 0Z";
const PETAL = "M0 0C-9 -10 -9 -26 0 -38C9 -26 9 -10 0 0Z";
const PETAL_ANGLES = [-62, -32, 0, 32, 62] as const;
const MANDALA_ANGLES = [0, 30, 60, 90, 120, 150] as const;

/** Seamless wave, wide enough that a layer can slide by exactly two periods. */
const wave = (base: number, amp: number, bottom: number) =>
  `M0 ${base}Q180 ${base - amp} 360 ${base}` +
  Array.from({ length: 7 }, (_, i) => `T${720 + i * 360} ${base}`).join("") +
  `V${bottom}H0Z`;

const WAVE_BACK = wave(176, 22, 260);
const WAVE_FRONT = wave(214, 18, 260);

/* ---------- Scene data ---------- */
const SPARKLES = [[160, 90], [520, 200], [900, 70], [1320, 240]] as const;
const WISPS = [
  { x: 80, y: 110, s: 1 },
  { x: 700, y: 50, s: 0.85 },
] as const;
const FALLING_LEAVES = [200, 480, 840, 1180] as const;
const PINES = [
  { x: 120, s: 0.8 }, { x: 180, s: 0.55 }, { x: 240, s: 0.7 },
  { x: 1180, s: 0.7 }, { x: 1250, s: 0.55 }, { x: 1320, s: 0.85 },
] as const;
const LOTUSES = [
  { x: 330, y: 200, s: 0.8 },
  { x: 700, y: 206, s: 0.65 },
  { x: 1050, y: 200, s: 0.75 },
] as const;
const FIREFLIES = [[260, 90], [640, 120], [980, 80], [1240, 110]] as const;

function Pine({ x, y, s }: { x: number; y: number; s: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path className={styles.pine} d="M0 -88L22 -48H11L30 -14H-30L-11 -48H-22Z" />
    </g>
  );
}

function Lotus({ x, y, s, alt }: { x: number; y: number; s: number; alt: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <g className={`${styles.lotus} ${alt ? styles.lotusAlt : ""}`}>
        <ellipse className={styles.pad} cy="3" rx="32" ry="7" />
        {PETAL_ANGLES.map((a) => (
          <path key={a} className={styles.petal} transform={`rotate(${a})`} d={PETAL} />
        ))}
        <circle className={styles.lotusCore} cy="-8" r="4" />
      </g>
    </g>
  );
}

function Firefly({ x, y, slow }: { x: number; y: number; slow: boolean }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <g className={`${styles.firefly} ${slow ? styles.fireflySlow : ""}`}>
        <circle className={styles.fireflyGlow} r="11" />
        <circle className={styles.fireflyCore} r="2.4" />
      </g>
    </g>
  );
}

/** Background: turning mandala, drifting mist, sparkles and falling leaves. */
function SkyScene() {
  return (
    <svg data-ambient-motion className={styles.sky} viewBox="0 0 1440 600" preserveAspectRatio="xMidYMin slice" aria-hidden="true" focusable="false" suppressHydrationWarning>
      <g transform="translate(1240 170) scale(1.6)">
        <g className={styles.mandala}>
          {MANDALA_ANGLES.map((a) => (
            <ellipse key={a} rx="30" ry="80" transform={`rotate(${a})`} />
          ))}
          <circle r="86" />
          <circle r="54" />
        </g>
        <circle className={styles.dashRing} r="112" />
      </g>

      <g transform="translate(150 420) scale(1)">
        <g className={`${styles.mandala} ${styles.mandalaSmall}`}>
          {MANDALA_ANGLES.map((a) => (
            <ellipse key={a} rx="20" ry="52" transform={`rotate(${a})`} />
          ))}
          <circle r="56" />
        </g>
      </g>

      <g>
        {WISPS.map(({ x, y, s }) => (
          <g key={x} transform={`translate(${x} ${y}) scale(${s})`}>
            <path className={styles.wisp} d={CLOUD} />
          </g>
        ))}
      </g>

      <g className={styles.sparkles}>
        {SPARKLES.map(([x, y]) => (
          <g key={x} transform={`translate(${x} ${y})`}>
            <path className={styles.sparkle} d={SPARKLE} />
          </g>
        ))}
      </g>

      <g className={styles.leaves}>
        {FALLING_LEAVES.map((x) => (
          <g key={x} transform={`translate(${x} 10) scale(0.55)`}>
            <path className={styles.leaf} d={LEAF} />
          </g>
        ))}
      </g>
    </svg>
  );
}

/** Bottom: a rising sun, misty hills, pines, a lake with lotuses and fireflies. */
function LandscapeScene() {
  return (
    <svg data-ambient-motion className={styles.landscape} viewBox="0 0 1440 260" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false" suppressHydrationWarning>
      <circle className={styles.sunGlow} cx="720" cy="120" r="90" />
      <circle className={styles.sun} cx="720" cy="120" r="34" />

      <path className={styles.hillFar} d="M0 120Q200 50 420 100T820 70T1180 100T1440 60V260H0Z" />
      <path className={styles.hillMid} d="M0 165Q260 100 520 150T1000 120T1440 145V260H0Z" />
      {PINES.map((p) => (
        <Pine key={p.x} {...p} y={150} />
      ))}
      <ellipse className={styles.mist} cx="420" cy="160" rx="440" ry="16" />
      <ellipse className={`${styles.mist} ${styles.mistAlt}`} cx="1040" cy="172" rx="460" ry="14" />

      {FIREFLIES.map(([x, y], i) => (
        <Firefly key={x} x={x} y={y} slow={i % 2 === 1} />
      ))}

      <path className={styles.waveBack} d={WAVE_BACK} />
      {LOTUSES.map((lotus, i) => (
        <Lotus key={lotus.x} {...lotus} alt={i % 2 === 0} />
      ))}
      <path className={styles.waveFront} d={WAVE_FRONT} />
    </svg>
  );
}

export default async function MeetLifeCoaches() {
  let coaches: Awaited<ReturnType<typeof getHomepageCoaches>>;
  let session: Awaited<ReturnType<typeof getSession>>;
  try {
    [coaches, session] = await Promise.all([
      getHomepageCoaches(),
      getSession(),
    ]);
  } catch (error) {
    unstable_rethrow(error);
    console.error("Homepage life coaches failed to load", error);
    return (
      <section
        id="life-coaches"
        className={styles.section}
        aria-labelledby="meet-coaches-heading"
      >
        <div className={styles.container}>
          <div className={styles.header}>
            <h2 id="meet-coaches-heading" className={styles.heading}>
              Meet Your Life Coaches
            </h2>
            <p className={styles.subtitle}>
              Coach profiles could not be loaded right now.
            </p>
            <SectionRetryButton />
          </div>
        </div>
      </section>
    );
  }

  if (coaches.length === 0) {
    return null;
  }

  return (
    <section
      id="life-coaches"
      className={styles.section}
      aria-labelledby="meet-coaches-heading"
    >
      <SkyScene />
      <LandscapeScene />

      <div className={styles.container}>
        <div className={styles.header}>
          <span className={styles.eyebrow}>
            <Flower2 size={15} aria-hidden="true" />
            <span>Guided Support</span>
          </span>
          <h2 id="meet-coaches-heading" className={styles.heading}>
            Meet Your Life Coaches
          </h2>
          <p className={styles.subtitle}>
            Discover experienced guides who will help you develop mindfulness,
            inner balance, self-awareness, and personal growth.
          </p>
        </div>

        <div className={styles.grid}>
          {coaches.map((coach) => {
            const name = coach.user.name ?? "Life Coach";
            const courseTitles = coach.courses.map((c) => c.course.title).join(", ");
            const chatHref = getCoachChatHref(coach.user.email, session?.role);

            return (
              <article key={coach.id} className={styles.card}>
                <div className={styles.avatarWrap}>
                  <CoachAvatar name={name} imageUrl={coach.profileImage} />
                </div>

                <div className={styles.body}>
                  <h3 className={styles.name}>{name}</h3>
                  <p className={styles.designation}>{coach.designation}</p>
                  <p className={styles.bio}>{coach.shortBio}</p>

                  <ul className={styles.tags}>
                    {coach.specializations.slice(0, 3).map((spec) => (
                      <li key={spec} className={styles.tag}>
                        {spec}
                      </li>
                    ))}
                  </ul>

                  <ul className={styles.meta}>
                    <li>
                      <Award size={15} aria-hidden="true" />
                      {coach.experienceYears}+ yrs experience
                    </li>
                    <li>
                      <Languages size={15} aria-hidden="true" />
                      {coach.languages.join(", ")}
                    </li>
                    <li>
                      <Users size={15} aria-hidden="true" />
                      {(coach.studentsGuided ?? 0) + coach._count.assignments} students guided
                    </li>
                    {courseTitles && (
                      <li className={styles.courses}>
                        <BookOpen size={15} aria-hidden="true" />
                        <span>{courseTitles}</span>
                      </li>
                    )}
                  </ul>

                  <div className={styles.actions}>
                    <Link href={`/coaches/${coach.id}`} className={styles.profileBtn}>
                      View {name}&apos;s profile
                      <ArrowRight size={15} aria-hidden="true" />
                    </Link>
                    <CoachChatLink
                      href={chatHref}
                      coachEmail={coach.user.email}
                      className={styles.requestBtn}
                    >
                      <MessageCircle size={14} aria-hidden="true" />
                      Chat Now
                    </CoachChatLink>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
        {coaches.length > 0 && (
          <div style={{ display: "flex", justifyContent: "center", marginTop: "2rem" }}>
            <Link href="/coaches" className="btnSecondary">
              View More Coaches
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}