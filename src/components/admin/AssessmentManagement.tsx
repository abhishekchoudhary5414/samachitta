"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import {
  Activity, ArrowDown, ArrowUp, Brain, Check, ChevronLeft, ChevronRight, ClipboardList, Download,
  Eye, Gauge, Loader2, Mail, MessageCircle, Pencil, Phone, Plus, RefreshCw, RotateCcw, Save, Search,
  ToggleLeft, ToggleRight, Trash2, Users, X,
} from "lucide-react";
import styles from "./AssessmentManagement.module.css";

type AdminQuestion = { id: string; questionText: string; questionOrder: number; category: string; isActive: boolean };
type AnswerOption = { label: string; score: number }
type AdminAssessment = {
  id: string;
  title: string;
  slug: string;
  description: string;
  totalQuestions: number;
  minimumScore: number;
  maximumScore: number;
  isActive: boolean;
  answerOptions?: AnswerOption[];
  questions: AdminQuestion[];
  _count: { attempts: number };
};
type Attempt = {
  id: string;
  userName: string;
  userEmail: string | null;
  userPhone: string | null;
  assessmentTitle: string;
  assessmentSlug: string;
  totalScore: number;
  maximumScore: number;
  resultCategory: string;
  completedAt: string;
};
type LoadResponse = {
  assessments?: AdminAssessment[];
  recentAttempts?: Attempt[];
  stats?: { totalAttempts: number; averageScore: number };
};
type AttemptSort = "newest" | "high" | "low";
type Segment = { label: string; value: number; cls: string };
type BarRow = { label: string; value: number };
type ResultDetail = {
  attemptId: string;
  assessmentTitle: string;
  totalScore: number;
  minimumScore: number;
  maximumScore: number;
  completedAt: string;
  category: { key: string; label: string; title: string; description: string };
  breakdown: Array<{ questionId: string; questionOrder: number; category: string; questionText: string; selectedAnswer: string; score: number }>;
  recommendations: Array<{ category: string; title: string; description: string; actionLabel: string; actionHref: string }>;
};

const API = "/api/admin/assessments";
const PAGE_SIZE = 8;
const MAX_OPTIONS = 10;
const DEFAULT_OPTIONS: AnswerOption[] = [
  { label: "Very Bad", score: 1 },
  { label: "Bad", score: 2 },
  { label: "Good", score: 3 },
  { label: "Very Good", score: 4 },
];
const SEGMENT_CLASSES = ["segA", "segB", "segC", "segD", "segE"] as const;
const CLOUDS = [
  { cls: "driftSlow", x: 160, y: 90, s: 1.1 },
  { cls: "driftMid", x: 620, y: 150, s: 0.8 },
  { cls: "driftFast", x: 960, y: 60, s: 0.65 },
];
const PETALS = [180, 420, 760, 1010, 1300];
const LOTUS = [
  { x: 300, y: 308, s: 1 },
  { x: 480, y: 330, s: 0.7 },
  { x: 960, y: 322, s: 0.85 },
  { x: 1150, y: 304, s: 1.1 },
];
const WAVE =
  "M0 30 Q90 0 180 30 T360 30 T540 30 T720 30 T900 30 T1080 30 T1260 30 T1440 30 T1620 30 T1800 30 T1980 30 T2160 30 T2340 30 T2520 30 T2700 30 T2880 30 V200 H0 Z";

/* ---------- Animated scenery ---------- */
function Cloud({ cls, x, y, s }: { cls: string; x: number; y: number; s: number }) {
  return (
    <g className={styles[cls]}>
      <g transform={`translate(${x} ${y}) scale(${s})`}>
        <ellipse className={styles.cloudShade} cx="0" cy="10" rx="64" ry="12" />
        <ellipse className={styles.cloud} cx="0" cy="0" rx="60" ry="20" />
        <circle className={styles.cloud} cx="-22" cy="-14" r="22" />
        <circle className={styles.cloud} cx="16" cy="-20" r="28" />
      </g>
    </g>
  );
}

function Tree({ x, y, s }: { x: number; y: number; s: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect className={styles.trunk} x="-6" y="-40" width="12" height="60" rx="4" />
      <g className={styles.sway}>
        <circle className={styles.crownDark} cx="0" cy="-70" r="38" />
        <circle className={styles.crownLight} cx="-24" cy="-48" r="26" />
        <circle className={styles.crownLight} cx="26" cy="-50" r="24" />
      </g>
    </g>
  );
}

function Lotus({ x, y, s }: { x: number; y: number; s: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <ellipse className={styles.pad} cx="0" cy="6" rx="46" ry="9" />
      <g className={styles.bloom}>
        {[-60, -30, 0, 30, 60].map((a) => (
          <ellipse key={a} className={styles.petal} cx="0" cy="-16" rx="8" ry="18" transform={`rotate(${a})`} />
        ))}
        <circle className={styles.lotusCore} cx="0" cy="-6" r="5" />
      </g>
    </g>
  );
}

function SceneTop() {
  return (
    <svg className={styles.sceneTop} viewBox="0 0 1440 320" preserveAspectRatio="xMidYMin slice" aria-hidden="true" focusable="false">
      <g>
        <circle className={styles.sunGlow} cx="1180" cy="110" r="120" />
        <circle className={styles.sun} cx="1180" cy="110" r="46" />
      </g>
      {CLOUDS.map((c) => <Cloud key={c.x} {...c} />)}
      {PETALS.map((x, i) => <ellipse key={x} className={styles.fallingPetal} cx={x} cy="-10" rx="5" ry="3" data-i={i} />)}
    </svg>
  );
}

function SceneBottom() {
  return (
    <svg className={styles.sceneBottom} viewBox="0 0 1440 360" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">
      <path className={styles.hillFar} d="M0 220 Q200 120 420 200 T820 190 T1180 170 T1440 210 V360 H0 Z" />
      <path className={styles.hillNear} d="M0 260 Q260 190 520 250 T1000 240 T1440 250 V360 H0 Z" />
      <Tree x={90} y={250} s={1.1} />
      <Tree x={210} y={262} s={0.8} />
      <Tree x={1250} y={255} s={1} />
      <Tree x={1360} y={268} s={0.75} />
      <rect className={styles.water} x="0" y="262" width="1440" height="100" />
      <g className={styles.waveBack}><path className={styles.waveDeep} transform="translate(0 244)" d={WAVE} /></g>
      <g className={styles.waveFront}><path className={styles.waveFoam} transform="translate(0 276)" d={WAVE} /></g>
      {LOTUS.map((l) => <Lotus key={l.x} {...l} />)}
      <ellipse className={styles.ripple} cx="720" cy="282" rx="120" ry="14" />
      <ellipse className={`${styles.ripple} ${styles.late}`} cx="720" cy="282" rx="120" ry="14" />
      <path className={styles.rock} d="M630 270 Q650 246 720 248 Q792 246 812 270 Q806 292 720 294 Q640 292 630 270Z" />
      <path className={styles.rockDark} d="M650 278 Q720 292 790 278 Q780 292 720 294 Q660 292 650 278Z" />
      <g className={styles.figure}>
        <circle className={styles.aura} cx="720" cy="206" r="72" />
        <circle className={`${styles.aura} ${styles.late}`} cx="720" cy="206" r="72" />
        <path className={styles.robe} d="M688 254 Q690 210 720 204 Q750 210 752 254 Z" />
        <ellipse className={styles.legs} cx="720" cy="252" rx="48" ry="11" />
        <ellipse className={styles.hands} cx="720" cy="238" rx="11" ry="5" />
        <circle className={styles.head} cx="720" cy="188" r="16" />
      </g>
    </svg>
  );
}

/* ---------- Charts ---------- */
function Donut({ segments, centerLabel, centerValue }: { segments: Segment[]; centerLabel: string; centerValue: string }) {
  const total = segments.reduce((sum, s) => sum + s.value, 0);
  let offset = 0;
  if (total === 0) return <p className={styles.chartEmpty}>No attempts yet.</p>;
  return (
    <div className={styles.donutWrap}>
      <div className={styles.donutBox}>
        <svg className={styles.donut} viewBox="0 0 42 42" role="img" aria-label={`${centerLabel}: ${centerValue}`}>
          <circle className={styles.donutTrack} cx="21" cy="21" r="16" pathLength={100} />
          {segments.map((s) => {
            const pct = (s.value / total) * 100;
            const node = (
              <circle key={s.label} className={`${styles.donutSeg} ${s.cls}`} cx="21" cy="21" r="16" pathLength={100} strokeDasharray={`${pct} ${100 - pct}`} strokeDashoffset={-offset}>
                <title>{`${s.label}: ${s.value}`}</title>
              </circle>
            );
            offset += pct;
            return node;
          })}
        </svg>
        <div className={styles.donutCenter}><strong>{centerValue}</strong><span>{centerLabel}</span></div>
      </div>
      <ul className={styles.legend}>
        {segments.map((s) => (
          <li key={s.label}><i className={`${styles.dot} ${s.cls}`} />{s.label}<b>{s.value}</b></li>
        ))}
      </ul>
    </div>
  );
}

function HBars({ rows, max, unit = "" }: { rows: BarRow[]; max?: number; unit?: string }) {
  const top = max ?? Math.max(1, ...rows.map((r) => r.value));
  const rowH = 30, labelW = 88, barMax = 200;
  if (rows.length === 0) return <p className={styles.chartEmpty}>No data yet.</p>;
  return (
    <svg className={styles.bars} viewBox={`0 0 340 ${rows.length * rowH + 4}`} role="img">
      {rows.map((r, i) => {
        const y = i * rowH + 2;
        const w = (r.value / top) * barMax;
        return (
          <g key={r.label}>
            <text className={styles.barLabel} x="0" y={y + 17}>{r.label.length > 11 ? `${r.label.slice(0, 10)}…` : r.label}</text>
            <rect className={styles.barTrack} x={labelW} y={y + 5} width={barMax} height="14" rx="7" />
            <rect className={styles.barValue} x={labelW} y={y + 5} width={Math.max(w, r.value ? 4 : 0)} height="14" rx="7"><title>{`${r.label}: ${r.value}${unit}`}</title></rect>
            <text className={styles.barNum} x={labelW + w + 8} y={y + 17}>{r.value}{unit}</text>
          </g>
        );
      })}
    </svg>
  );
}

/* ---------- Helpers ---------- */
async function request<T>(url: string, method = "GET", body?: unknown): Promise<T> {
  const response = await fetch(url, {
    method,
    cache: "no-store",
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error((data as { error?: string }).error || "Something went wrong. Please try again.");
  return data as T;
}

const errorText = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong. Please try again.");
const slugify = (text: string) => text.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
const percent = (score: number, max: number) => (max > 0 ? Math.round((score / max) * 100) : 0);
const digitsOf = (phone: string | null) => phone?.replace(/\D/g, "") ?? "";

/* ---------- Component ---------- */
export default function AssessmentManagement() {
  const [assessments, setAssessments] = useState<AdminAssessment[]>([]);
  const [attempts, setAttempts] = useState<Attempt[]>([]);
  const [stats, setStats] = useState({ totalAttempts: 0, averageScore: 0 });
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const [assessmentQuery, setAssessmentQuery] = useState("");
  const [newTitle, setNewTitle] = useState("");
  const [newSlug, setNewSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [newDesc, setNewDesc] = useState("");

  const [qText, setQText] = useState("");
  const [qCategory, setQCategory] = useState("");
  const [qQuery, setQQuery] = useState("");
  const [qCategoryFilter, setQCategoryFilter] = useState("all");
  const [editingId, setEditingId] = useState("");
  const [editText, setEditText] = useState("");
  const [editCategory, setEditCategory] = useState("");
  const [confirmId, setConfirmId] = useState("");

  const [optionsDraft, setOptionsDraft] = useState<AnswerOption[]>(DEFAULT_OPTIONS);

  const [attemptQuery, setAttemptQuery] = useState("");
  const [attemptAssessment, setAttemptAssessment] = useState("all");
  const [attemptCategory, setAttemptCategory] = useState("all");
  const [attemptSort, setAttemptSort] = useState<AttemptSort>("newest");
  const [page, setPage] = useState(1);
  const [selectedAttempt, setSelectedAttempt] = useState<Attempt | null>(null);
  const [resultDetail, setResultDetail] = useState<ResultDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("");

  const [detailId, setDetailId] = useState<string | null>(null);
  const [detailData, setDetailData] = useState<ResultDetail | null>(null);

  const closeResult = useCallback(() => {
    setSelectedAttempt(null);
    setResultDetail(null);
    setDetailError("");
  }, []);

  const openResult = useCallback(async (attempt: Attempt) => {
    setSelectedAttempt(attempt);
    setResultDetail(null);
    setDetailError("");
    setDetailLoading(true);
    try {
      const detail = await request<ResultDetail>(`/api/assessments/results/${attempt.id}`);
      setResultDetail(detail);
    } catch (e) {
      setDetailError(errorText(e));
    } finally {
      setDetailLoading(false);
    }
  }, []);

  const load = useCallback(async () => {
    try {
      const data = await request<LoadResponse>(API);
      const list = data.assessments ?? [];
      setAssessments(list);
      setAttempts(data.recentAttempts ?? []);
      setStats(data.stats ?? { totalAttempts: 0, averageScore: 0 });
      setSelectedId((current) => (current && list.some((a) => a.id === current) ? current : list[0]?.id ?? null));
    } catch (e) {
      setError(errorText(e));
    } finally {
      setLoading(false);
      setSyncing(false);
    }
  }, []);

  useEffect(() => {
    void Promise.resolve().then(load);
  }, [load]);

  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => setMessage(""), 3000);
    return () => clearTimeout(timer);
  }, [message]);

  const selected = useMemo(() => assessments.find((a) => a.id === selectedId) ?? null, [assessments, selectedId]);
  const savedOptions = useMemo(
    () => (Array.isArray(selected?.answerOptions) && selected.answerOptions.length ? selected.answerOptions : DEFAULT_OPTIONS),
    [selected],
  );
  const savedKey = `${selected?.id ?? ""}:${JSON.stringify(savedOptions)}`;

  useEffect(() => {
    setOptionsDraft(savedOptions);
    setEditingId("");
    setConfirmId("");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [savedKey]);

  const optionsDirty = JSON.stringify(optionsDraft) !== JSON.stringify(savedOptions);

  const act = async (task: () => Promise<unknown>, success?: string) => {
    setBusy(true);
    setError("");
    try {
      await task();
      await load();
      if (success) setMessage(success);
      return true;
    } catch (e) {
      setError(errorText(e));
      return false;
    } finally {
      setBusy(false);
    }
  };

  const refresh = () => {
    setSyncing(true);
    void load();
  };

  const createAssessment = async (event: FormEvent) => {
    event.preventDefault();
    const ok = await act(() => request(API, "POST", { title: newTitle, slug: newSlug, description: newDesc, isActive: true }), "Assessment created.");
    if (ok) {
      setNewTitle("");
      setNewSlug("");
      setNewDesc("");
      setSlugTouched(false);
    }
  };

  const toggleAssessment = (a: AdminAssessment) =>
    act(() => request(`${API}/${a.id}`, "PATCH", { isActive: !a.isActive }), a.isActive ? "Assessment paused." : "Assessment activated.");

  const addQuestion = async (event: FormEvent) => {
    event.preventDefault();
    if (!selected) return;
    const ok = await act(
      () => request(`${API}/${selected.id}/questions`, "POST", { questionText: qText, category: qCategory, questionOrder: selected.questions.length + 1, isActive: true }),
      "Question added.",
    );
    if (ok) {
      setQText("");
      setQCategory("");
    }
  };

  const saveQuestion = async (questionId: string) => {
    if (!selected) return;
    const ok = await act(() => request(`${API}/${selected.id}/questions/${questionId}`, "PATCH", { questionText: editText, category: editCategory }), "Question updated.");
    if (ok) setEditingId("");
  };

  const deleteQuestion = async (questionId: string) => {
    if (!selected) return;
    await act(() => request(`${API}/${selected.id}/questions/${questionId}`, "DELETE"), "Question deleted.");
    setConfirmId("");
  };

  const moveQuestion = (index: number, direction: -1 | 1) => {
    if (!selected) return;
    const target = index + direction;
    if (target < 0 || target >= selected.questions.length) return;
    const ordered = [...selected.questions];
    const [moved] = ordered.splice(index, 1);
    ordered.splice(target, 0, moved);
    void act(() => request(`${API}/${selected.id}/questions`, "PATCH", { orderedIds: ordered.map((q) => q.id) }));
  };

  const saveOptions = (event: FormEvent) => {
    event.preventDefault();
    if (!selected) return;
    void act(() => request(`${API}/${selected.id}`, "PATCH", { answerOptions: optionsDraft }), "Answer options saved.");
  };

  const updateOption = (index: number, patch: Partial<AnswerOption>) =>
    setOptionsDraft((current) => current.map((o, i) => (i === index ? { ...o, ...patch } : o)));

  const exportCsv = () => {
    const rows = [
      ["participant", "email", "phone", "assessment", "score", "maximum", "category", "completed"],
      ...filteredAttempts.map((a) => [a.userName, a.userEmail ?? "", a.userPhone ?? "", a.assessmentTitle, a.totalScore, a.maximumScore, a.resultCategory, new Date(a.completedAt).toISOString()]),
    ];
    const csv = rows.map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "assessment-attempts.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  /* ---------- Derived data ---------- */
  const visibleAssessments = useMemo(() => {
    const q = assessmentQuery.trim().toLowerCase();
    return assessments.filter((a) => a.title.toLowerCase().includes(q) || a.slug.toLowerCase().includes(q));
  }, [assessments, assessmentQuery]);

  const questionCategories = useMemo(() => Array.from(new Set(selected?.questions.map((q) => q.category) ?? [])), [selected]);
  const canReorder = !qQuery && qCategoryFilter === "all";
  const visibleQuestions = useMemo(() => {
    const q = qQuery.trim().toLowerCase();
    return (selected?.questions ?? []).filter(
      (item) => (qCategoryFilter === "all" || item.category === qCategoryFilter) && (item.questionText.toLowerCase().includes(q) || item.category.toLowerCase().includes(q)),
    );
  }, [selected, qQuery, qCategoryFilter]);

  const scoreRange = useMemo(() => {
    const scores = optionsDraft.map((o) => o.score);
    const count = selected?.questions.length ?? 0;
    return scores.length ? { min: Math.min(...scores) * count, max: Math.max(...scores) * count } : { min: 0, max: 0 };
  }, [optionsDraft, selected]);

  const insight = useMemo(() => {
    const counts = new Map<string, number>();
    const byAssessment = new Map<string, { sum: number; n: number }>();
    attempts.forEach((a) => {
      counts.set(a.resultCategory, (counts.get(a.resultCategory) ?? 0) + 1);
      const entry = byAssessment.get(a.assessmentTitle) ?? { sum: 0, n: 0 };
      byAssessment.set(a.assessmentTitle, { sum: entry.sum + percent(a.totalScore, a.maximumScore), n: entry.n + 1 });
    });
    return {
      categories: Array.from(counts, ([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value),
      averages: Array.from(byAssessment, ([label, v]) => ({ label, value: Math.round(v.sum / v.n) })).slice(0, 6),
      attemptsPer: assessments.map((a) => ({ label: a.title, value: a._count.attempts })).sort((a, b) => b.value - a.value).slice(0, 6),
      questionCount: assessments.reduce((sum, a) => sum + a.questions.length, 0),
      activeCount: assessments.filter((a) => a.isActive).length,
    };
  }, [attempts, assessments]);

  const donutSegments: Segment[] = insight.categories.slice(0, SEGMENT_CLASSES.length).map((c, i) => ({ ...c, cls: styles[SEGMENT_CLASSES[i]] }));

  const filteredAttempts = useMemo(() => {
    const q = attemptQuery.trim().toLowerCase();
    return attempts
      .filter(
        (a) =>
          (attemptAssessment === "all" || a.assessmentSlug === attemptAssessment) &&
          (attemptCategory === "all" || a.resultCategory === attemptCategory) &&
          (!q || [a.userName, a.userEmail, a.userPhone].some((v) => v?.toLowerCase().includes(q))),
      )
      .sort((a, b) =>
        attemptSort === "high" ? percent(b.totalScore, b.maximumScore) - percent(a.totalScore, a.maximumScore)
        : attemptSort === "low" ? percent(a.totalScore, a.maximumScore) - percent(b.totalScore, b.maximumScore)
        : new Date(b.completedAt).getTime() - new Date(a.completedAt).getTime(),
      );
  }, [attempts, attemptQuery, attemptAssessment, attemptCategory, attemptSort]);

  const pageCount = Math.max(1, Math.ceil(filteredAttempts.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const pageRows = filteredAttempts.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);
  const attemptAssessments = useMemo(() => Array.from(new Map(attempts.map((a) => [a.assessmentSlug, a.assessmentTitle]))), [attempts]);

  const statCards = [
    { icon: Users, label: "Total attempts", value: stats.totalAttempts },
    { icon: Gauge, label: "Average score", value: stats.averageScore },
    { icon: ClipboardList, label: "Assessments", value: assessments.length },
    { icon: Activity, label: "Active now", value: insight.activeCount },
  ];

  const sendMessage = (_attemptId: string, _method: "email" | "sms") => {
    setMessage("Use the result popup actions to contact the participant.");
  };

  return (
    <section className={selectedAttempt ? `${styles.wrap} ${styles.resultMode}` : styles.wrap} aria-labelledby="admin-assessments-heading">
      <SceneTop />
      <SceneBottom />

      <div className={styles.content}>
        <header className={styles.heading}>
          <div className={styles.headingIcon}><Brain size={26} aria-hidden="true" /></div>
          <div>
            <h1 id="admin-assessments-heading">Assessment management</h1>
            <p>Shape the questions, tune the scoring, and see how your students are feeling.</p>
          </div>
          <button type="button" className={`${styles.iconButton} ${styles.push}`} onClick={refresh} disabled={syncing} aria-label="Refresh" title="Refresh">
            <RefreshCw className={syncing ? styles.spinner : ""} size={16} />
          </button>
        </header>

        {message && <p className={styles.success} role="status"><Check size={16} aria-hidden="true" />{message}</p>}
        {error && <p className={styles.error} role="alert"><X size={16} aria-hidden="true" />{error}</p>}

        {loading ? (
          <div className={styles.empty}><Loader2 className={styles.spinner} size={22} /> Loading assessments…</div>
        ) : (
          <>
            <div className={styles.stats}>
              {statCards.map(({ icon: Icon, label, value }) => (
                <div key={label} className={styles.stat}>
                  <span className={styles.statIcon}><Icon size={18} aria-hidden="true" /></span>
                  <div><strong>{value}</strong><span>{label}</span></div>
                </div>
              ))}
            </div>

            <div className={styles.charts}>
              <article className={styles.card}>
                <h2>Results by category</h2>
                <Donut segments={donutSegments} centerLabel="attempts" centerValue={String(insight.categories.reduce((s, c) => s + c.value, 0))} />
              </article>
              <article className={styles.card}>
                <h2>Average score, recent attempts</h2>
                <HBars rows={insight.averages} max={100} unit="%" />
              </article>
              <article className={styles.card}>
                <h2>Attempts per assessment</h2>
                <HBars rows={insight.attemptsPer} />
              </article>
            </div>

            <div className={styles.grid}>
              {/* Assessments */}
              <div className={`${styles.card} ${styles.panel}`}>
                <div className={styles.panelHead}>
                  <h2>Assessments</h2>
                  <label className={styles.search}>
                    <Search size={16} aria-hidden="true" />
                    <input value={assessmentQuery} onChange={(e) => setAssessmentQuery(e.target.value)} placeholder="Search assessments" aria-label="Search assessments" />
                  </label>
                </div>

                <div className={styles.list}>
                  {visibleAssessments.length === 0 && <p className={styles.muted}>No assessments found.</p>}
                  {visibleAssessments.map((a) => (
                    <div key={a.id} className={`${styles.item} ${selectedId === a.id ? styles.itemActive : ""}`}>
                      <button type="button" className={styles.itemSelect} onClick={() => setSelectedId(a.id)} aria-pressed={selectedId === a.id}>
                        <span className={styles.itemTitle}>{a.title}</span>
                        <span className={styles.itemMeta}>{a.questions.length} questions · {a._count.attempts} attempts · {a.isActive ? "Active" : "Paused"}</span>
                      </button>
                      <button type="button" className={`${styles.toggle} ${a.isActive ? styles.toggleOn : ""}`} onClick={() => void toggleAssessment(a)} disabled={busy} aria-label={a.isActive ? `Pause ${a.title}` : `Activate ${a.title}`}>
                        {a.isActive ? <ToggleRight size={30} /> : <ToggleLeft size={30} />}
                      </button>
                    </div>
                  ))}
                </div>

                <form onSubmit={createAssessment} className={styles.form}>
                  <h3>Create a new assessment</h3>
                  <input className={styles.input} placeholder="Title" value={newTitle} required onChange={(e) => { setNewTitle(e.target.value); if (!slugTouched) setNewSlug(slugify(e.target.value)); }} />
                  <input className={styles.input} placeholder="Slug (e.g. stress-check)" value={newSlug} required pattern="[a-z0-9]+(-[a-z0-9]+)*" title="Lowercase letters, numbers and hyphens" onChange={(e) => { setSlugTouched(true); setNewSlug(slugify(e.target.value)); }} />
                  <textarea className={styles.input} placeholder="Description" rows={2} value={newDesc} required maxLength={240} onChange={(e) => setNewDesc(e.target.value)} />
                  <small className={styles.counter}>{newDesc.length}/240</small>
                  <button type="submit" className={styles.primaryButton} disabled={busy}><Plus size={17} />Create assessment</button>
                </form>
              </div>

              {/* Questions + options */}
              <div className={`${styles.card} ${styles.panel}`}>
                {selected ? (
                  <>
                    <div className={styles.panelHead}>
                      <h2>Questions · {selected.title}</h2>
                      <span className={styles.pill}>{selected.questions.length} total</span>
                    </div>

                    <div className={styles.filters}>
                      <label className={styles.search}>
                        <Search size={16} aria-hidden="true" />
                        <input value={qQuery} onChange={(e) => setQQuery(e.target.value)} placeholder="Search questions" aria-label="Search questions" />
                      </label>
                      <select className={styles.select} value={qCategoryFilter} onChange={(e) => setQCategoryFilter(e.target.value)} aria-label="Filter by category">
                        <option value="all">All categories</option>
                        {questionCategories.map((c) => <option key={c} value={c}>{c}</option>)}
                      </select>
                    </div>
                    {!canReorder && <p className={styles.hint}>Clear the search and category filter to reorder questions.</p>}

                    <div className={`${styles.list} ${styles.scroll}`}>
                      {visibleQuestions.length === 0 && <p className={styles.muted}>{selected.questions.length ? "No questions match your filters." : "No questions yet. Add the first one below."}</p>}
                      {visibleQuestions.map((q, idx) => (
                        <div key={q.id} className={styles.qItem}>
                          {editingId === q.id ? (
                            <div className={styles.qEdit}>
                              <input className={styles.input} value={editCategory} onChange={(e) => setEditCategory(e.target.value)} placeholder="Category" />
                              <input className={styles.input} value={editText} onChange={(e) => setEditText(e.target.value)} placeholder="Question text" />
                              <div className={styles.actions}>
                                <button type="button" className={styles.smallButton} disabled={busy || !editText.trim() || !editCategory.trim()} onClick={() => void saveQuestion(q.id)}><Save size={14} />Save</button>
                                <button type="button" className={styles.smallButton} onClick={() => setEditingId("")}><X size={14} />Cancel</button>
                              </div>
                            </div>
                          ) : (
                            <>
                              <div className={styles.qInfo}>
                                <span className={styles.qOrder}>#{q.questionOrder} · {q.category}</span>
                                <p>{q.questionText}</p>
                              </div>
                              <div className={styles.actions}>
                                <button type="button" className={styles.smallButton} onClick={() => { setEditingId(q.id); setEditCategory(q.category); setEditText(q.questionText); }} aria-label="Edit question"><Pencil size={14} /></button>
                                {canReorder && (
                                  <>
                                    <button type="button" className={styles.smallButton} onClick={() => moveQuestion(idx, -1)} disabled={busy || idx === 0} aria-label="Move up"><ArrowUp size={14} /></button>
                                    <button type="button" className={styles.smallButton} onClick={() => moveQuestion(idx, 1)} disabled={busy || idx === selected.questions.length - 1} aria-label="Move down"><ArrowDown size={14} /></button>
                                  </>
                                )}
                                {confirmId === q.id ? (
                                  <>
                                    <button type="button" className={`${styles.smallButton} ${styles.danger}`} disabled={busy} onClick={() => void deleteQuestion(q.id)} aria-label="Confirm delete"><Check size={14} /></button>
                                    <button type="button" className={styles.smallButton} onClick={() => setConfirmId("")} aria-label="Cancel delete"><X size={14} /></button>
                                  </>
                                ) : (
                                  <button type="button" className={`${styles.smallButton} ${styles.danger}`} onClick={() => setConfirmId(q.id)} aria-label="Delete question"><Trash2 size={14} /></button>
                                )}
                              </div>
                            </>
                          )}
                        </div>
                      ))}
                    </div>

                    <form onSubmit={addQuestion} className={styles.form}>
                      <h3>Add a question</h3>
                      <input className={styles.input} list="question-categories" placeholder="Category (e.g. Sleep quality)" value={qCategory} required onChange={(e) => setQCategory(e.target.value)} />
                      <datalist id="question-categories">{questionCategories.map((c) => <option key={c} value={c} />)}</datalist>
                      <input className={styles.input} placeholder="Question text" value={qText} required onChange={(e) => setQText(e.target.value)} />
                      <button type="submit" className={styles.primaryButton} disabled={busy}><Plus size={17} />Add question</button>
                    </form>

                    <form onSubmit={saveOptions} className={styles.form}>
                      <div className={styles.panelHead}>
                        <h3>Answer options and scores</h3>
                        {optionsDirty && <span className={styles.pill}>Unsaved changes</span>}
                      </div>
                      {optionsDraft.map((opt, i) => (
                        <div key={i} className={styles.optionRow}>
                          <input className={styles.input} value={opt.label} required placeholder="Option label" aria-label={`Option ${i + 1} label`} onChange={(e) => updateOption(i, { label: e.target.value })} />
                          <input className={`${styles.input} ${styles.score}`} type="number" value={opt.score} required aria-label={`Option ${i + 1} score`} onChange={(e) => updateOption(i, { score: Number(e.target.value) })} />
                          <button type="button" className={`${styles.smallButton} ${styles.danger}`} disabled={optionsDraft.length <= 2} onClick={() => setOptionsDraft((c) => c.filter((_, n) => n !== i))} aria-label={`Remove option ${i + 1}`}><Trash2 size={14} /></button>
                        </div>
                      ))}
                      <p className={styles.hint}>With {selected.questions.length} questions, total scores range from {scoreRange.min} to {scoreRange.max}.</p>
                      <div className={styles.actions}>
                        <button type="button" className={styles.smallButton} disabled={optionsDraft.length >= MAX_OPTIONS} onClick={() => setOptionsDraft((c) => [...c, { label: "", score: c.length + 1 }])}><Plus size={14} />Add option</button>
                        <button type="button" className={styles.smallButton} onClick={() => setOptionsDraft(savedOptions)} disabled={!optionsDirty}><RotateCcw size={14} />Undo</button>
                        <button type="submit" className={styles.primaryButton} disabled={busy || !optionsDirty}><Save size={16} />Save options</button>
                      </div>
                    </form>
                  </>
                ) : (
                  <p className={styles.muted}>Select an assessment to manage its questions.</p>
                )}
              </div>
            </div>

            {/* Attempts */}
            <div className={styles.toolbar}>
              <div className={styles.listTitle}><h2>Assessment test scores</h2><p>{filteredAttempts.length} of {attempts.length} recent attempts</p></div>
              <label className={styles.search}>
                <Search size={16} aria-hidden="true" />
                <input value={attemptQuery} onChange={(e) => { setAttemptQuery(e.target.value); setPage(1); }} placeholder="Search participants" aria-label="Search participants" />
              </label>
              <select className={styles.select} value={attemptAssessment} onChange={(e) => { setAttemptAssessment(e.target.value); setPage(1); }} aria-label="Filter by assessment">
                <option value="all">All assessments</option>
                {attemptAssessments.map(([slug, title]) => <option key={slug} value={slug}>{title}</option>)}
              </select>
              <select className={styles.select} value={attemptCategory} onChange={(e) => { setAttemptCategory(e.target.value); setPage(1); }} aria-label="Filter by result category">
                <option value="all">All results</option>
                {insight.categories.map((c) => <option key={c.label} value={c.label}>{c.label}</option>)}
              </select>
              <select className={styles.select} value={attemptSort} onChange={(e) => setAttemptSort(e.target.value as AttemptSort)} aria-label="Sort attempts">
                <option value="newest">Newest</option>
                <option value="high">Highest score</option>
                <option value="low">Lowest score</option>
              </select>
              <button type="button" className={styles.iconButton} onClick={exportCsv} disabled={!filteredAttempts.length} aria-label="Export CSV" title="Export CSV"><Download size={16} /></button>
            </div>

            {filteredAttempts.length === 0 ? (
              <div className={styles.empty}>{attempts.length ? "No attempts match your filters." : "No assessment attempts recorded yet."}</div>
            ) : (
              <>
                <div className={styles.tableWrap}>
                  <table className={styles.table}>
                    <thead><tr><th>Participant</th><th>Assessment</th><th>Score</th><th>Category</th><th>Completed</th><th>Result</th></tr></thead>
                    <tbody>
                      {pageRows.map((a) => (
                        <tr key={a.id}>
                          <td data-label="Participant">
                            <div className={styles.person}>
                              <span className={styles.name}>{a.userName}</span>
                              {a.userEmail && <span className={styles.sub}>{a.userEmail}</span>}
                              {a.userPhone && <span className={styles.sub}>{a.userPhone}</span>}
                            </div>
                          </td>
                          <td data-label="Assessment">{a.assessmentTitle}</td>
                          <td data-label="Score">
                            <div className={styles.usage}>
                              <strong>{a.totalScore} / {a.maximumScore}</strong>
                              <progress className={styles.meter} value={a.totalScore} max={a.maximumScore || 1} />
                            </div>
                          </td>
                          <td data-label="Category"><span className={styles.badge}>{a.resultCategory}</span></td>
                          <td data-label="Completed">{new Date(a.completedAt).toLocaleDateString()}</td>
                          <td data-label="Result">
                            <button type="button" className={styles.viewLink} onClick={() => void openResult(a)}>
                              <Eye size={15} />View
                            </button>
                            <div className={styles.rowActions}>
                              {a.userEmail && (
                                <a href={`mailto:${a.userEmail}?subject=${encodeURIComponent(`Assessment result: ${a.assessmentTitle}`)}&body=${encodeURIComponent(`Hello ${a.userName},\n\nYour ${a.assessmentTitle} result is ${a.totalScore}/${a.maximumScore} (${a.resultCategory}).`)}`} className={styles.rowAction} title="Email" aria-label={`Email ${a.userName}`}><Mail size={14} /></a>
                              )}
                              {digitsOf(a.userPhone) && (
                                <>
                                  <a href={`https://wa.me/${digitsOf(a.userPhone)}?text=${encodeURIComponent(`Hello ${a.userName}, your ${a.assessmentTitle} result is ${a.totalScore}/${a.maximumScore} (${a.resultCategory}).`)}`} target="_blank" rel="noreferrer" className={styles.rowAction} title="WhatsApp" aria-label={`WhatsApp ${a.userName}`}><MessageCircle size={14} /></a>
                                  <a href={`tel:${a.userPhone}`} className={styles.rowAction} title="Call" aria-label={`Call ${a.userName}`}><Phone size={14} /></a>
                                </>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {pageCount > 1 && (
                  <div className={styles.pager}>
                    <button type="button" className={styles.iconButton} disabled={currentPage === 1} onClick={() => setPage(currentPage - 1)} aria-label="Previous page"><ChevronLeft size={16} /></button>
                    <span>Page {currentPage} of {pageCount}</span>
                    <button type="button" className={styles.iconButton} disabled={currentPage === pageCount} onClick={() => setPage(currentPage + 1)} aria-label="Next page"><ChevronRight size={16} /></button>
                  </div>
                )}
              </>
            )}
          </>
        )}
      </div>

      {/* Detail drawer */}
      {detailData && (
        <div className={styles.detailWrap}>
          <div className={styles.detailHeader}>
            <h2>Attempt details</h2>
            <button type="button" className={styles.iconButton} onClick={() => setDetailData(null)} aria-label="Close">
              <X size={18} />
            </button>
          </div>
          <div className={styles.detailContent}>
            <div className={styles.detailSection}>
              <h3>General information</h3>
              <div className={styles.detailRow}>
                <div className={styles.detailLabel}>Assessment</div>
                <div className={styles.detailValue}>{detailData.assessmentTitle}</div>
              </div>
              <div className={styles.detailRow}>
                <div className={styles.detailLabel}>Score</div>
                <div className={styles.detailValue}>{detailData.totalScore} / {detailData.maximumScore}</div>
              </div>
              <div className={styles.detailRow}>
                <div className={styles.detailLabel}>Completed</div>
                <div className={styles.detailValue}>{new Date(detailData.completedAt).toLocaleString()}</div>
              </div>
              <div className={styles.detailRow}>
                <div className={styles.detailLabel}>Category</div>
                <div className={styles.detailValue}>{detailData.category.label}</div>
              </div>
            </div>

            <div className={styles.detailSection}>
              <h3>Result breakdown</h3>
              <div className={styles.breakdownList}>
                {detailData.breakdown.map((q) => (
                  <div key={q.questionId} className={styles.breakdownItem}>
                    <div className={styles.breakdownQuestion}>
                      <div className={styles.breakdownOrder}>#{q.questionOrder}</div>
                      <div className={styles.breakdownText}>{q.questionText}</div>
                    </div>
                    <div className={styles.breakdownScore}>{q.score} pts</div>
                  </div>
                ))}
              </div>
            </div>

            <div className={styles.detailSection}>
              <h3>Recommendations</h3>
              <div className={styles.recommendationsList}>
                {detailData.recommendations.map((r) => (
                  <div key={r.title} className={styles.recommendationsItem}>
                    <div className={styles.recommendationsCategory}>{r.category}</div>
                    <div className={styles.recommendationsTitle}>{r.title}</div>
                    <div className={styles.recommendationsDescription}>{r.description}</div>
                    <a href={r.actionHref} className={styles.recommendationsAction} target="_blank" rel="noopener noreferrer">{r.actionLabel}</a>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Result modal */}
      {selectedAttempt ? (
        <section className={styles.resultView} aria-labelledby="assessment-result-title">
          <header className={styles.resultHead}>
            <button type="button" className={styles.backButton} onClick={closeResult}>
              <ChevronLeft size={18} /> Back to assessment dashboard
            </button>
            <div>
              <span className={styles.resultEyebrow}>Assessment result</span>
              <h2 id="assessment-result-title">{selectedAttempt.userName}</h2>
            </div>
          </header>

          {detailLoading ? (
            <div className={styles.resultEmpty}><Loader2 className={styles.spinner} size={22} /> Loading result…</div>
          ) : resultDetail ? (
            <>
              <div className={styles.resultMeta}>
                <span>{resultDetail.assessmentTitle}</span>
                <strong>{resultDetail.totalScore} / {resultDetail.maximumScore}</strong>
                <span className={styles.badge}>{resultDetail.category.label}</span>
              </div>

              <section className={styles.resultSection}>
                <h3>{resultDetail.category.title}</h3>
                <p>{resultDetail.category.description}</p>
              </section>

              <section className={styles.resultSection}>
                <h3>Answer breakdown</h3>
                <div className={styles.breakdownList}>
                  {resultDetail.breakdown.map((question) => (
                    <div key={question.questionId} className={styles.breakdownItem}>
                      <div><span>#{question.questionOrder} · {question.category}</span><p>{question.questionText}</p><small>Answer: {question.selectedAnswer}</small></div>
                      <strong>{question.score} pts</strong>
                    </div>
                  ))}
                </div>
              </section>

              {resultDetail.recommendations.length > 0 && (
                <section className={styles.resultSection}>
                  <h3>Recommended next steps</h3>
                  <div className={styles.recommendationsList}>
                    {resultDetail.recommendations.map((recommendation) => (
                      <article key={recommendation.title} className={styles.recommendationsItem}>
                        <span>{recommendation.category}</span>
                        <h4>{recommendation.title}</h4>
                        <p>{recommendation.description}</p>
                      </article>
                    ))}
                  </div>
                </section>
              )}

              <footer className={styles.resultActions}>
                {selectedAttempt.userEmail && (
                  <a className={styles.contactAction} href={`mailto:${selectedAttempt.userEmail}?subject=${encodeURIComponent(`Your ${selectedAttempt.assessmentTitle} assessment result`)}&body=${encodeURIComponent(`Hello ${selectedAttempt.userName},\n\nYour result is ${selectedAttempt.totalScore}/${selectedAttempt.maximumScore} (${selectedAttempt.resultCategory}).`)}`}><Mail size={16} />Email</a>
                )}
                {digitsOf(selectedAttempt.userPhone) && (
                  <>
                    <a className={styles.contactAction} href={`https://wa.me/${digitsOf(selectedAttempt.userPhone)}?text=${encodeURIComponent(`Hello ${selectedAttempt.userName}, your ${selectedAttempt.assessmentTitle} result is ${selectedAttempt.totalScore}/${selectedAttempt.maximumScore} (${selectedAttempt.resultCategory}).`)}`} target="_blank" rel="noreferrer"><MessageCircle size={16} />WhatsApp</a>
                    <a className={styles.contactAction} href={`tel:${selectedAttempt.userPhone}`}><Phone size={16} />Call</a>
                  </>
                )}
              </footer>
            </>
          ) : (
            <div className={styles.resultEmpty}>{detailError || "No result details available."}</div>
          )}
        </section>
      ) : loading ? (
        <div className={styles.empty}><Loader2 className={styles.spinner} size={22} /> Loading result details…</div>
      ) : null}
    </section>
  );
}