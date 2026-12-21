"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
	ArrowDownRight, ArrowUpRight, CheckCircle2, ChevronLeft, ChevronRight, CircleAlert,
	Download, ExternalLink, GraduationCap, IndianRupee, Percent, RefreshCw, Users,
} from "lucide-react";
import styles from "./ReportingSettings.module.css";

type Status = { status: string; message: string; portalUrl: string };
type Source = "organic" | "direct" | "social" | "referral";
type Row = Record<Source, number> & { date: string; enrollments: number; revenue: number };
type Metric = "visitors" | "enrollments" | "revenue";
type SortKey = "date" | Metric;
type Point = Record<Metric, number> & { date: string };

/** Expected response: { rows: Row[] }, one row per day, oldest first. */
const REPORTS_URL = "/api/admin/reports";

const integrations = [
	["search-console", "Google Search Console", "search-console", "https://search.google.com/search-console"],
	["analytics", "Google Analytics", "google-analytics", "https://analytics.google.com"],
	["analytics-admin", "Google Analytics Admin", "google-analytics-admin", "https://analytics.google.com"],
	["tag-manager", "Google Tag Manager", "google-tag-manager", "https://tagmanager.google.com"],
].map(([key, name, slug, portal]) => ({ key, name, portal, url: `/api/admin/${slug}/status` }));

const ranges = [["1 day", 1], ["7 days", 7], ["30 days", 30], ["90 days", 90], ["All", 0]] as const;
const sources: Source[] = ["organic", "direct", "social", "referral"];
const metrics: Metric[] = ["visitors", "enrollments", "revenue"];
const icons = { visitors: Users, enrollments: GraduationCap, revenue: IndianRupee };

const number = new Intl.NumberFormat("en-IN");
const money = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });
const format = (metric: Metric, value: number) => (metric === "revenue" ? money : number).format(value);
const day = (date: string) => new Date(date).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
const visitorsOf = (row: Row) => sources.reduce((sum, key) => sum + row[key], 0);
const total = (points: Point[], metric: Metric) => points.reduce((sum, p) => sum + p[metric], 0);
const toPoint = (row: Row): Point => ({
	date: row.date, visitors: visitorsOf(row), enrollments: row.enrollments, revenue: row.revenue,
});

const sampleRows = (): Row[] =>
	Array.from({ length: 180 }, (_, i) => {
		const date = new Date();
		date.setDate(date.getDate() - (179 - i));
		const wave = (seed: number, base: number) =>
			Math.round(base * (1 + 0.3 * Math.sin((i + seed) / 5) + i / 300));
		const enrollments = wave(3, 6);
		return {
			date: date.toISOString().slice(0, 10),
			organic: wave(0, 120), direct: wave(9, 70), social: wave(17, 55), referral: wave(25, 30),
			enrollments, revenue: enrollments * 1499,
		};
	});

/** Splits values into at most `size` buckets so long ranges stay readable. */
const bucket = (values: number[], size = 30) => {
	const step = Math.max(1, Math.ceil(values.length / size));
	return Array.from({ length: Math.ceil(values.length / step) }, (_, i) =>
		values.slice(i * step, (i + 1) * step).reduce((a, b) => a + b, 0));
};

function Line({ values, className }: { values: number[]; className: string }) {
	const max = Math.max(...values, 1);
	const list = values.length === 1 ? [values[0], values[0]] : values;
	const path = list
		.map((v, i) => `${i ? "L" : "M"}${(i / Math.max(list.length - 1, 1)) * 100},${38 - (v / max) * 34}`)
		.join(" ");
	return (
		<svg viewBox="0 0 100 40" preserveAspectRatio="none" className={className} aria-hidden="true">
			<path d={`${path} L100,40 L0,40 Z`} className={styles.area} />
			<path d={path} className={styles.line} />
		</svg>
	);
}

function Scene() {
	return (
		<div className={styles.scene} aria-hidden="true">
			<svg viewBox="0 0 800 600" preserveAspectRatio="xMidYMid slice" className={styles.sky}>
				<circle cx="680" cy="90" r="38" className={styles.sun} />
				{[[80, 40], [260, 10], [470, 80], [720, 30]].map(([x, y], i) => (
					<g key={x} transform={`translate(${x} ${y})`}>
						<path d="M0 0q16-12 28 4q-14 14-28-4Z" className={`${styles.leaf} ${styles[`delay${i}`]}`} />
					</g>
				))}
			</svg>
			<svg viewBox="0 0 800 180" preserveAspectRatio="xMidYMax slice" className={styles.land}>
				<path d="M0 100Q150 30 320 95T620 80T800 70V180H0Z" className={styles.hillFar} />
				<path d="M0 135Q200 80 420 135T800 120V180H0Z" className={styles.hillNear} />
				{[0, 1, 2].map((i) => (
					<circle key={i} cx="400" cy="100" r="32" className={`${styles.breath} ${styles[`delay${i}`]}`} />
				))}
				<g className={styles.monk}>
					<circle cx="400" cy="76" r="10" />
					<path d="M400 88c-14 0-16 18-19 30l-20 12q-2 8 10 8h58q12 0 10-8l-20-12c-3-12-5-30-19-30Z" />
				</g>
				<path d="M0 158q50-10 100 0t100 0t100 0t100 0t100 0t100 0t100 0t100 0t100 0V180H0Z" className={styles.water} />
			</svg>
		</div>
	);
}

export default function ReportingSettings() {
	const [statuses, setStatuses] = useState<Record<string, Status>>({});
	const [checking, setChecking] = useState<string[]>([]);
	const [rows, setRows] = useState<Row[]>([]);
	const [sample, setSample] = useState(false);
	const [range, setRange] = useState<number>(30);
	const [metric, setMetric] = useState<Metric>("visitors");
	const [active, setActive] = useState<number | null>(null);
	const [sort, setSort] = useState<{ key: SortKey; asc: boolean }>({ key: "date", asc: false });
	const [page, setPage] = useState(1);
	const [size, setSize] = useState(7);
	const [auto, setAuto] = useState(false);
	const [issuesOnly, setIssuesOnly] = useState(false);

	const check = useCallback(async (item: (typeof integrations)[number]) => {
		setChecking((list) => [...list, item.key]);
		let result: Status = { status: "Error", message: "Could not run the connection check.", portalUrl: item.portal };
		try {
			const data = await (await fetch(item.url, { cache: "no-store" })).json();
			result = { status: data.status || "Error", message: data.message || "", portalUrl: data.portalUrl || item.portal };
		} catch {
			// keep the error result
		}
		setStatuses((all) => ({ ...all, [item.key]: result }));
		setChecking((list) => list.filter((key) => key !== item.key));
	}, []);

	const load = useCallback(async () => {
		integrations.forEach((item) => void check(item));
		try {
			const response = await fetch(REPORTS_URL, { cache: "no-store" });
			const data = await response.json();
			if (!response.ok || !Array.isArray(data.rows)) throw new Error("No report data");
			setRows(data.rows);
			setSample(false);
		} catch {
			setRows(sampleRows());
			setSample(true);
		}
	}, [check]);

	useEffect(() => {
		void load();
	}, [load]);

	useEffect(() => {
		if (!auto) return;
		const timer = setInterval(() => void load(), 60000);
		return () => clearInterval(timer);
	}, [auto, load]);

	const current = useMemo(() => (range ? rows.slice(-range) : rows), [rows, range]);
	const points = useMemo(() => current.map(toPoint), [current]);
	const previous = useMemo(() => (range ? rows.slice(-range * 2, -range).map(toPoint) : []), [rows, range]);

	const sorted = useMemo(
		() => [...points].sort((a, b) =>
			(sort.key === "date" ? a.date.localeCompare(b.date) : a[sort.key] - b[sort.key]) * (sort.asc ? 1 : -1)),
		[points, sort]
	);
	const pages = Math.max(1, Math.ceil(sorted.length / size));
	const safePage = Math.min(page, pages);

	const visitors = total(points, "visitors");
	const rate = (list: Point[]) => (total(list, "enrollments") / (total(list, "visitors") || 1)) * 100;
	const change = (now: number, before: number) => (before ? ((now - before) / before) * 100 : null);

	const cards = [
		...metrics.map((key) => ({
			label: key,
			Icon: icons[key],
			value: format(key, total(points, key)),
			delta: change(total(points, key), total(previous, key)),
			trend: bucket(points.map((p) => p[key])),
		})),
		{
			label: "conversion",
			Icon: Percent,
			value: `${rate(points).toFixed(2)}%`,
			delta: change(rate(points), rate(previous)),
			trend: points.map((p) => p.enrollments / (p.visitors || 1)),
		},
	];

	let offset = 25;
	const shares = sources.map((key) => {
		const value = current.reduce((sum, row) => sum + row[key], 0);
		const percent = (value / (visitors || 1)) * 100;
		const share = { key, value, percent, offset };
		offset -= percent;
		return share;
	});

	const bars = bucket(points.map((p) => p.enrollments));
	const barMax = Math.max(...bars, 1);
	const hovered = active === null ? undefined : points[active];
	const connected = integrations.filter((i) => statuses[i.key]?.status === "Connected").length;
	const shown = integrations.filter((i) => !issuesOnly || statuses[i.key]?.status !== "Connected");

	const exportCsv = () => {
		const csv = ["date,visitors,enrollments,revenue",
			...sorted.map((p) => [p.date, p.visitors, p.enrollments, p.revenue].join(","))].join("\n");
		const link = document.createElement("a");
		link.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
		link.download = `report-${range || "all"}.csv`;
		link.click();
		URL.revokeObjectURL(link.href);
	};

	return (
		<section className={styles.shell}>
			<Scene />
			<header className={styles.header}>
				<div>
					<h2>Reporting Settings</h2>
					<p>See how seekers find your meditation courses and check your Google connections.</p>
					{sample && <p className={styles.badge}>Sample data: the reports API is not returning results.</p>}
				</div>
				<div className={styles.actions}>
					<label>
						<input type="checkbox" checked={auto} onChange={(e) => setAuto(e.target.checked)} />
						Auto-refresh
					</label>
					<button type="button" onClick={exportCsv} disabled={!rows.length}>
						<Download size={16} /> Export CSV
					</button>
					<button type="button" className={styles.primary} onClick={() => void load()} disabled={checking.length > 0}>
						<RefreshCw size={16} className={checking.length ? styles.spin : undefined} /> Refresh
					</button>
				</div>
			</header>

			<div className={styles.tabs} role="group" aria-label="Date range">
				{ranges.map(([label, days]) => (
					<button type="button" key={label} aria-pressed={range === days}
						onClick={() => { setRange(days); setPage(1); setActive(null); }}>
						{label}
					</button>
				))}
			</div>

			<div className={styles.stats}>
				{cards.map(({ label, Icon, value, delta, trend }) => (
					<article key={label} className={styles.card}>
						<h3><Icon size={16} /> {label}</h3>
						<strong>{value}</strong>
						<small className={delta !== null && delta < 0 ? styles.down : styles.up}>
							{delta === null ? "No earlier period" : (
								<>
									{delta < 0 ? <ArrowDownRight size={14} /> : <ArrowUpRight size={14} />}
									{Math.abs(delta).toFixed(1)}% vs previous
								</>
							)}
						</small>
						<Line values={trend} className={styles.spark} />
					</article>
				))}
			</div>

			<div className={styles.grid}>
				<article className={`${styles.card} ${styles.wide}`}>
					<div className={styles.cardHead}>
						<h3>Daily trend</h3>
						<div className={styles.tabs}>
							{metrics.map((key) => (
								<button type="button" key={key} aria-pressed={metric === key} onClick={() => setMetric(key)}>{key}</button>
							))}
						</div>
					</div>
					<p aria-live="polite">
						{hovered ? `${day(hovered.date)}: ${format(metric, hovered[metric])}` : "Hover or tap the chart to see a day."}
					</p>
					<div className={styles.chart} onPointerLeave={() => setActive(null)}>
						<Line values={points.map((p) => p[metric])} className={styles.plot} />
						<div className={styles.hits}>
							{points.map((p, i) => (
								<button type="button" key={p.date} aria-label={`${day(p.date)}: ${format(metric, p[metric])}`}
									onPointerEnter={() => setActive(i)} onFocus={() => setActive(i)} onClick={() => setActive(i)} />
							))}
						</div>
					</div>
				</article>

				<article className={styles.card}>
					<h3>Traffic sources</h3>
					<svg viewBox="0 0 42 42" className={styles.donut} role="img" aria-label="Visitors by source">
						{shares.map((s) => (
							<circle key={s.key} cx="21" cy="21" r="15.915" className={styles[s.key]}
								strokeDasharray={`${s.percent} ${100 - s.percent}`} strokeDashoffset={s.offset} />
						))}
					</svg>
					<ul className={styles.legend}>
						{shares.map((s) => (
							<li key={s.key}>
								<svg width="10" height="10" className={styles[s.key]}><rect width="10" height="10" rx="3" /></svg>
								<span>{s.key}</span>
								<b>{number.format(s.value)} ({s.percent.toFixed(0)}%)</b>
							</li>
						))}
					</ul>
				</article>

				<article className={`${styles.card} ${styles.full}`}>
					<h3>Enrollments</h3>
					<svg viewBox={`0 0 ${bars.length * 10} 60`} preserveAspectRatio="none" className={styles.bars} role="img" aria-label="Enrollments over time">
						{bars.map((v, i) => (
							<rect key={i} x={i * 10 + 2} width="6" y={60 - (v / barMax) * 58} height={(v / barMax) * 58} rx="1">
								<title>{v} enrollments</title>
							</rect>
						))}
					</svg>
				</article>

				<article className={`${styles.card} ${styles.full}`}>
					<div className={styles.cardHead}>
						<h3>Daily report</h3>
						<label>
							Rows
							<select value={size} onChange={(e) => { setSize(Number(e.target.value)); setPage(1); }}>
								{[7, 15, 30].map((n) => <option key={n}>{n}</option>)}
							</select>
						</label>
					</div>
					<div className={styles.tableWrap}>
						<table>
							<thead>
								<tr>
									{(["date", ...metrics] as SortKey[]).map((key) => (
										<th key={key} aria-sort={sort.key === key ? (sort.asc ? "ascending" : "descending") : "none"}>
											<button type="button" onClick={() => { setSort({ key, asc: sort.key === key && !sort.asc }); setPage(1); }}>
												{key} {sort.key === key && (sort.asc ? "↑" : "↓")}
											</button>
										</th>
									))}
								</tr>
							</thead>
							<tbody>
								{sorted.slice((safePage - 1) * size, safePage * size).map((p) => (
									<tr key={p.date}>
										<td>{day(p.date)}</td>
										{metrics.map((key) => <td key={key}>{format(key, p[key])}</td>)}
									</tr>
								))}
							</tbody>
						</table>
					</div>
					<nav className={styles.pager} aria-label="Pagination">
						<button type="button" aria-label="Previous page" disabled={safePage === 1} onClick={() => setPage(safePage - 1)}><ChevronLeft size={16} /></button>
						<span>Page {safePage} of {pages}</span>
						<button type="button" aria-label="Next page" disabled={safePage === pages} onClick={() => setPage(safePage + 1)}><ChevronRight size={16} /></button>
					</nav>
				</article>
			</div>

			<div className={styles.cardHead}>
				<h3>Connections: {connected} of {integrations.length} healthy</h3>
				<label>
					<input type="checkbox" checked={issuesOnly} onChange={(e) => setIssuesOnly(e.target.checked)} />
					Issues only
				</label>
			</div>
			<div className={styles.connections}>
				{shown.map((item) => {
					const status = statuses[item.key];
					const busy = checking.includes(item.key);
					const ok = status?.status === "Connected";
					const Icon = ok ? CheckCircle2 : CircleAlert;
					return (
						<article key={item.key} className={styles.card}>
							<h3><Icon size={20} className={ok ? styles.up : styles.down} /> {item.name}</h3>
							<b>{busy ? "Checking…" : status?.status || "Not checked"}</b>
							<p>{status?.message || "No diagnostic result yet."}</p>
							<div className={styles.actions}>
								<button type="button" onClick={() => void check(item)} disabled={busy}>Test</button>
								<a href={status?.portalUrl || item.portal} target="_blank" rel="noreferrer">Open <ExternalLink size={13} /></a>
							</div>
						</article>
					);
				})}
				{!shown.length && <p>All connections are healthy.</p>}
			</div>

			<footer className={styles.card}>
				<h3>Reporting configuration</h3>
				<ul>
					<li>OAuth credentials remain server-side and are never displayed.</li>
					<li>Google reports are read-only.</li>
					<li>No Calendar, Meet or Drive operations are included.</li>
					<li>Reconcile internal traffic and Google Analytics as separate data sources.</li>
				</ul>
			</footer>
		</section>
	);
}