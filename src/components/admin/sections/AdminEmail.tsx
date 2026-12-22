"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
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
  Plus,
  PlugZap,
  RotateCcw,
  Search,
  Send,
  SendHorizontal,
  Server,
  Sparkles,
  Trash2,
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
const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://www.samachitta.com";

type EmailTemplateId = "welcome" | "course" | "wellness" | "custom";

interface EmailDraft {
  subject: string;
  preheader: string;
  headline: string;
  body: string;
  ctaText: string;
  ctaUrl: string;
}

interface AudienceRecipient {
  email: string;
  name: string;
  sources: string[];
  canReceiveCampaigns: boolean;
}

const EMAIL_TEMPLATES: { id: EmailTemplateId; label: string; description: string }[] = [
  { id: "welcome", label: "Mindful welcome", description: "A warm introduction to SamaChitta" },
  { id: "course", label: "Course announcement", description: "Share a learning opportunity" },
  { id: "wellness", label: "Wellness check-in", description: "A gentle note for your community" },
  { id: "custom", label: "Start from scratch", description: "Create your own message" },
];

const EMAIL_DRAFTS: Record<EmailTemplateId, EmailDraft> = {
  welcome: {
    subject: "A little space for your wellbeing",
    preheader: "Welcome to a calmer, more mindful journey with SamaChitta.",
    headline: "Welcome to SamaChitta",
    body: "Hello,\n\nWe’re glad you’re here. SamaChitta is a space to pause, reconnect with yourself, and build small mindful practices that support everyday wellbeing.\n\nTake your time, explore what resonates, and remember that every journey begins with one gentle breath.",
    ctaText: "Explore SamaChitta",
    ctaUrl: SITE_URL,
  },
  course: {
    subject: "Your next step toward a more mindful life",
    preheader: "Discover guided support for your personal growth.",
    headline: "Make space for your next chapter",
    body: "Hello,\n\nOur guided courses bring practical meditation and personal-growth tools into your everyday routine. Explore the course options and choose the pace that feels right for you.\n\nWe’d love to support you along the way.",
    ctaText: "Explore courses",
    ctaUrl: SITE_URL,
  },
  wellness: {
    subject: "A gentle reminder to pause",
    preheader: "A small moment of care can make a meaningful difference.",
    headline: "Take one mindful breath",
    body: "Hello,\n\nWherever today finds you, take a moment to soften your shoulders and notice one full breath in and out. You don’t need to change anything—just give yourself a little space to be present.\n\nWishing you a peaceful day,\nThe SamaChitta Team",
    ctaText: "Visit SamaChitta",
    ctaUrl: SITE_URL,
  },
  custom: {
    subject: "A mindful note from SamaChitta",
    preheader: "",
    headline: "Your headline",
    body: "Hello,\n\nWrite your message here.",
    ctaText: "",
    ctaUrl: "",
  },
};

function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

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
  const data = (await res.json().catch(() => ({}))) as {
    ok?: boolean;
    message?: string;
    error?: string;
    connectedEmail?: string;
    sentCount?: number;
    failedCount?: number;
  };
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
  const router = useRouter();
  const [connection, setConnection] = useState<Connection>("checking");
  const [checkedAt, setCheckedAt] = useState("");
  const [senderEmail, setSenderEmail] = useState("");
  const [notice, setNotice] = useState<Notice>(null);
  const [successEmail, setSuccessEmail] = useState("");
  const [testEmail, setTestEmail] = useState("");
  const [audience, setAudience] = useState<AudienceRecipient[]>([]);
  const [selectedRecipients, setSelectedRecipients] = useState<string[]>([]);
  const [customRecipientInput, setCustomRecipientInput] = useState("");
  const [customRecipients, setCustomRecipients] = useState<string[]>([]);
  const [customConsentConfirmed, setCustomConsentConfirmed] = useState(false);
  const [audienceSearch, setAudienceSearch] = useState("");
  const [audiencePage, setAudiencePage] = useState(1);
  const [audiencePageSize, setAudiencePageSize] = useState<number | "all">(10);
  const [audienceLoading, setAudienceLoading] = useState(true);
  const [templateId, setTemplateId] = useState<EmailTemplateId>("welcome");
  const [draft, setDraft] = useState<EmailDraft>(EMAIL_DRAFTS.welcome);
  const [busy, setBusy] = useState<"verify" | "send" | "compose" | null>(null);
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
  const typedCustomRecipients = useMemo(
    () => [...new Set(customRecipientInput.split(/[,;\n]+/).map((email) => email.trim().toLowerCase()).filter(Boolean))],
    [customRecipientInput]
  );
  const hasInvalidCustomRecipient = typedCustomRecipients.some((email) => !EMAIL_RE.test(email));
  const allCustomRecipients = [...new Set([...customRecipients, ...typedCustomRecipients])];
  const eligibleRecipients = useMemo(
    () => audience.filter((recipient) => recipient.canReceiveCampaigns),
    [audience]
  );
  const selectAllList = eligibleRecipients
    .filter((recipient) => !customRecipients.includes(recipient.email))
    .slice(0, Math.max(0, 500 - customRecipients.length));
  const allEligibleSelected =
    selectAllList.length > 0 && selectAllList.every((recipient) => selectedRecipients.includes(recipient.email));
  const visibleAudience = useMemo(() => {
    const query = audienceSearch.trim().toLowerCase();
    return audience.filter((recipient) =>
      !query || [recipient.email, recipient.name, ...recipient.sources].some((value) => value.toLowerCase().includes(query))
    );
  }, [audience, audienceSearch]);
  const effectivePageSize = audiencePageSize === "all" ? Math.max(visibleAudience.length, 1) : audiencePageSize;
  const audiencePageCount = Math.max(1, Math.ceil(visibleAudience.length / effectivePageSize));
  const pageAudience = visibleAudience.slice((audiencePage - 1) * effectivePageSize, audiencePage * effectivePageSize);
  const pageEligible = pageAudience.filter(
    (recipient) => recipient.canReceiveCampaigns && !customRecipients.includes(recipient.email)
  );
  const pageAllSelected = pageEligible.length > 0 && pageEligible.every((recipient) => selectedRecipients.includes(recipient.email));
  const canSendComposed =
    selectedRecipients.length + allCustomRecipients.length > 0 && selectedRecipients.length + allCustomRecipients.length <= 500 &&
    !hasInvalidCustomRecipient && (typedCustomRecipients.length === 0 || customConsentConfirmed) &&
    Boolean(draft.subject.trim() && draft.headline.trim() && draft.body.trim()) &&
    (!draft.ctaText.trim() || isHttpUrl(draft.ctaUrl.trim()));

  useEffect(() => {
    let cancelled = false;
    callSmtp()
      .then(({ ok, data }) => {
        if (cancelled) return;
        setSenderEmail(data.connectedEmail || "");
        setConnection(ok && data.ok !== false ? "connected" : "failed");
        setCheckedAt(new Date().toLocaleTimeString());
      })
      .catch(() => {
        if (!cancelled) setConnection("failed");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/admin/email-audience")
      .then(async (response) => {
        const data = (await response.json().catch(() => ({}))) as {
          recipients?: AudienceRecipient[];
          error?: string;
        };
        if (!response.ok) throw new Error(data.error || "Could not load email audience.");
        return data.recipients || [];
      })
      .then((recipients) => {
        if (!cancelled) setAudience(recipients);
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setNotice({ type: "error", text: error instanceof Error ? error.message : "Could not load email audience." });
        }
      })
      .finally(() => {
        if (!cancelled) setAudienceLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!successEmail) return;
    const refreshTimer = window.setTimeout(() => {
      setSuccessEmail("");
      router.refresh();
    }, 2500);
    return () => window.clearTimeout(refreshTimer);
  }, [successEmail, router]);

  const verifyConnection = async () => {
    setBusy("verify");
    setConnection("checking");
    setNotice(null);
    try {
      const { ok, data } = await callSmtp();
      const connected = ok && data.ok !== false;
      setSenderEmail(data.connectedEmail || "");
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
        setNotice(null);
        setSuccessEmail(to);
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

  const selectTemplate = (value: string) => {
    const nextTemplate = EMAIL_TEMPLATES.find((template) => template.id === value);
    if (!nextTemplate) return;
    setTemplateId(nextTemplate.id);
    setDraft({ ...EMAIL_DRAFTS[nextTemplate.id] });
  };

  const toggleRecipient = (email: string) => {
    setSelectedRecipients((current) => {
      if (current.includes(email)) return current.filter((value) => value !== email);
      return current.length + customRecipients.length < 500 ? [...current, email] : current;
    });
  };

  const selectAllEligible = () => {
    setSelectedRecipients(allEligibleSelected ? [] : selectAllList.map((recipient) => recipient.email));
  };

  const selectCurrentPage = () => {
    setSelectedRecipients((current) => {
      if (pageAllSelected) {
        const pageEmails = new Set(pageEligible.map((recipient) => recipient.email));
        return current.filter((email) => !pageEmails.has(email));
      }
      const currentOutsidePage = current.filter((email) => !pageEligible.some((recipient) => recipient.email === email));
      const remaining = Math.max(0, 500 - currentOutsidePage.length - customRecipients.length);
      return [...currentOutsidePage, ...pageEligible.map((recipient) => recipient.email).slice(0, remaining)];
    });
  };

  const addCustomRecipient = () => {
    const emails = typedCustomRecipients;
    if (emails.length === 0 || hasInvalidCustomRecipient) {
      setNotice({ type: "error", text: "Enter valid custom recipient email addresses, separated by commas or new lines." });
      return;
    }
    if (!customConsentConfirmed) {
      setNotice({ type: "error", text: "Confirm that this recipient asked for or agreed to receive the email." });
      return;
    }
    const newEmails = emails.filter((email) => !selectedRecipients.includes(email) && !customRecipients.includes(email));
    if (selectedRecipients.length + customRecipients.length + newEmails.length > 500) {
      setNotice({ type: "error", text: "You can send to up to 500 recipients at once." });
      return;
    }
    if (newEmails.length === 0) {
      setNotice({ type: "info", text: "That recipient is already selected." });
      return;
    }
    const audienceEmails = new Set(eligibleRecipients.map((recipient) => recipient.email));
    setSelectedRecipients((current) => [...current, ...newEmails.filter((email) => audienceEmails.has(email))]);
    setCustomRecipients((current) => [...current, ...newEmails.filter((email) => !audienceEmails.has(email))]);
    setCustomRecipientInput("");
    setCustomConsentConfirmed(false);
    setNotice(null);
  };

  const sendComposedEmail = async (e: FormEvent) => {
    e.preventDefault();
    if (hasInvalidCustomRecipient) {
      setNotice({ type: "error", text: "Check the custom addresses. Separate multiple email addresses with commas or new lines." });
      return;
    }
    if (typedCustomRecipients.length > 0 && !customConsentConfirmed) {
      setNotice({ type: "error", text: "Confirm that custom recipients agreed to receive this email." });
      return;
    }
    if (!canSendComposed) {
      setNotice({ type: "error", text: "Complete the recipient and message fields. Use an http or https link for the button." });
      return;
    }
    setBusy("compose");
    setNotice(null);
    try {
      const { ok, data } = await callSmtp({
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "compose",
          recipients: selectedRecipients,
          customRecipients: allCustomRecipients,
          customRecipientConsentConfirmed: customConsentConfirmed || customRecipients.length > 0,
          templateId,
          ...draft,
        }),
      });
      if (ok && data.ok) {
        setNotice(null);
        const totalRequested = selectedRecipients.length + allCustomRecipients.length;
        setSuccessEmail(`${data.sentCount ?? totalRequested} recipient${(data.sentCount ?? totalRequested) === 1 ? "" : "s"}`);
        if ((data.failedCount ?? 0) > 0) {
          setNotice({ type: "error", text: `${data.failedCount} selected email${data.failedCount === 1 ? "" : "s"} could not be sent. Check the email logs after refresh.` });
        }
        const allRecipients = [...selectedRecipients, ...allCustomRecipients];
        setRecent((prev) => [...allRecipients, ...prev.filter((recipient) => !allRecipients.includes(recipient))].slice(0, 3));
      } else {
        setNotice({ type: "error", text: data.error || "Failed to send the email." });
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
    <>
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
            <div className={styles.senderAddress}>
              <MailCheck size={16} aria-hidden="true" />
              <span>Sending from</span>
              <strong>{senderEmail || "Loading configured mailbox…"}</strong>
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

        <section className={styles.composer} aria-labelledby="composer-title">
          <div className={styles.composerHeader}>
            <div className={styles.composerHeading}>
              <span className={styles.cardIcon}>
                <Sparkles size={20} aria-hidden="true" />
              </span>
              <div>
                <h2 id="composer-title" className={styles.cardTitle}>Create a branded email</h2>
                <p className={styles.cardMeta}>Choose a SamaChitta template, personalize it, then preview before sending.</p>
              </div>
            </div>
            <label className={styles.templatePicker}>
              <span>Email template</span>
              <select value={templateId} onChange={(event) => selectTemplate(event.target.value)} className={styles.fieldControl}>
                {EMAIL_TEMPLATES.map((template) => (
                  <option key={template.id} value={template.id}>{template.label}</option>
                ))}
              </select>
              <small>{EMAIL_TEMPLATES.find((template) => template.id === templateId)?.description}</small>
            </label>
          </div>

          <div className={styles.composerGrid}>
            <form className={styles.editor} onSubmit={sendComposedEmail}>
              <section className={styles.audiencePicker} aria-labelledby="audience-title">
                <div className={styles.audienceHeading}>
                  <div>
                    <h3 id="audience-title" className={styles.audienceTitle}>Choose recipients</h3>
                    <p className={styles.audienceSummary}>
                      {audienceLoading
                        ? "Loading account and assessment emails…"
                        : `${audience.length} unique contacts · ${audience.filter((recipient) => recipient.sources.includes("Assessment")).length} assessment emails · ${eligibleRecipients.length} consented contacts`}
                    </p>
                  </div>
                  <div className={styles.audienceSelectActions}>
                    <button
                      type="button"
                      onClick={selectCurrentPage}
                      disabled={audienceLoading || pageEligible.length === 0}
                      className={styles.selectAllButton}
                    >
                      {pageAllSelected ? "Clear this page" : "Select page"}
                    </button>
                    <label className={`${styles.selectAllControl} ${audienceLoading || eligibleRecipients.length === 0 ? styles.selectAllControlDisabled : ""}`}>
                      <input
                        type="checkbox"
                        checked={allEligibleSelected}
                        onChange={selectAllEligible}
                        disabled={audienceLoading || eligibleRecipients.length === 0}
                      />
                      <span>{eligibleRecipients.length > 500 ? "Select first 500 consented" : "Select all consented contacts"}</span>
                    </label>
                  </div>
                </div>
                <div className={styles.audienceStats}>
                  <span><strong>{selectedRecipients.length + allCustomRecipients.length}</strong> selected</span>
                  <span>{audience.length - eligibleRecipients.length} not opted in</span>
                </div>
                <input
                  type="search"
                  value={audienceSearch}
                  onChange={(event) => {
                    setAudienceSearch(event.target.value);
                    setAudiencePage(1);
                  }}
                  placeholder="Search name or email"
                  aria-label="Search email audience"
                  className={styles.fieldControl}
                />
                <div className={styles.audienceList} aria-live="polite">
                  {audienceLoading ? (
                    <p className={styles.audienceEmpty}><Loader2 size={16} className={styles.spin} /> Loading email audience…</p>
                  ) : visibleAudience.length === 0 ? (
                    <p className={styles.audienceEmpty}>No matching email addresses.</p>
                  ) : pageAudience.map((recipient) => (
                    <label key={recipient.email} className={`${styles.audienceRow} ${!recipient.canReceiveCampaigns ? styles.audienceRowDisabled : ""}`}>
                      <input
                        type="checkbox"
                        checked={selectedRecipients.includes(recipient.email)}
                        onChange={() => toggleRecipient(recipient.email)}
                        disabled={!recipient.canReceiveCampaigns || (!selectedRecipients.includes(recipient.email) && selectedRecipients.length + allCustomRecipients.length >= 500)}
                        title={recipient.canReceiveCampaigns ? "Select this consented contact" : "Campaign consent is not recorded for this contact"}
                      />
                      <span className={styles.audienceIdentity}>
                        <strong>{recipient.name || recipient.email}</strong>
                        {recipient.name && <span>{recipient.email}</span>}
                      </span>
                      <span className={styles.audienceTags}>
                        {recipient.sources.map((source) => <span key={source} className={styles.sourceTag}>{source}</span>)}
                        {recipient.canReceiveCampaigns
                          ? <span className={styles.subscribedTag}>Consented</span>
                          : <span className={styles.notSubscribedTag}>Not opted in</span>}
                      </span>
                    </label>
                  ))}
                </div>
                {!audienceLoading && visibleAudience.length > 0 && (
                  <div className={styles.audiencePagination}>
                    <span>
                      Showing {(audiencePage - 1) * effectivePageSize + 1}–{Math.min(audiencePage * effectivePageSize, visibleAudience.length)} of {visibleAudience.length}
                    </span>
                    <div className={styles.audiencePageActions}>
                      <label className={styles.pageSizePicker}>
                        <span>Show</span>
                        <select
                          value={audiencePageSize}
                          onChange={(event) => {
                            const value = event.target.value;
                            setAudiencePageSize(value === "all" ? "all" : Number(value));
                            setAudiencePage(1);
                          }}
                          aria-label="Recipients per page"
                        >
                          <option value={10}>10</option>
                          <option value={25}>25</option>
                          <option value={50}>50</option>
                          <option value="all">All</option>
                        </select>
                      </label>
                      <button
                        type="button"
                        onClick={() => setAudiencePage((page) => Math.max(1, page - 1))}
                        disabled={audiencePage <= 1 || audiencePageSize === "all"}
                        aria-label="Previous recipient page"
                      >
                        Previous
                      </button>
                      <strong>Page {audiencePage} of {audiencePageCount}</strong>
                      <button
                        type="button"
                        onClick={() => setAudiencePage((page) => Math.min(audiencePageCount, page + 1))}
                        disabled={audiencePage >= audiencePageCount || audiencePageSize === "all"}
                        aria-label="Next recipient page"
                      >
                        Next
                      </button>
                    </div>
                  </div>
                )}
                <div className={styles.customRecipientPanel}>
                  <div>
                    <strong>Send to custom email addresses</strong>
                    <p>Enter one or more addresses below. They are used for this send only and are not saved to your contacts.</p>
                  </div>
                  <div className={styles.customRecipientRow}>
                    <input
                      type="text"
                      value={customRecipientInput}
                      onChange={(event) => setCustomRecipientInput(event.target.value)}
                      placeholder="person@example.com, another@example.com"
                      aria-label="Custom email recipients, separated by commas or new lines"
                      autoComplete="email"
                      className={styles.fieldControl}
                    />
                    <button
                      type="button"
                      onClick={addCustomRecipient}
                      disabled={typedCustomRecipients.length === 0 || hasInvalidCustomRecipient || !customConsentConfirmed || selectedRecipients.length + customRecipients.length >= 500}
                      className={styles.selectAllButton}
                    >
                      <Plus size={15} aria-hidden="true" /> Add to selection
                    </button>
                  </div>
                  <label className={styles.customConsentCheck}>
                    <input
                      type="checkbox"
                      checked={customConsentConfirmed}
                      onChange={(event) => setCustomConsentConfirmed(event.target.checked)}
                    />
                    <span>I confirm every custom recipient explicitly asked for or agreed to receive this email.</span>
                  </label>
                  {customRecipients.length > 0 && (
                    <ul className={styles.customRecipientList} aria-label="Added custom recipients">
                      {customRecipients.map((email) => (
                        <li key={email}>
                          <span>{email}</span>
                          <button
                            type="button"
                            onClick={() => setCustomRecipients((current) => current.filter((value) => value !== email))}
                            aria-label={`Remove ${email}`}
                            title="Remove custom recipient"
                          >
                            <Trash2 size={14} aria-hidden="true" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
                <p className={styles.audienceNotice}>
                  Contacts without recorded consent stay unselectable in the list. Send directly to custom addresses only when they explicitly requested this message; the confirmation is noted in email logs.
                </p>
              </section>
              <label className={styles.field}>
                <span className={styles.fieldLabel}>Subject</span>
                <input
                  type="text"
                  required
                  maxLength={180}
                  value={draft.subject}
                  onChange={(event) => setDraft((current) => ({ ...current, subject: event.target.value }))}
                  className={styles.fieldControl}
                />
              </label>
              <label className={styles.field}>
                <span className={styles.fieldLabel}>Preview text</span>
                <input
                  type="text"
                  maxLength={180}
                  value={draft.preheader}
                  onChange={(event) => setDraft((current) => ({ ...current, preheader: event.target.value }))}
                  placeholder="A short line shown beside the subject in inboxes"
                  className={styles.fieldControl}
                />
              </label>
              <label className={styles.field}>
                <span className={styles.fieldLabel}>Headline</span>
                <input
                  type="text"
                  required
                  maxLength={180}
                  value={draft.headline}
                  onChange={(event) => setDraft((current) => ({ ...current, headline: event.target.value }))}
                  className={styles.fieldControl}
                />
              </label>
              <label className={styles.field}>
                <span className={styles.fieldLabel}>Message</span>
                <textarea
                  required
                  maxLength={5000}
                  rows={8}
                  value={draft.body}
                  onChange={(event) => setDraft((current) => ({ ...current, body: event.target.value }))}
                  className={`${styles.fieldControl} ${styles.messageEditor}`}
                />
              </label>
              <div className={styles.ctaFields}>
                <label className={styles.field}>
                  <span className={styles.fieldLabel}>Button label <span className={styles.optional}>Optional</span></span>
                  <input
                    type="text"
                    maxLength={60}
                    value={draft.ctaText}
                    onChange={(event) => setDraft((current) => ({ ...current, ctaText: event.target.value }))}
                    placeholder="Explore SamaChitta"
                    className={styles.fieldControl}
                  />
                </label>
                <label className={styles.field}>
                  <span className={styles.fieldLabel}>Button link</span>
                  <input
                    type="url"
                    value={draft.ctaUrl}
                    onChange={(event) => setDraft((current) => ({ ...current, ctaUrl: event.target.value }))}
                    placeholder="https://www.samachitta.com"
                    className={styles.fieldControl}
                  />
                </label>
              </div>
              <div className={styles.composerActions}>
                <span className={styles.composerHint}>Sent from {senderEmail || "your connected mailbox"}</span>
                <button type="submit" disabled={busy !== null || !canSendComposed} className={styles.primaryBtn}>
                  {busy === "compose" ? <Loader2 size={16} className={styles.spin} aria-hidden="true" /> : <SendHorizontal size={16} aria-hidden="true" />}
                  Send Branded Email
                </button>
              </div>
            </form>

            <aside className={styles.previewPanel} aria-label="Email preview">
              <div className={styles.previewMeta}>
                <span className={styles.previewEyebrow}><Mail size={14} aria-hidden="true" /> Live preview</span>
                <p><strong>From</strong> {senderEmail || "SamaChitta"}</p>
                <p><strong>Subject</strong> {draft.subject || "Your subject line"}</p>
              </div>
              <article className={styles.emailPreview}>
                <div className={styles.previewBrand}>SamaChitta <span>MINDFUL LIVING</span></div>
                {draft.preheader && <p className={styles.previewPreheader}>{draft.preheader}</p>}
                <h3>{draft.headline || "Your headline"}</h3>
                <p className={styles.previewBody}>{draft.body || "Your message will appear here as you write."}</p>
                {draft.ctaText.trim() && isHttpUrl(draft.ctaUrl.trim()) && (
                  <span className={styles.previewButton}>{draft.ctaText}</span>
                )}
                <div className={styles.previewFooter}>With care,<br /><strong>The SamaChitta Team</strong><br />samachitta.com</div>
              </article>
              <p className={styles.previewNote}>The final email uses inline styles for consistent rendering in email apps.</p>
            </aside>
          </div>
        </section>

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
    {successEmail && (
      <div className={styles.successOverlay} role="alertdialog" aria-modal="true" aria-labelledby="email-success-title" aria-describedby="email-success-description">
        <div className={styles.successModal}>
          <span className={styles.successIcon}><CheckCircle2 size={30} aria-hidden="true" /></span>
          <h2 id="email-success-title" className={styles.successTitle}>Email sent successfully</h2>
          <p id="email-success-description" className={styles.successMessage}>
            Your message to <strong>{successEmail}</strong> was accepted for sending. The delivery log will refresh automatically.
          </p>
          <div className={styles.successActions}>
            <span className={styles.refreshHint}>Refreshing in a moment…</span>
            <button
              type="button"
              className={styles.successButton}
              onClick={() => {
                setSuccessEmail("");
                router.refresh();
              }}
            >
              Refresh now
            </button>
          </div>
        </div>
      </div>
    )}
    </>
  );
}