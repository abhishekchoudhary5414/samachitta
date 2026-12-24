import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BadgeCheck, Flower2, HeartHandshake, Languages, MessageCircle, Sparkles, Users, Wind } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { pageMetadata } from "@/lib/seo/metadata";
import CoachAvatar from "@/components/LifeCoaches/CoachAvatar";
import CoachChatLink from "@/components/LifeCoaches/CoachChatLink";
import { getSession } from "@/lib/auth";
import { getCoachChatHref } from "@/lib/messaging";
import Breadcrumb from "@/components/common/Breadcrumb";
import styles from "./coaches.module.css";

export const dynamic = "force-dynamic";
export const metadata: Metadata = pageMetadata("/coaches");

const steps = [
	{ Icon: HeartHandshake, title: "Share what matters", text: "Talk about your goals, what feels hard and what you hope to change." },
	{ Icon: Wind, title: "Find a steady practice", text: "Try meditation and mindfulness tools that fit your everyday life." },
	{ Icon: BadgeCheck, title: "Grow at your pace", text: "Reflect, adjust and keep going with encouraging support." },
];

// Golden-angle spiral spreads the leaves of one tuft naturally
const tuft = Array.from({ length: 30 }, (_, i) => {
	const r = 8.5 * Math.sqrt(i);
	const a = i * 2.4;
	return `translate(${(r * Math.cos(a)).toFixed(1)} ${(r * Math.sin(a) * 0.75).toFixed(1)}) rotate(${(i * 67) % 360}) scale(${0.55 + (i % 4) * 0.13})`;
});

const canopy = [
	[-70, -165, "Dark"], [68, -172, "Dark"], [0, -225, "Dark"], [-95, -200, "Mid"], [30, -170, "Mid"],
	[88, -212, "Mid"], [-38, -240, "Mid"], [-55, -215, "Light"], [18, -262, "Light"], [55, -232, "Light"],
] as const;

function Sky() {
	return (
		<svg className={styles.sky} viewBox="0 0 1440 620" preserveAspectRatio="xMidYMin slice" aria-hidden="true">
			<defs>
				<path id="lc-cloud" d="M20 50a22 22 0 0 1 8-43 34 34 0 0 1 62-2 26 26 0 0 1 36 21 13 13 0 0 1-4 24Z" />
				<path id="lc-leaf" d="M0 0C10-14 28-11 36 0 26 11 10 13 0 0Z" />
				<g id="lc-tuft">{tuft.map((t) => <use key={t} href="#lc-leaf" transform={t} />)}</g>
			</defs>
			<g transform="translate(1110 130)">
				<circle className={styles.sunHalo} r="90" />
				<path className={styles.rays} d="M0-78v-22M0 78v22M-78 0h-22M78 0h22M-55-55l-16-16M55 55l16 16M-55 55l-16 16M55-55l16-16" />
				<circle className={styles.sun} r="48" />
			</g>
			{[[90, 70], [580, 30], [920, 230]].map(([x, y]) => (
				<g key={x} transform={`translate(${x} ${y})`}><use href="#lc-cloud" className={styles.cloud} /></g>
			))}
			<g transform="translate(700 90)">
				<g className={styles.flock}>
					{[[0, 0], [52, 22], [96, -6]].map(([x, y]) => (
						<g key={x} transform={`translate(${x} ${y})`}><path className={styles.bird} d="M-16-6Q-6-12 0 0Q6-12 16-6Q6-7 0 5Q-6-7-16-6Z" /></g>
					))}
				</g>
			</g>
			{[180, 430, 660, 1010, 1330].map((x) => (
				<g key={x} transform={`translate(${x} 0)`}><use href="#lc-leaf" className={styles.falling} /></g>
			))}
		</svg>
	);
}

function Oak({ x, y, size }: { x: number; y: number; size: number }) {
	return (
		<g transform={`translate(${x} ${y}) scale(${size})`}>
			<path className={styles.trunk} d="M-44 6Q-16-4-15-50C-12-90-16-112-30-135Q-48-160-84-180L-78-188Q-40-172-16-146L-10-232L2-236L6-160Q28-188 66-206L74-198Q34-170 18-126C8-98 10-70 14-46Q18-6 46 6Q20 0 10 8Q0-4-12 8Q-22-2-44 6Z" />
			<path className={styles.bark} d="M-4-10Q4-55-4-112M7-30q-4-28 3-58M-9-70l-2-28" />
			<g className={styles.sway}>
				{canopy.map(([cx, cy, shade]) => (
					<g key={`${cx}${cy}`} transform={`translate(${cx} ${cy})`}><use href="#lc-tuft" className={styles[`leaf${shade}`]} /></g>
				))}
			</g>
		</g>
	);
}

function Pine({ x, y, size }: { x: number; y: number; size: number }) {
	return (
		<g transform={`translate(${x} ${y}) scale(${size})`}>
			<path className={styles.trunk} d="M-10 8L-6-50H6L10 8Z" />
			<g className={styles.sway}>
				<path className={styles.leafDark} d="M0-240L34-184L18-188L54-130L32-136L72-76L46-84L84-30Q42-44 0-30Q-42-44-84-30L-46-84L-72-76L-32-136L-54-130L-18-188L-34-184Z" />
				<path className={styles.leafMid} d="M0-240V-30Q-42-44-84-30L-46-84L-72-76L-32-136L-54-130L-18-188L-34-184Z" />
			</g>
		</g>
	);
}

function Deer({ x, y, flip = 1, stag = false }: { x: number; y: number; flip?: 1 | -1; stag?: boolean }) {
	return (
		<g transform={`translate(${x} ${y}) scale(${flip} 1)`} className={styles.animal}>
			<path className={styles.furShade} d="M-28-46Q-24-26-28 0h5q4-24 14-42ZM14-46L16 0h5l5-46Z" />
			<path className={styles.tail} d="M-42-64Q-58-66-54-50Q-46-52-40-56Z" />
			<path className={styles.fur} d="M-44-62C-40-80-16-78 4-73C16-70 26-76 32-86L44-60C42-44 30-36 18-37C2-33-18-35-32-37C-44-40-49-50-44-62ZM-40-50C-46-32-30-24-37 0h6C-28-20-18-24-16-42ZM28-48L29 0h6L42-52Z" />
			<g className={styles.graze}>
				<path className={styles.fur} d="M18-68C30-84 34-98 38-112C42-124 56-124 61-114L76-106Q80-98 68-97L56-98C52-84 50-68 42-52ZM42-116Q24-120 24-132Q42-134 49-118Z" />
				{stag && <path className={styles.antler} d="M47-120C40-136 30-140 26-156M36-138L22-140M32-146L36-160M55-120C58-138 72-142 72-160M63-138L78-142M69-148L62-162" />}
				<circle className={styles.eye} cx="58" cy="-110" r="2.6" />
				<circle className={styles.eye} cx="76" cy="-102" r="3" />
			</g>
			<path className={styles.spots} d="M-28-62h.1M-14-66h.1M-20-54h.1M0-62h.1M-6-52h.1" />
		</g>
	);
}

function Rabbit({ x, y, flip = 1 }: { x: number; y: number; flip?: 1 | -1 }) {
	return (
		<g transform={`translate(${x} ${y}) scale(${flip} 1)`} className={styles.animal}>
			<g className={styles.hop}>
				<path className={styles.rabbit} d="M10-32C-2-52 0-70 8-68s10 22 9 36ZM18-32c0-22 10-40 16-34s-2 24-9 36ZM-22-2C-28-26-4-34 12-24C16-38 36-36 36-22Q36-12 24-11Q24-4 30 0H10Q-6 4-22-2Z" />
				<path className={styles.blush} d="M9-61q6 10 5 22M31-60q-2 10-8 20M-12-4q0-14 14-14" />
				<circle className={styles.tail} cx="-24" cy="-12" r="7" />
				<circle className={styles.eye} cx="27" cy="-24" r="2.4" />
			</g>
		</g>
	);
}

function Swan({ x, y, flip = 1 }: { x: number; y: number; flip?: 1 | -1 }) {
	return (
		<g transform={`translate(${x} ${y}) scale(${flip} 1)`} className={styles.animal}>
			<g className={styles.swim}>
				<path className={styles.swan} d="M-48-20Q-34-16-20-18C-6-20 8-18 14-22C16-28 4-34 4-46C6-62 26-66 30-50L24-46C22-56 12-54 14-44C16-34 34-30 32-14C28 6-34 10-48-20Z" />
				<path className={styles.wing} d="M-34-17C-18-36 8-30 18-12C4-2-22-2-34-17ZM-22-13Q-6-20 8-10" />
				<path className={styles.beak} d="M28-53L42-46L26-44Z" />
				<circle className={styles.eye} cx="23" cy="-52" r="2" />
			</g>
		</g>
	);
}

function Landscape() {
	return (
		<svg className={styles.landscape} viewBox="0 0 1440 480" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
			<path className={styles.hillFar} d="M0 320L210 150L330 250L520 90L720 270L900 130L1070 260L1240 120L1440 290V480H0Z" />
			<path className={styles.snow} d="M520 90L474 130L505 124L522 142L540 122L572 137ZM1240 120L1197 154L1227 148L1243 166L1262 146L1288 160Z" />
			<path className={styles.hillMid} d="M0 340Q180 240 380 320T760 300T1120 310T1440 280V480H0Z" />
			<path className={styles.rock} d="M620 420L648 300L668 232L700 222H748L776 240L800 330L836 420Z" />
			<path className={styles.fall} d="M702 224H744L762 420H688Z" />
			<path className={styles.flow} d="M712 226L702 420M724 226V420M734 226L748 420" />
			<path className={styles.hillNear} d="M0 375Q300 330 620 408H840Q1140 330 1440 372V480H0Z" />
			<Pine x={70} y={392} size={1.05} />
			<Pine x={190} y={385} size={0.75} />
			<Oak x={390} y={388} size={0.95} />
			<Oak x={1040} y={386} size={1.05} />
			<Pine x={1250} y={384} size={0.8} />
			<Pine x={1370} y={394} size={1.1} />
			<path className={styles.water} d="M0 424Q180 408 360 424T720 420T1080 424T1440 418V480H0Z" />
			<path className={styles.ripple} d="M120 450h110m170 14h90m130-18h60m90 6h130m120 12h100m130-20h120" />
			<ellipse className={styles.foam} cx="725" cy="421" rx="52" ry="9" />
			<Deer x={520} y={420} stag />
			<Deer x={925} y={418} flip={-1} />
			<Rabbit x={300} y={424} />
			<Rabbit x={1140} y={422} flip={-1} />
			<Swan x={650} y={458} />
			<Swan x={815} y={450} flip={-1} />
			{[[470, 462], [970, 456]].map(([x, y]) => (
				<g key={x} transform={`translate(${x} ${y})`}>
					<path className={styles.pad} d="M0 0L30-5A32 9 0 1 1 22-8Z" />
					<path className={styles.lotus} d="M0-2C-8-10-6-20 0-24C6-20 8-10 0-2ZM0-2C-14 0-22-8-22-15C-12-18-3-12 0-2ZM0-2C14 0 22-8 22-15C12-18 3-12 0-2Z" />
				</g>
			))}
			{[[340, 300], [870, 270], [1150, 250]].map(([x, y]) => (
				<g key={x} transform={`translate(${x} ${y})`}>
					<g className={styles.flutter}>
						<path className={styles.wings} d="M0 0C-8-20-26-18-20-4C-26 8-8 12 0 0C8-20 26-18 20-4C26 8 8 12 0 0Z" />
						<path className={styles.bark} d="M0-8V8" />
					</g>
				</g>
			))}
		</svg>
	);
}

const PAGE_SIZE = 8;

export default async function CoachesPage({
	searchParams,
}: {
	searchParams: Promise<{ page?: string }>;
}) {
	const { page: pageParam } = await searchParams;
	const currentPage = Math.max(1, Number.parseInt(pageParam ?? "1", 10) || 1);

	const [coaches, totalCoaches, session] = await Promise.all([
		prisma.lifeCoach.findMany({
			where: { status: "ACTIVE" },
			orderBy: { createdAt: "asc" },
			skip: (currentPage - 1) * PAGE_SIZE,
			take: PAGE_SIZE,
			include: {
				user: { select: { name: true, email: true } },
				courses: { select: { course: { select: { title: true } } } },
				_count: { select: { assignments: true } },
			},
		}),
		prisma.lifeCoach.count({ where: { status: "ACTIVE" } }),
		getSession(),
	]);

	const totalPages = Math.max(1, Math.ceil(totalCoaches / PAGE_SIZE));

	return (
		<section className={styles.page} aria-labelledby="coaches-title">
			<Sky />
			<div className={styles.container}>
				<Breadcrumb items={[{ label: "Home", href: "/" }, { label: "Life Coaches" }]} />
				<header className={styles.hero}>
					<h1 id="coaches-title">Find the guide for your meditation journey</h1>
					<p>Our life coaches help you build a practice, find balance and move toward the change you want, one calm step at a time.</p>
					<details className={styles.breathe}>
						<summary><Wind size={16} aria-hidden="true" /> Take a calming breath</summary>
						<div className={styles.breathStage}>
							<span className={styles.orb} aria-hidden="true"><Flower2 size={28} /></span>
							<p className={styles.phases}><span>Breathe in</span><span>Breathe out</span></p>
						</div>
					</details>
				</header>

				<section id="our-coaches" className={styles.block} aria-labelledby="directory-title">
					<header className={styles.heading}>
						<h2 id="directory-title">Meet the coaches</h2>
						<p>{coaches.length > 0 ? <>Explore their approach and focus, or <Link href="/courses">browse courses to find your next step</Link>.</> : "New coach profiles are on the way."}</p>
					</header>

					{coaches.length > 0 ? (
						<>
						<div className={styles.grid}>
							{coaches.map((coach) => {
								const { name, email } = coach.user;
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
											<li><Users size={15} aria-hidden="true" />{(coach.studentsGuided ?? 0) + coach._count.assignments} students guided</li>
											<li><Languages size={15} aria-hidden="true" />{coach.languages.join(", ")}</li>
											{coach.courses.length > 0 && <li><Flower2 size={15} aria-hidden="true" />{coach.courses.map(({ course }) => course.title).join(", ")}</li>}
										</ul>
										<div className={styles.actions}>
											<Link href={`/dashboard?requestCoach=${encodeURIComponent(coach.id)}`} className={styles.button}>Request coach</Link>
											<CoachChatLink href={getCoachChatHref(email, session?.role)} coachEmail={email} className={styles.outline}><MessageCircle size={15} aria-hidden="true" /> Chat now</CoachChatLink>
											<Link href={`/coaches/${coach.id}`} className={styles.textLink}>View profile</Link>
										</div>
									</article>
								);
							})}
						</div>
						{totalPages > 1 && (
							<nav
								aria-label="Coaches pagination"
								style={{
									display: "flex",
									justifyContent: "center",
									alignItems: "center",
									gap: "0.75rem",
									marginTop: "2rem",
									flexWrap: "wrap",
								}}
							>
								{currentPage > 1 && (
									<Link href={`/coaches?page=${currentPage - 1}#our-coaches`} className={styles.outline}>
										Previous
									</Link>
								)}
								{Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => (
									<Link
										key={pageNum}
										href={`/coaches?page=${pageNum}#our-coaches`}
										className={pageNum === currentPage ? styles.button : styles.outline}
										aria-current={pageNum === currentPage ? "page" : undefined}
									>
										{pageNum}
									</Link>
								))}
								{currentPage < totalPages && (
									<Link href={`/coaches?page=${currentPage + 1}#our-coaches`} className={styles.outline}>
										Next
									</Link>
								)}
							</nav>
						)}
					</>
					) : (
						<div className={styles.empty}>
							<Flower2 size={32} aria-hidden="true" />
							<p>Tell us what support you need and our team will suggest a next step.</p>
							<Link href="/courses" className={styles.button}>Explore courses</Link>
						</div>
					)}
				</section>

				<section className={styles.block} aria-labelledby="how-title">
					<header className={styles.heading}><h2 id="how-title">How coaching supports you</h2></header>
					<ol className={styles.steps}>
						{steps.map(({ Icon, title, text }) => (
							<li key={title}><span><Icon size={26} aria-hidden="true" /></span><h3>{title}</h3><p>{text}</p></li>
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