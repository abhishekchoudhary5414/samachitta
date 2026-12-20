"use client";

import { useMemo, useState, type FormEvent } from "react";
import {
  AlertCircle,
  ArrowUpDown,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Flower2,
  Globe,
  Loader2,
  Mail,
  MailCheck,
  MailX,
  Mails,
  PlugZap,
  RotateCcw,
  Search,
  Send,
  SendHorizontal,
  Server,
  X,
  type LucideIcon,
} from "lucide-react";
import DataTable from "@/components/common/DataTable";
import styles from "./AdminEmail.module.css";

export interface EmailLogRow {
  id: string;
  recipient: string;
  subject: string;
  status: string;
  sentAt: string;
}

type Kind = "sent" | "failed" | "pending";
type Filter = "ALL" | Kind;
type SortKey = "default" | "oldest" | "recipient" | "subject";
type Connection = "idle" | "checking" | "connected" | "failed";
type Notice = { type: "success" | "error" | "info"; text: string } | null;

interface LogView extends EmailLogRow {
  kind: Kind;
  domain: string;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const kindOf = (status: string): Kind => {
  const s = status.toLowerCase();
  if (/(fail|error|bounce|reject)/.test(s)) return "failed";
  if (/(sent|success|deliver)/.test(s)) return "sent";
  return "pending";
};

const FILTERS: { value: Filter; label: string; Icon: LucideIcon; tone: string }[] = [
  { value: "ALL", label: "All Emails", Icon: Mails, tone: styles.toneAll },
  { value: "sent", label: "Delivered", Icon: MailCheck, tone: styles.toneSent },
  { value: "failed", label: "Failed", Icon: MailX, tone: styles.toneFailed },
  { value: "pending", label: "Pending", Icon: Clock, tone: styles.tonePending },
];

const KIND_TONE: Record<Kind, string> = {
  sent: styles.toneSent,
  failed: styles.toneFailed,
  pending: styles.tonePending,
};

const CONNECTION_META: Record<Connection, { label: string; Icon: LucideIcon; className: string }> = {
  idle: { label: "Not checked", Icon: PlugZap, className: styles.connIdle },
  checking: { label: "Checking…", Icon: Loader2, className: styles.connChecking },
  connected: { label: "Connected", Icon: CheckCircle2, className: styles.connOk },
  failed: { label: "Connection failed", Icon: AlertCircle, className: styles.connFail },
};

const RAY_ANGLES = Array.from({ length: 12 }, (_, i) => i * 30);
const PLANES = [0, 1, 2];
const PLANE_PATH = "M0 0 L34 -12 L14 7 Z M14 7 L18 18 L24 2";
const PETAL_ANGLES = [-55, -28, 0, 28, 55];
const PETAL_PATH = "M0 0 C-12 -16 -12 -40 0 -56 C12 -40 12 -16 0 0Z";
const BAMBOO = [
  { x: 70, h: 150 },
  { x: 98, h: 118 },
  { x: 1102, h: 138 },
  { x: 1130, h: 108 },
];

async function callSmtp(init?: RequestInit) {
  const res = await fetch("/api/admin/smtp", init);
  const data = (await res.json().catch(() => ({}))) as { ok?: boolean; message?: string; error?: string };
  return { ok: res.ok, data };
}

function Bar({ width }: { width: number }) {
  return (
    <svg className={styles.barSvg} viewBox="0 0 100 6" preserveAspectRatio="none" aria-hidden="true" focusable="false">
      <rect width="100" height="6" rx="3" className={styles.barBg} />
      <rect width={Math.max(width, 0)} height="6" rx="3" className={styles.barFill} />
    </svg>
  );
}

function SkyScene() {
  return (
    <svg className={styles.fill} viewBox="0 0 1200 320" preserveAspectRatio="xMidYMin slice" focusable="false">
      <g transform="translate(1010 120)">
        <g className={styles.rays}>
          {RAY_ANGLES.map((angle) => (
            <line key={angle} x1="0" y1="-64" x2="0" y2="-88" transform={`rotate(${angle})`} className={styles.ray} />
          ))}
        </g>
        <circle r="68" className={styles.sunGlow} />
        <circle r="44" className={styles.sun} />
      </g>

      <g transform="translate(170 150)">
        <circle r="92" className={styles.ringOuter} />
        <circle r="64" className={styles.ringInner} />
        <circle r="5" className={styles.ringDot} />
      </g>

      <g className={styles.cloudSlow}>
        <ellipse cx="540" cy="78" rx="70" ry="20" className={styles.cloud} />
        <ellipse cx="588" cy="66" rx="46" ry="20" className={styles.cloud} />
        <ellipse cx="498" cy="86" rx="40" ry="14" className={styles.cloudShade} />
      </g>
      <g className={styles.cloudFast}>
        <ellipse cx="800" cy="190" rx="58" ry="17" className={styles.cloud} />
        <ellipse cx="836" cy="178" rx="36" ry="17" className={styles.cloud} />
      </g>

      {PLANES.map((i) => (
        <g key={i} transform={`translate(${320 + i * 190} ${70 + (i % 2) * 60})`}>
          <g className={`${styles.plane} ${styles[`planeDelay${i}`]}`}>
            <path d={PLANE_PATH} className={styles.planeShape} />
          </g>
        </g>
      ))}
    </svg>
  );
}

function GroundScene() {
  return (
    <>
      <svg className={styles.fill} viewBox="0 0 1200 200" preserveAspectRatio="none" focusable="false">
        <path className={styles.hillBack} d="M0 100 C200 40 380 50 560 100 C740 150 900 50 1060 70 C1130 80 1170 70 1200 60 V200 H0Z" />
        <path className={styles.hillFront} d="M0 146 C160 112 340 120 520 148 C700 176 880 112 1060 132 C1130 140 1170 134 1200 128 V200 H0Z" />
        <path className={styles.water} d="M0 178 C220 168 420 190 620 178 C820 166 1000 188 1200 176 V200 H0Z" />
        <path className={styles.wave} d="M0 186 C150 180 300 192 450 186 S750 180 900 186 S1100 190 1200 184" />
      </svg>

      <svg className={styles.fill} viewBox="0 0 1200 220" preserveAspectRatio="xMidYMax meet" focusable="false">
        {BAMBOO.map(({ x, h }, i) => (
          <g key={x} transform={`translate(${x} 205)`} className={i % 2 ? styles.swayReverse : styles.sway}>
            <rect x="-4" y={-h} width="8" height={h} rx="4" className={styles.stalk} />
            {[0.25, 0.5, 0.75].map((p) => (
              <line key={p} x1="-4" x2="4" y1={-h * p} y2={-h * p} className={styles.joint} />
            ))}
            <ellipse cx="14" cy={-h * 0.85} rx="16" ry="5" transform={`rotate(-25 14 ${-h * 0.85})`} className={styles.bambooLeaf} />
            <ellipse cx="-14" cy={-h * 0.6} rx="16" ry="5" transform={`rotate(25 -14 ${-h * 0.6})`} className={styles.bambooLeaf} />
          </g>
        ))}

        <g transform="translate(900 210)">
          <ellipse cx="0" cy="0" rx="34" ry="11" className={styles.rock} />
          <ellipse cx="0" cy="-14" rx="24" ry="9" className={styles.rockDark} />
          <ellipse cx="0" cy="-26" rx="14" ry="7" className={styles.rock} />
        </g>
        <ellipse cx="310" cy="208" rx="28" ry="10" className={styles.rock} />

        <g transform="translate(600 198)">
          <ellipse cx="0" cy="6" rx="170" ry="13" className={styles.pond} />
          <circle cx="-110" cy="5" r="13" className={styles.pad} />
          <circle cx="116" cy="7" r="11" className={styles.pad} />
          <g className={styles.lotus}>
            {PETAL_ANGLES.map((angle) => (
              <path
                key={angle}
                d={PETAL_PATH}
                transform={`rotate(${angle})`}
                className={angle === 0 ? styles.petalCenter : styles.petal}
              />
            ))}
          </g>
        </g>

        <circle cx="440" cy="140" r="3" className={styles.firefly} />
        <circle cx="780" cy="120" r="3" className={styles.fireflyLate} />
      </svg>
    </>
  );
}

export default function AdminEmail({ emailLogs }: { emailLogs: EmailLogRow[] }) {
  const [connection, setConnection] = useState<Connection>("idle");
  const [checkedAt, setCheckedAt] = useState("");
  const [notice, setNotice] = useState<Notice>(null);
  const [testEmail, setTestEmail] = useState("");
  const [busy, setBusy] = useState<"verify" | "send" | null>(null);
  const [recent, setRecent] = useState<string[]>([]);
  const [copiedId, setCopiedId] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<Filter>("ALL");
  const [sort, setSort] = useState<SortKey>("default");

  const rows = useMemo<LogView[]>(
    () =>
      emailLogs.map((l) => ({
        ...l,
        kind: kindOf(l.status),
        domain: l.recipient.split("@")[1]?.toLowerCase() || "unknown",
      })),
    [emailLogs]
  );

  const counts = useMemo<Record<Filter, number>>(
    () => ({
      ALL: rows.length,
      sent: rows.filter((r) => r.kind === "sent").length,
      failed: rows.filter((r) => r.kind === "failed").length,
      pending: rows.filter((r) => r.kind === "pending").length,
    }),
    [rows]
  );

  const domains = useMemo(() => {
    const map = new Map<string, number>();
    rows.forEach((r) => map.set(r.domain, (map.get(r.domain) ?? 0) + 1));
    return [...map.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 5);
  }, [rows]);

  const latestFailure = useMemo(() => rows.find((r) => r.kind === "failed"), [rows]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = rows.filter(
      (r) =>
        (filter === "ALL" || r.kind === filter) &&
        (!q || [r.recipient, r.subject, r.status].some((v) => v.toLowerCase().includes(q)))
    );
    if (sort === "oldest") return [...list].reverse();
    if (sort === "recipient") return [...list].sort((a, b) => a.recipient.localeCompare(b.recipient));
    if (sort === "subject") return [...list].sort((a, b) => a.subject.localeCompare(b.subject));
    return list;
  }, [rows, search, filter, sort]);

  const rate = counts.ALL ? (counts.sent / counts.ALL) * 100 : 0;
  const arcs = (["sent", "failed", "pending"] as Kind[])
    .map((kind) => ({ kind, count: counts[kind], pct: counts.ALL ? (counts[kind] / counts.ALL) * 100 : 0 }))
    .filter((a) => a.count > 0);
  const maxDomain = Math.max(1, ...domains.map(([, n]) => n));
  const isFiltered = Boolean(search) || filter !== "ALL" || sort !== "default";
  const isValidEmail = EMAIL_RE.test(testEmail.trim());

  const verifyConnection = async () => {
    setBusy("verify");
    setConnection("checking");
    setNotice(null);
    try {
      const { ok, data } = await callSmtp();
      const connected = ok && data.ok !== false;
      setConnection(connected ? "connected" : "failed");
      setNotice({ type: connected ? "success" : "error", text: data.message || data.error || (connected ? "SMTP connection verified." : "SMTP verification failed.") });
    } catch {
      setConnection("failed");
      setNotice({ type: "error", text: "Could not reach the server. Please try again." });
    } finally {
      setCheckedAt(new Date().toLocaleTimeString());
      setBusy(null);
    }
  };

  const sendTest = async (e: FormEvent) => {
    e.preventDefault();
    const to = testEmail.trim();
    if (!EMAIL_RE.test(to)) {
      setNotice({ type: "error", text: "Enter a valid recipient email address." });
      return;
    }
    setBusy("send");
    setNotice(null);
    try {
      const { ok, data } = await callSmtp({
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ to }),
      });
      if (ok && data.ok) {
        setNotice({ type: "success", text: `Test email sent to ${to}.` });
        setRecent((prev) => [to, ...prev.filter((r) => r !== to)].slice(0, 3));
      } else {
        setNotice({ type: "error", text: data.error || "Failed to send the test email." });
      }
    } catch {
      setNotice({ type: "error", text: "Could not reach the server. Please try again." });
    } finally {
      setBusy(null);
    }
  };

  const copyRecipient = async (row: LogView) => {
    try {
      await navigator.clipboard.writeText(row.recipient);
      setCopiedId(row.id);
      setTimeout(() => setCopiedId(""), 1600);
    } catch {
      setCopiedId("");
    }
  };

  const resetFilters = () => {
    setSearch("");
    setFilter("ALL");
    setSort("default");
  };

  const { label: connLabel, Icon: ConnIcon, className: connClass } = CONNECTION_META[connection];

  return (
    <section className={styles.panel}>
      <div className={styles.sky} aria-hidden="true">
        <SkyScene />
      </div>

      <div className={styles.content}>
        <header className={styles.header}>
          <span className={styles.eyebrow}>
            <Flower2 size={16} aria-hidden="true" />
            Mindful Messages
          </span>
          <p className={styles.subtitle}>
            Keep every welcome, receipt and reminder flowing. Check your mail server, send a test and review each delivery.
          </p>
        </header>

        {notice && (
          <div className={`${styles.notice} ${styles[`notice_${notice.type}`]}`} role="status">
            {notice.type === "success" ? <CheckCircle2 size={18} aria-hidden="true" /> : <AlertCircle size={18} aria-hidden="true" />}
            <span>{notice.text}</span>
            <button type="button" onClick={() => setNotice(null)} aria-label="Dismiss message" className={styles.noticeClose}>
              <X size={16} aria-hidden="true" />
            </button>
          </div>
        )}

        <div className={styles.controls}>
          <article className={styles.card} aria-labelledby="smtp-title">
            <div className={styles.cardHead}>
              <span className={styles.cardIcon}>
                <Server size={20} aria-hidden="true" />
              </span>
              <div className={styles.cardHeadText}>
                <h2 id="smtp-title" className={styles.cardTitle}>
                  SMTP connection
                </h2>
                <p className={styles.cardMeta}>{checkedAt ? `Last checked at ${checkedAt}` : "Not checked yet"}</p>
              </div>
              <span className={`${styles.pill} ${connClass}`}>
                <ConnIcon size={14} aria-hidden="true" className={connection === "checking" ? styles.spin : ""} />
                {connLabel}
              </span>
            </div>
            <button type="button" onClick={verifyConnection} disabled={busy !== null} className={styles.secondaryBtn}>
              {busy === "verify" ? <Loader2 size={16} className={styles.spin} aria-hidden="true" /> : <PlugZap size={16} aria-hidden="true" />}
              Verify SMTP Connection
            </button>
          </article>

          <form className={styles.card} onSubmit={sendTest} aria-labelledby="test-title">
            <div className={styles.cardHead}>
              <span className={styles.cardIcon}>
                <Send size={20} aria-hidden="true" />
              </span>
              <div className={styles.cardHeadText}>
                <h2 id="test-title" className={styles.cardTitle}>
                  Send a test email
                </h2>
                <p className={styles.cardMeta}>Confirm that messages reach an inbox</p>
              </div>
            </div>
            <div className={styles.sendRow}>
              <div className={styles.inputWrap}>
                <Mail size={18} className={styles.inputIcon} aria-hidden="true" />
                <input
                  type="email"
                  value={testEmail}
                  onChange={(e) => setTestEmail(e.target.value)}
                  placeholder="Test recipient email"
                  aria-label="Test recipient email"
                  className={styles.input}
                />
              </div>
              <button type="submit" disabled={busy !== null || !isValidEmail} className={styles.primaryBtn}>
                {busy === "send" ? <Loader2 size={16} className={styles.spin} aria-hidden="true" /> : <SendHorizontal size={16} aria-hidden="true" />}
                Send Test Email
              </button>
            </div>
            {recent.length > 0 && (
              <div className={styles.recent}>
                <span className={styles.recentLabel}>Recent:</span>
                {recent.map((r) => (
                  <button key={r} type="button" onClick={() => setTestEmail(r)} className={styles.recentChip}>
                    {r}
                  </button>
                ))}
              </div>
            )}
          </form>
        </div>

        <div className={styles.filters} role="group" aria-label="Filter emails by status">
          {FILTERS.map(({ value, label, Icon, tone }) => (
            <button
              key={value}
              type="button"
              aria-pressed={filter === value}
              onClick={() => setFilter(value)}
              className={`${styles.filter} ${tone} ${filter === value ? styles.filterActive : ""}`}
            >
              <span className={styles.filterIcon}>
                <Icon size={20} aria-hidden="true" />
              </span>
              <span className={styles.filterBody}>
                <strong className={styles.filterCount}>{counts[value]}</strong>
                <span className={styles.filterLabel}>{label}</span>
              </span>
            </button>
          ))}
        </div>

        <div className={styles.chartsGrid}>
          <section className={styles.card} aria-labelledby="delivery-title">
            <h2 id="delivery-title" className={styles.cardTitle}>
              Delivery health
            </h2>
            {counts.ALL === 0 ? (
              <p className={styles.emptyText}>No emails logged yet.</p>
            ) : (
              <div className={styles.donutLayout}>
                <div className={styles.donut}>
                  <svg
                    className={styles.donutSvg}
                    viewBox="0 0 120 120"
                    fill="none"
                    role="img"
                    aria-label={`${counts.sent} of ${counts.ALL} emails delivered`}
                  >
                    <circle className={styles.donutTrack} cx="60" cy="60" r="48" />
                    {
                      arcs.reduce(
                        (acc, arc) => {
                          const gap = arcs.length > 1 ? 1.2 : 0;
                          const length = Math.max(arc.pct - gap, 0.5);
                          acc.nodes.push(
                            <circle
                              key={arc.kind}
                              className={`${styles.segment} ${KIND_TONE[arc.kind]}`}
                              cx="60"
                              cy="60"
                              r="48"
                              pathLength={100}
                              strokeDasharray={`${length} ${100 - length}`}
                              strokeDashoffset={-(acc.cursor + gap / 2)}
                            >
                              <title>{`${arc.kind}: ${arc.count}`}</title>
                            </circle>
                          );
                          acc.cursor += arc.pct;
                          return acc;
                        },
                        { nodes: [] as React.ReactNode[], cursor: 0 }
                      ).nodes
                    }
                  </svg>
                  <div className={styles.donutCenter}>
                    <strong>{Math.round(rate)}%</strong>
                    <span>delivered</span>
                  </div>
                </div>
                <ul className={styles.legend}>
                  {FILTERS.slice(1).map(({ value, label, tone }) => (
                    <li key={value} className={`${styles.legendItem} ${tone}`}>
                      <span className={styles.swatch} aria-hidden="true" />
                      <span className={styles.legendName}>{label}</span>
                      <span className={styles.legendCount}>{counts[value]}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {latestFailure && (
              <p className={styles.failure}>
                <MailX size={16} aria-hidden="true" />
                <span>
                  Latest failure: <strong>{latestFailure.recipient}</strong> — {latestFailure.subject}
                </span>
              </p>
            )}
          </section>

          <section className={styles.card} aria-labelledby="domains-title">
            <h2 id="domains-title" className={styles.cardTitle}>
              Top recipient domains
            </h2>
            {domains.length === 0 ? (
              <p className={styles.emptyText}>No recipients yet.</p>
            ) : (
              <ul className={styles.barList}>
                {domains.map(([domain, count]) => (
                  <li key={domain} className={styles.barRow}>
                    <div className={styles.barLabelRow}>
                      <span className={styles.barName}>
                        <Globe size={14} aria-hidden="true" />
                        {domain}
                      </span>
                      <strong className={styles.barValue}>{count}</strong>
                    </div>
                    <Bar width={(count / maxDomain) * 100} />
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <div className={styles.tableCard}>
          <div className={styles.toolbar}>
            <div className={styles.searchWrap}>
              <Search size={18} className={styles.searchIcon} aria-hidden="true" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search recipient, subject or status..."
                aria-label="Search email logs"
                className={styles.search}
              />
              {search && (
                <button type="button" onClick={() => setSearch("")} aria-label="Clear search" className={styles.clear}>
                  <X size={16} aria-hidden="true" />
                </button>
              )}
            </div>

            <label className={styles.selectWrap}>
              <ArrowUpDown size={16} aria-hidden="true" />
              <select value={sort} onChange={(e) => setSort(e.target.value as SortKey)} aria-label="Sort email logs" className={styles.select}>
                <option value="default">Default order</option>
                <option value="oldest">Oldest first</option>
                <option value="recipient">Recipient A–Z</option>
                <option value="subject">Subject A–Z</option>
              </select>
            </label>

            <div className={styles.toolbarFoot}>
              <span className={styles.resultCount} aria-live="polite">
                Showing {filtered.length} of {rows.length}
              </span>
              {isFiltered && (
                <button type="button" onClick={resetFilters} className={styles.resetBtn}>
                  <RotateCcw size={14} aria-hidden="true" />
                  Reset filters
                </button>
              )}
            </div>
          </div>

          <DataTable
            title="Email Logs (Nodemailer + Juice)"
            filename="serena-email-logs"
            data={filtered}
            columns={[
              {
                key: "recipient",
                header: "Recipient",
                exportValue: (l) => l.recipient,
                render: (l) => (
                  <span className={styles.recipient}>
                    <Mail size={14} aria-hidden="true" />
                    {l.recipient}
                  </span>
                ),
              },
              {
                key: "subject",
                header: "Subject",
                exportValue: (l) => l.subject,
                render: (l) => l.subject,
              },
              {
                key: "status",
                header: "Status",
                exportValue: (l) => l.status,
                render: (l) => (
                  <span className={`${styles.badge} ${KIND_TONE[l.kind]}`}>
                    <span className={styles.dot} />
                    {l.status}
                  </span>
                ),
              },
              {
                key: "sentAt",
                header: "Date",
                exportValue: (l) => l.sentAt,
                render: (l) => l.sentAt,
              },
              {
                key: "actions",
                header: "Actions",
                render: (l) => (
                  <div className={styles.actions}>
                    <button
                      type="button"
                      onClick={() => copyRecipient(l)}
                      className={styles.action}
                      title="Copy recipient"
                      aria-label={`Copy ${l.recipient}`}
                    >
                      {copiedId === l.id ? <Check size={16} /> : <Copy size={16} />}
                    </button>
                    <button
                      type="button"
                      onClick={() => setTestEmail(l.recipient)}
                      className={styles.action}
                      title="Use as test recipient"
                      aria-label={`Use ${l.recipient} as test recipient`}
                    >
                      <SendHorizontal size={16} />
                    </button>
                  </div>
                ),
              },
            ]}
          />
        </div>
      </div>

      <div className={styles.ground} aria-hidden="true">
        <GroundScene />
      </div>
    </section>
  );
}