"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import {
  Activity, Check, Copy, Download, Flower2, Infinity as InfinityIcon, Loader2, Pause, Percent,
  Play, Plus, RefreshCw, Search, Sparkles, Tag, Ticket, Trash2, Users, X,
} from "lucide-react";
import styles from "./CouponManagement.module.css";

const CLOUDS = [
  { cls: styles.driftSlow, x: 160, y: 90, s: 1.1 },
  { cls: styles.driftMid, x: 620, y: 150, s: 0.8 },
  { cls: styles.driftFast, x: 960, y: 60, s: 0.65 },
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

function Cloud({ cls, x, y, s }: { cls: string; x: number; y: number; s: number }) {
  return (
    <g className={cls}>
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
      <g className={styles.sunWrap}>
        <circle className={styles.sunGlow} cx="1180" cy="110" r="120" />
        <circle className={styles.sun} cx="1180" cy="110" r="46" />
      </g>
      {CLOUDS.map((c) => <Cloud key={c.x} {...c} />)}
      {PETALS.map((x, i) => (
        <ellipse key={x} className={styles.fallingPetal} cx={x} cy="-10" rx="5" ry="3" data-i={i} />
      ))}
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
      <ellipse className={`${styles.ripple} ${styles.rippleLate}`} cx="720" cy="282" rx="120" ry="14" />
      <path className={styles.rock} d="M630 270 Q650 246 720 248 Q792 246 812 270 Q806 292 720 294 Q640 292 630 270Z" />
      <path className={styles.rockDark} d="M650 278 Q720 292 790 278 Q780 292 720 294 Q660 292 650 278Z" />

      <g className={styles.figure}>
        <circle className={styles.aura} cx="720" cy="206" r="72" />
        <circle className={`${styles.aura} ${styles.auraLate}`} cx="720" cy="206" r="72" />
        <path className={styles.robe} d="M688 254 Q690 210 720 204 Q750 210 752 254 Z" />
        <ellipse className={styles.legs} cx="720" cy="252" rx="48" ry="11" />
        <ellipse className={styles.hands} cx="720" cy="238" rx="11" ry="5" />
        <circle className={styles.head} cx="720" cy="188" r="16" />
      </g>
    </svg>
  );
}

type Segment = { label: string; value: number; cls: string };
type BarRow = { label: string; value: number; extra?: number };

function Donut({ segments, centerLabel, centerValue }: { segments: Segment[]; centerLabel: string; centerValue: string }) {
  const total = segments.reduce((sum, s) => sum + s.value, 0);
  let offset = 0;
  return (
    <div className={styles.donutWrap}>
      <div className={styles.donutBox}>
        <svg className={styles.donut} viewBox="0 0 42 42" role="img" aria-label={`${centerLabel}: ${centerValue}`}>
          <circle className={styles.donutTrack} cx="21" cy="21" r="16" pathLength={100} />
          {total > 0 && segments.map((s) => {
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

function HBars({ rows, unit = "" }: { rows: BarRow[]; unit?: string }) {
  const max = Math.max(1, ...rows.map((r) => r.value + (r.extra ?? 0)));
  const rowH = 30, labelW = 88, barMax = 210;
  if (rows.length === 0 || rows.every((r) => r.value + (r.extra ?? 0) === 0)) {
    return <p className={styles.chartEmpty}>No data yet.</p>;
  }
  return (
    <svg className={styles.bars} viewBox={`0 0 340 ${rows.length * rowH + 4}`} role="img">
      {rows.map((r, i) => {
        const y = i * rowH + 2;
        const w = (r.value / max) * barMax;
        const ew = ((r.extra ?? 0) / max) * barMax;
        return (
          <g key={r.label}>
            <text className={styles.barLabel} x="0" y={y + 17}>{r.label.length > 11 ? `${r.label.slice(0, 10)}…` : r.label}</text>
            <rect className={styles.barTrack} x={labelW} y={y + 5} width={barMax} height="14" rx="7" />
            <rect className={styles.barValue} x={labelW} y={y + 5} width={Math.max(w, r.value ? 4 : 0)} height="14" rx="7">
              <title>{`${r.label}: ${r.value}${unit}`}</title>
            </rect>
            {ew > 0 && <rect className={styles.barExtra} x={labelW + w} y={y + 5} width={ew} height="14" rx="7" />}
            <text className={styles.barNum} x={labelW + w + ew + 8} y={y + 17}>{r.value}{unit}</text>
          </g>
        );
      })}
    </svg>
  );
}

type CouponRow = {
  id: string;
  code: string;
  discountPercent: number;
  maxUses: number | null;
  usageCount: number;
  reservedUses: number;
  remainingUses: number | null;
  isActive: boolean;
  createdAt: string;
};

type Filter = "all" | "active" | "paused";
type Sort = "newest" | "discount" | "usage";

const API = "/api/admin/coupons";
const FILTERS: { value: Filter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "active", label: "Active" },
  { value: "paused", label: "Paused" },
];
const QUICK_DISCOUNTS = [10, 20, 30, 50];
const WORDS = ["PEACE", "CALM", "LOTUS", "ZEN", "BREATHE", "SERENE", "FOCUS"];
const TIERS = [
  { label: "1–10%", test: (d: number) => d <= 10 },
  { label: "11–25%", test: (d: number) => d > 10 && d <= 25 },
  { label: "26–50%", test: (d: number) => d > 25 && d <= 50 },
  { label: "51–100%", test: (d: number) => d > 50 },
];

async function request<T>(method: string, body?: unknown): Promise<T> {
  const response = await fetch(API, {
    method,
    cache: "no-store",
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "Something went wrong. Please try again.");
  return data as T;
}

const errorText = (e: unknown, fallback: string) => (e instanceof Error ? e.message : fallback);

export default function CouponManagement() {
  const [coupons, setCoupons] = useState<CouponRow[]>([]);
  const [code, setCode] = useState("");
  const [discountPercent, setDiscountPercent] = useState("10");
  const [maxUses, setMaxUses] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState("");
  const [confirmId, setConfirmId] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [sort, setSort] = useState<Sort>("newest");

  const loadCoupons = useCallback(async () => {
    try {
      const data = await request<{ coupons: CouponRow[] }>("GET");
      setCoupons(data.coupons);
    } catch (e) {
      setError(errorText(e, "Unable to load coupons."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void Promise.resolve().then(loadCoupons);
  }, [loadCoupons]);

  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => setMessage(""), 3000);
    return () => clearTimeout(timer);
  }, [message]);

  const stats = useMemo(() => {
    const total = coupons.length;
    const redeemed = coupons.reduce((s, c) => s + c.usageCount, 0);
    const limited = coupons.filter((c) => c.maxUses !== null);
    return {
      total,
      active: coupons.filter((c) => c.isActive).length,
      redeemed,
      average: total ? Math.round(coupons.reduce((s, c) => s + c.discountPercent, 0) / total) : 0,
      limitedUsed: limited.reduce((s, c) => s + c.usageCount, 0),
      limitedPending: limited.reduce((s, c) => s + c.reservedUses, 0),
      limitedLeft: limited.reduce((s, c) => s + (c.remainingUses ?? 0), 0),
      top: [...coupons].sort((a, b) => b.usageCount - a.usageCount).slice(0, 6)
        .map((c) => ({ label: c.code, value: c.usageCount, extra: c.reservedUses })),
      tiers: TIERS.map((t) => ({ label: t.label, value: coupons.filter((c) => t.test(c.discountPercent)).length })),
    };
  }, [coupons]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return coupons
      .filter((c) => (filter === "all" || (filter === "active") === c.isActive) && c.code.toLowerCase().includes(q))
      .sort((a, b) =>
        sort === "discount" ? b.discountPercent - a.discountPercent
        : sort === "usage" ? b.usageCount - a.usageCount
        : new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [coupons, query, filter, sort]);

  const generateCode = () => {
    const word = WORDS[Math.floor(Math.random() * WORDS.length)];
    setCode(`${word}${Math.floor(10 + Math.random() * 90)}`);
  };

  const createCoupon = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setMessage("");
    setError("");
    try {
      const data = await request<{ coupon: CouponRow }>("POST", { code, discountPercent, maxUses });
      setCoupons((current) => [data.coupon, ...current]);
      setCode("");
      setDiscountPercent("10");
      setMaxUses("");
      setMessage("Coupon created and ready to use.");
    } catch (e) {
      setError(errorText(e, "Unable to create coupon."));
    } finally {
      setSaving(false);
    }
  };

  const toggleCoupon = async (coupon: CouponRow) => {
    setError("");
    setBusyId(coupon.id);
    try {
      const data = await request<{ coupon: CouponRow }>("PATCH", { id: coupon.id, isActive: !coupon.isActive });
      setCoupons((current) => current.map((c) => (c.id === coupon.id ? data.coupon : c)));
    } catch (e) {
      setError(errorText(e, "Unable to update coupon."));
    } finally {
      setBusyId("");
    }
  };

  const deleteCoupon = async (coupon: CouponRow) => {
    setError("");
    setBusyId(coupon.id);
    try {
      await request("DELETE", { id: coupon.id });
      setCoupons((current) => current.filter((c) => c.id !== coupon.id));
      setMessage(`${coupon.code} deleted.`);
    } catch (e) {
      setError(errorText(e, "Unable to delete coupon."));
    } finally {
      setBusyId("");
      setConfirmId("");
    }
  };

  const copyCode = async (couponCode: string) => {
    try {
      await navigator.clipboard.writeText(couponCode);
      setMessage(`${couponCode} copied.`);
    } catch {
      setError("Copy failed. Select the code and copy it manually.");
    }
  };

  const exportCsv = () => {
    const rows = [
      ["code", "discount_percent", "redeemed", "pending", "max_uses", "status"],
      ...visible.map((c) => [c.code, c.discountPercent, c.usageCount, c.reservedUses, c.maxUses ?? "unlimited", c.isActive ? "active" : "paused"]),
    ];
    const url = URL.createObjectURL(new Blob([rows.map((r) => r.join(",")).join("\n")], { type: "text/csv" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "coupons.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  const statCards = [
    { icon: Ticket, label: "Total coupons", value: stats.total },
    { icon: Activity, label: "Active now", value: stats.active },
    { icon: Users, label: "Redemptions", value: stats.redeemed },
    { icon: Percent, label: "Average discount", value: `${stats.average}%` },
  ];

  return (
    <section className={styles.wrap}>
      <SceneTop />
      <SceneBottom />

      <div className={styles.content}>
        <header className={styles.heading}>
          <div className={styles.headingIcon}><Flower2 size={26} aria-hidden="true" /></div>
          <div>
            <h1>Coupon codes</h1>
            <p>Offer a calmer way in: set a discount, cap redemptions, and watch how each code performs.</p>
          </div>
        </header>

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
            <h2>Limited coupon capacity</h2>
            <Donut
              centerLabel="redeemed"
              centerValue={String(stats.limitedUsed)}
              segments={[
                { label: "Redeemed", value: stats.limitedUsed, cls: styles.segUsed },
                { label: "Pending", value: stats.limitedPending, cls: styles.segPending },
                { label: "Remaining", value: stats.limitedLeft, cls: styles.segLeft },
              ]}
            />
          </article>
          <article className={styles.card}>
            <h2>Most redeemed codes</h2>
            <HBars rows={stats.top} />
          </article>
          <article className={styles.card}>
            <h2>Coupons by discount size</h2>
            <HBars rows={stats.tiers} />
          </article>
        </div>

        <form className={`${styles.card} ${styles.createCard}`} onSubmit={createCoupon}>
          <div className={styles.cardTitle}>
            <span className={styles.titleIcon}><Plus size={18} aria-hidden="true" /></span>
            <div><h2>Create a coupon</h2><p>Set a percent off and an optional redemption limit.</p></div>
          </div>
          <div className={styles.fields}>
            <label className={styles.field}>
              <span>Coupon code</span>
              <div className={styles.inputWithButton}>
                <input
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase())}
                  placeholder="e.g. PEACE20"
                  minLength={3}
                  maxLength={32}
                  pattern="[A-Za-z0-9_-]{3,32}"
                  required
                />
                <button type="button" className={styles.iconButton} onClick={generateCode} aria-label="Generate a code" title="Generate a code">
                  <Sparkles size={17} />
                </button>
              </div>
            </label>
            <label className={styles.field}>
              <span>Discount (%)</span>
              <input type="number" min={1} max={100} step={1} value={discountPercent} onChange={(e) => setDiscountPercent(e.target.value)} required />
            </label>
            <label className={styles.field}>
              <span>Maximum redemptions</span>
              <input type="number" min={1} max={1000000} step={1} value={maxUses} onChange={(e) => setMaxUses(e.target.value)} placeholder="Unlimited" />
            </label>
            <button className={styles.primaryButton} type="submit" disabled={saving}>
              {saving ? <Loader2 className={styles.spinner} size={17} /> : <Plus size={17} />}
              Create coupon
            </button>
          </div>
          <div className={styles.chips} role="group" aria-label="Quick discount">
            {QUICK_DISCOUNTS.map((d) => (
              <button
                key={d}
                type="button"
                className={`${styles.chip} ${discountPercent === String(d) ? styles.chipOn : ""}`}
                onClick={() => setDiscountPercent(String(d))}
              >
                {d}% off
              </button>
            ))}
          </div>
          <p className={styles.hint}>A redemption is counted after payment is completed. Pending checkouts temporarily reserve a limited redemption.</p>
        </form>

        <div className={styles.toolbar}>
          <div className={styles.listTitle}><h2>Your coupons</h2><p>{visible.length} of {coupons.length}</p></div>
          <label className={styles.search}>
            <Search size={16} aria-hidden="true" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search codes" aria-label="Search codes" />
          </label>
          <div className={styles.segmented} role="group" aria-label="Filter by status">
            {FILTERS.map((f) => (
              <button key={f.value} type="button" className={filter === f.value ? styles.segOn : ""} onClick={() => setFilter(f.value)}>{f.label}</button>
            ))}
          </div>
          <select className={styles.select} value={sort} onChange={(e) => setSort(e.target.value as Sort)} aria-label="Sort coupons">
            <option value="newest">Newest</option>
            <option value="discount">Highest discount</option>
            <option value="usage">Most redeemed</option>
          </select>
          <button type="button" className={styles.iconButton} onClick={exportCsv} disabled={!visible.length} aria-label="Export CSV" title="Export CSV"><Download size={16} /></button>
          <button type="button" className={styles.iconButton} onClick={() => { setLoading(true); void loadCoupons(); }} disabled={loading} aria-label="Refresh" title="Refresh">
            <RefreshCw className={loading ? styles.spinner : ""} size={16} />
          </button>
        </div>

        {message && <p className={styles.success} role="status"><Check size={16} aria-hidden="true" />{message}</p>}
        {error && <p className={styles.error} role="alert"><X size={16} aria-hidden="true" />{error}</p>}

        {loading ? (
          <div className={styles.empty}><Loader2 className={styles.spinner} size={22} /> Loading coupons…</div>
        ) : visible.length === 0 ? (
          <div className={styles.empty}><Tag size={22} /><span>{coupons.length ? "No coupons match your search." : "No coupons yet. Create your first one above."}</span></div>
        ) : (
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr><th>Code</th><th>Discount</th><th>Redemptions</th><th>Available</th><th>Status</th><th>Actions</th></tr>
              </thead>
              <tbody>
                {visible.map((c) => (
                  <tr key={c.id}>
                    <td data-label="Code">
                      <button className={styles.codeButton} type="button" onClick={() => void copyCode(c.code)} title="Copy coupon code">
                        <strong>{c.code}</strong><Copy size={14} aria-hidden="true" />
                      </button>
                    </td>
                    <td data-label="Discount"><span className={styles.discount}>{c.discountPercent}% off</span></td>
                    <td data-label="Redemptions">
                      <div className={styles.usage}>
                        <span><strong>{c.usageCount}</strong> / {c.maxUses ?? <InfinityIcon size={14} aria-label="unlimited" />}
                          {c.reservedUses > 0 && <small className={styles.reserved}> +{c.reservedUses} pending</small>}
                        </span>
                        {c.maxUses !== null && <progress className={styles.meter} value={c.usageCount + c.reservedUses} max={c.maxUses} />}
                      </div>
                    </td>
                    <td data-label="Available">{c.remainingUses ?? "Unlimited"}</td>
                    <td data-label="Status"><span className={`${styles.status} ${c.isActive ? styles.active : styles.inactive}`}>{c.isActive ? "Active" : "Paused"}</span></td>
                    <td data-label="Actions">
                      <div className={styles.actions}>
                        <button type="button" className={styles.smallButton} disabled={busyId === c.id} onClick={() => void toggleCoupon(c)}>
                          {c.isActive ? <Pause size={14} /> : <Play size={14} />}{c.isActive ? "Pause" : "Activate"}
                        </button>
                        {confirmId === c.id ? (
                          <>
                            <button type="button" className={`${styles.smallButton} ${styles.danger}`} disabled={busyId === c.id} onClick={() => void deleteCoupon(c)} aria-label={`Confirm delete ${c.code}`}><Check size={15} /></button>
                            <button type="button" className={styles.smallButton} onClick={() => setConfirmId("")} aria-label="Cancel delete"><X size={15} /></button>
                          </>
                        ) : (
                          <button type="button" className={`${styles.smallButton} ${styles.danger}`} onClick={() => setConfirmId(c.id)} aria-label={`Delete ${c.code}`}><Trash2 size={15} /></button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}