import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache, Suspense } from "react";
import { Award, BadgeCheck, ChevronDown, Clock, GraduationCap, Languages, Leaf, MessageCircle, Users } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { SITE_URL } from "@/lib/seo/config";
import { ogImageUrl } from "@/lib/seo/metadata";
import JsonLd from "@/components/seo/JsonLd";
import Breadcrumb from "@/components/common/Breadcrumb";
import { getSession } from "@/lib/auth";
import { getCoachChatHref } from "@/lib/messaging";
import CoachProfileAvatar from "./CoachProfileAvatar";
import CoachChatLink from "@/components/LifeCoaches/CoachChatLink";
import styles from "./CoachProfile.module.css";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }> };

// cache() shares one database query between metadata and page
const getCoach = cache((id: string) =>
  prisma.lifeCoach.findUnique({
    where: { id },
    include: {
      user: { select: { name: true, email: true } },
      courses: { include: { course: { select: { id: true, title: true, slug: true, durationLabel: true } } } },
      _count: { select: { assignments: true } },
    },
  })
);

const profileUrl = (id: string) => `${SITE_URL}/coaches/${encodeURIComponent(id)}`;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const coach = await getCoach(id);
  if (!coach || coach.status !== "ACTIVE") {
    return { title: "Coach profile unavailable", robots: { index: false, follow: false } };
  }

  const title = `${coach.user.name} | SamaChitta Life Coach`;
  const description = coach.shortBio.slice(0, 155);
  const url = profileUrl(id);
  const image = ogImageUrl(title, coach.designation, coach.profileImage);

  return {
    title: { absolute: title },
    description,
    alternates: { canonical: url },
    openGraph: { type: "profile", url, title, description, images: [{ url: image, width: 1200, height: 630, alt: `${coach.user.name} profile` }] },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}

export default function CoachProfilePage({ params }: Props) {
  return (
    <main className={styles.wrapper}>
      <SkyScene />
      <Suspense fallback={<ProfileSkeleton />}>
        <Profile params={params} />
      </Suspense>
      <LandScene />
    </main>
  );
}

async function Profile({ params }: Props) {
  const { id } = await params;
  const [coach, session] = await Promise.all([getCoach(id), getSession()]);
  if (!coach || coach.status !== "ACTIVE") notFound();

  const { name, email } = coach.user;
  const stats = [
    { Icon: Clock, value: `${coach.experienceYears}+`, label: "Years of experience" },
    { Icon: Users, value: (coach.studentsGuided ?? 0) + coach._count.assignments, label: "Students guided" },
    { Icon: Languages, value: coach.languages.join(", "), label: "Languages" },
  ];
  const details = [
    { Icon: Leaf, title: "Philosophy & approach", text: coach.philosophy },
    { Icon: GraduationCap, title: "Qualifications", text: coach.qualifications },
    { Icon: BadgeCheck, title: "Certifications", text: coach.certifications },
  ].filter((item) => item.text);

  return (
    <div className={styles.content}>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "ProfilePage",
          url: profileUrl(id),
          mainEntity: {
            "@type": "Person",
            name,
            jobTitle: coach.designation,
            description: coach.shortBio,
            image: coach.profileImage || undefined,
            knowsAbout: coach.specializations,
            knowsLanguage: coach.languages,
            ...(coach.qualifications && { hasCredential: coach.qualifications }),
            ...(coach.certifications && { award: coach.certifications }),
          },
        }}
      />
      <Breadcrumb items={[{ label: "Home", href: "/" }, { label: "Life Coaches", href: "/coaches" }, { label: name }]} />

      <header className={styles.hero}>
        <CoachProfileAvatar imageUrl={coach.profileImage} name={name} />
        <div className={styles.heroInfo}>
          <h1 className={styles.name}>{name}</h1>
          <p className={styles.designation}>{coach.designation}</p>
          <ul className={styles.tags}>
            {coach.specializations.map((s) => <li key={s}>{s}</li>)}
          </ul>
          <CoachChatLink href={getCoachChatHref(email, session?.role)} coachEmail={email} className={styles.chatBtn}>
            <MessageCircle size={18} aria-hidden="true" />
            Chat now
          </CoachChatLink>
        </div>
      </header>

      <dl className={styles.stats}>
        {stats.map(({ Icon, value, label }) => (
          <div key={label} className={styles.stat}>
            <Icon size={22} aria-hidden="true" />
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>

      <section className={styles.section}>
        <h2>About {name}</h2>
        <p className={styles.bodyText}>{coach.biography}</p>
        {details.map(({ Icon, title, text }, i) => (
          <details key={title} className={styles.detail} open={i === 0}>
            <summary>
              <Icon size={20} aria-hidden="true" />
              {title}
              <ChevronDown size={20} className={styles.chevron} aria-hidden="true" />
            </summary>
            <p className={styles.bodyText}>{text}</p>
          </details>
        ))}
      </section>

      {coach.courses.length > 0 && (
        <section className={styles.section}>
          <h2>Courses with {name}</h2>
          <div className={styles.courses}>
            {coach.courses.map(({ course }) => (
              <Link key={course.id} href={`/courses/${course.slug}`} className={styles.course}>
                <Award size={24} aria-hidden="true" />
                <h3>{course.title}</h3>
                <p><Clock size={15} aria-hidden="true" />{course.durationLabel}</p>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

function ProfileSkeleton() {
  return (
    <div className={styles.content} role="status" aria-label="Loading coach profile">
      <div className={styles.hero}>
        <div className={`${styles.bone} ${styles.boneAvatar}`} />
        <div className={styles.heroInfo}>
          {[styles.boneTitle, styles.boneLine, styles.boneLine, styles.boneButton].map((c, i) => (
            <div key={i} className={`${styles.bone} ${c}`} />
          ))}
        </div>
      </div>
      <div className={styles.stats}>
        {[0, 1, 2].map((i) => <div key={i} className={`${styles.bone} ${styles.boneBlock}`} />)}
      </div>
      <div className={`${styles.bone} ${styles.boneSection}`} />
    </div>
  );
}

const LEAF = "M0 0C8-12 22-10 26 0 18 11 6 10 0 0Z";

function SkyScene() {
  return (
    <svg className={styles.sky} viewBox="0 0 1200 420" preserveAspectRatio="xMidYMin slice" aria-hidden="true">
      <circle className={styles.halo} cx="1010" cy="110" r="78" />
      <circle className={styles.sun} cx="1010" cy="110" r="44" />
      {["translate(90 80)", "translate(520 40) scale(.7)", "translate(820 230) scale(.55)"].map((t) => (
        <g key={t} transform={t}>
          <path className={styles.cloud} d="M20 60a30 30 0 0 1 14-56 46 46 0 0 1 84-4 34 34 0 0 1 36 60Z" />
        </g>
      ))}
      <g className={styles.birds}>
        <path d="M300 130q12-12 24 0 12-12 24 0M360 165q9-9 18 0 9-9 18 0" />
      </g>
      {[60, 240, 700, 930, 1140].map((x) => (
        <g key={x} transform={`translate(${x} 20)`}>
          <path className={styles.fallingLeaf} d={LEAF} />
        </g>
      ))}
    </svg>
  );
}

function LandScene() {
  return (
    <svg className={styles.land} viewBox="0 0 1200 320" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <path className={styles.hillBack} d="M0 210 220 70 390 180 610 50 840 190 1010 100 1200 190V320H0Z" />
      <path className={styles.hillFront} d="M0 200Q200 140 420 215T850 205Q1030 150 1200 205V320H0Z" />
      <path className={styles.water} d="M0 250Q150 232 300 250T600 250T900 250T1200 250V320H0Z" />
      {[270, 290].map((y) => (
        <path key={y} className={styles.wave} d={`M0 ${y}q50-12 100 0t100 0 100 0 100 0 100 0 100 0 100 0 100 0 100 0 100 0 100 0 100 0`} />
      ))}
      <path className={styles.trunk} d="M140 262c14-45 0-75 24-112l-30-34 10-6 28 28 8-48h12l-4 55 34-24 7 9-38 33c-10 35-6 65 8 99Z" />
      <g className={styles.canopy}>
        <circle cx="132" cy="105" r="36" /><circle cx="184" cy="72" r="46" /><circle cx="232" cy="108" r="34" />
      </g>
      <g className={styles.stones}>
        <ellipse cx="990" cy="258" rx="62" ry="18" /><ellipse cx="994" cy="229" rx="44" ry="15" />
        <ellipse cx="988" cy="205" rx="30" ry="12" /><ellipse cx="992" cy="186" rx="17" ry="9" />
      </g>
      <g transform="translate(600 265)">
        <ellipse className={styles.ripple} rx="70" ry="14" />
        <ellipse className={styles.ripple} rx="70" ry="14" />
        <g className={styles.lotus}>
          <path d="M0 0C-22-20-18-44 0-62 18-44 22-20 0 0Z" />
          <path d="M0 0C-34-2-52-20-54-42-26-40-8-24 0 0ZM0 0C34-2 52-20 54-42 26-40 8-24 0 0Z" />
        </g>
      </g>
      {[330, 440, 760, 870, 1110].map((x, i) => (
        <circle key={x} className={styles.firefly} cx={x} cy={150 + (i % 3) * 30} r="4" />
      ))}
    </svg>
  );
}