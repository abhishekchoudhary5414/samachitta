"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import {
  Ban,
  CalendarClock,
  CalendarPlus,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  ExternalLink,
  Eye,
  FilterX,
  Flower2,
  Leaf,
  Loader2,
  Mail,
  RefreshCw,
  Search,
  Sprout,
  Sun,
  TriangleAlert,
  UserRound,
  Video,
  Wind,
  X,
  type LucideIcon,
} from "lucide-react";
import ConfirmModal from "@/components/ConfirmModal/ConfirmModal";
import styles from "./SessionMeetingManagement.module.css";

/* ---------- Types ---------- */

interface MeetingRow {
  bookingId: string;
  customerName: string;
  customerEmail: string;
  sessionName: string;
  scheduledDate: string;
  scheduledTime: string;
  timezone: string;
  durationMinutes: number;
  paymentStatus: string;
  meetingStatus: string;
  googleMeetUrl: string | null;
  googleEventId: string | null;
  lastError: string | null;
  notes?: string | null;
  coachId?: string | null;
  coachName?: string | null;
}

interface SessionType {
  id: string;
  name: string;
  durationMinutes: number;
}

interface Coach {
  id: string;
  name: string;
  weeklyAvailability?: Array<{ dayOfWeek: number; startLocal: string; endLocal: string }>;
  unavailableDates?: string[];
}

type Quick = "ALL" | "UPCOMING" | "COMPLETED" | "CANCELLED";
type Range = "ALL" | "DAY" | "WEEK" | "MONTH";
type CardAction = "complete" | "assign" | "detail" | "meet" | "resend" | "cancel" | "copy";

interface Filters {
  search: string;
  quick: Quick;
  status: string;
  range: Range;
  from: string;
  to: string;
}

interface PendingAction {
  bookingId: string;
  payload: Record<string, unknown>;
  title: string;
  message: string;
  okLabel: string;
}

interface AssignState {
  row: MeetingRow;
  coachId: string;
  date: string;
  time: string; // 24h "HH:mm"
}

/* ---------- Constants ---------- */

const PAGE_SIZE = 10;
const NO_FILTERS: Filters = { search: "", quick: "ALL", status: "ALL", range: "ALL", from: "", to: "" };

const STATUS_OPTIONS = ["PENDING", "SCHEDULED", "LINK_GENERATION_FAILED", "RESCHEDULED", "COMPLETED", "CANCELLED"];
const UPCOMING = ["PENDING", "SCHEDULED", "RESCHEDULED"];
const LOCKED = ["COMPLETED", "CANCELLED"];

const RANGES: Array<{ value: Range; label: string }> = [
  { value: "ALL", label: "All" },
  { value: "DAY", label: "Today" },
  { value: "WEEK", label: "Week" },
  { value: "MONTH", label: "Month" },
];

const TILES: Array<{ key: Quick; text: string; Icon: LucideIcon }> = [
  { key: "ALL", text: "Total", Icon: Leaf },
  { key: "UPCOMING", text: "Upcoming", Icon: Sun },
  { key: "COMPLETED", text: "Completed", Icon: Sprout },
  { key: "CANCELLED", text: "Cancelled", Icon: Wind },
];

/* ---------- Helpers ---------- */

const label = (s: string) => s.replace(/_/g, " ");
const dayKey = (iso: string) => iso.slice(0, 10);
const toDate = (iso: string) => new Date(`${dayKey(iso)}T00:00:00`);
const initial = (name: string) => name.trim().charAt(0).toUpperCase() || "?";

/** "14:30" -> "2:30 PM" (the format the API expects) */
const to12h = (v: string) => {
  const [h, m] = v.split(":").map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h >= 12 ? "PM" : "AM"}`;
};

/** "2:30 PM" -> "14:30" (for <input type="time">) */
const to24h = (v: string) => {
  const match = v.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!match) return "";
  const h = (Number(match[1]) % 12) + (match[3].toUpperCase() === "PM" ? 12 : 0);
  return `${String(h).padStart(2, "0")}:${match[2]}`;
};

const inRange = (iso: string, range: Range) => {
  if (range === "ALL") return true;
  const d = toDate(iso);
  const now = new Date();
  if (range === "DAY") return d.toDateString() === now.toDateString();
  if (range === "WEEK") {
    const diff = (d.getTime() - now.getTime()) / 86_400_000;
    return diff >= -1 && diff <= 7;
  }
  return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
};

const isCoachBusy = (rows: MeetingRow[], coach: Coach, key: string, time24: string, ignoreId: string) =>
  rows.some(
    (r) =>
      r.bookingId !== ignoreId &&
      r.coachName === coach.name &&
      dayKey(r.scheduledDate) === key &&
      to24h(r.scheduledTime) === time24 &&
      r.meetingStatus !== "CANCELLED"
  );

/** Free one-hour slots ("HH:00") for a coach on a given day. */
const freeSlots = (coach: Coach, key: string, rows: MeetingRow[], ignoreId: string) => {
  if (!key || coach.unavailableDates?.includes(key)) return [];
  const dow = toDate(key).getDay();
  const slots = new Set<string>();
  coach.weeklyAvailability
    ?.filter((w) => w.dayOfWeek === dow)
    .forEach((w) => {
      for (let h = parseInt(w.startLocal, 10); h < parseInt(w.endLocal, 10); h++) {
        const t = `${String(h).padStart(2, "0")}:00`;
        if (!isCoachBusy(rows, coach, key, t, ignoreId)) slots.add(t);
      }
    });
  return [...slots].sort();
};

const coachAvailability = (coach: Coach, row: MeetingRow, rows: MeetingRow[]) => {
  const key = dayKey(row.scheduledDate);
  if (coach.unavailableDates?.includes(key)) return "Unavailable (leave)";
  if (isCoachBusy(rows, coach, key, to24h(row.scheduledTime), row.bookingId)) return "Occupied";
  const slot = coach.weeklyAvailability?.find((w) => w.dayOfWeek === toDate(key).getDay());
  return slot ? `Free (${slot.startLocal}–${slot.endLocal})` : "Free";
};

/* ---------- Decorative nature scenes ---------- */

/** Seamless wave strip, 2400 units wide (period 300) so it can loop by shifting 1200. */
const wave = (y: number, amp: number) => `M0 ${y} q75 ${-amp} 150 0${" t150 0".repeat(15)} V300 H0Z`;

const RAYS = Array.from({ length: 12 }, (_, i) => i * 30);
const LEAVES: Array<[number, string]> = [
  [150, styles.leafA],
  [380, styles.leafB],
  [620, styles.leafA],
  [840, styles.leafB],
  [1040, styles.leafA],
];
const FIREFLIES: Array<[number, number]> = [
  [210, 140], [330, 118], [470, 96], [560, 58], [690, 70], [760, 108], [900, 128], [1010, 98],
];
const LOTUSES: Array<[number, number, number]> = [
  [250, 238, 1], [430, 256, 0.8], [800, 254, 0.85], [950, 240, 1.05],
];

function Cloud({ x, y, s, drift }: { x: number; y: number; s: number; drift: string }) {
  return (
    <g className={drift}>
      <g transform={`translate(${x} ${y}) scale(${s})`}>
        <ellipse className={styles.cloudShade} cx="0" cy="16" rx="72" ry="10" />
        <rect className={styles.cloud} x="-54" y="0" width="108" height="16" rx="8" />
        <circle className={styles.cloud} cx="-30" cy="2" r="18" />
        <circle className={styles.cloud} cx="-4" cy="-10" r="26" />
        <circle className={styles.cloud} cx="26" cy="-1" r="20" />
      </g>
    </g>
  );
}

function Tree({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <g className={styles.sway}>
        <rect className={styles.trunk} x="-5" y="-70" width="10" height="70" rx="3" />
        <circle className={styles.canopyDark} cx="-26" cy="-78" r="24" />
        <circle className={styles.canopyDark} cx="26" cy="-80" r="26" />
        <circle className={styles.canopy} cx="0" cy="-98" r="34" />
      </g>
    </g>
  );
}

function Pine({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <g className={styles.sway}>
        <rect className={styles.trunk} x="-4" y="-16" width="8" height="16" />
        <polygon className={styles.pine} points="0,-120 -24,-72 24,-72" />
        <polygon className={styles.pine} points="0,-96 -31,-44 31,-44" />
        <polygon className={styles.pine} points="0,-68 -38,-14 38,-14" />
      </g>
    </g>
  );
}

function Lotus({ x, y, s }: { x: number; y: number; s: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <g className={styles.bob}>
        <ellipse className={styles.pad} cx="0" cy="4" rx="26" ry="6" />
        <path className={styles.petal} d="M0 0 C-9 -6 -9 -20 0 -28 C9 -20 9 -6 0 0Z" transform="rotate(-42)" />
        <path className={styles.petal} d="M0 0 C-9 -6 -9 -20 0 -28 C9 -20 9 -6 0 0Z" transform="rotate(42)" />
        <path className={styles.petal} d="M0 0 C-9 -6 -9 -20 0 -28 C9 -20 9 -6 0 0Z" transform="rotate(-20)" />
        <path className={styles.petal} d="M0 0 C-9 -6 -9 -20 0 -28 C9 -20 9 -6 0 0Z" transform="rotate(20)" />
        <path className={styles.petalMid} d="M0 0 C-8 -6 -8 -22 0 -32 C8 -22 8 -6 0 0Z" />
      </g>
    </g>
  );
}

function Bank() {
  return (
    <>
      <path className={styles.bankLight} d="M0 196 Q90 184 175 204 Q250 222 310 252 Q330 266 360 280 H0Z" />
      <path className={styles.bank} d="M0 226 Q80 214 160 236 Q215 250 250 280 H0Z" />
    </>
  );
}

/** Sky, sun, drifting clouds, mountains, birds and falling leaves. Sits behind the header. */
function SkyScene() {
  return (
    <svg
      className={`${styles.scene} ${styles.sky}`}
      viewBox="0 0 1200 320"
      preserveAspectRatio="xMidYMin slice"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <radialGradient id="sky-sun-glow">
          <stop offset="0" className={styles.glowIn} />
          <stop offset="1" className={styles.glowOut} />
        </radialGradient>
      </defs>

      <circle className={styles.pulse} cx="720" cy="100" r="140" fill="url(#sky-sun-glow)" />
      <circle className={`${styles.pulse} ${styles.sunHalo}`} cx="720" cy="100" r="64" />
      <g className={styles.rays}>
        {RAYS.map((a) => (
          <line key={a} x1="720" y1="40" x2="720" y2="26" transform={`rotate(${a} 720 100)`} />
        ))}
      </g>
      <circle className={styles.sun} cx="720" cy="100" r="44" />

      <Cloud x={150} y={130} s={1} drift={styles.driftA} />
      <Cloud x={430} y={62} s={0.8} drift={styles.driftB} />
      <Cloud x={800} y={74} s={1.15} drift={styles.driftC} />
      <Cloud x={1040} y={138} s={0.9} drift={styles.driftA} />

      <path
        className={styles.farHill}
        d="M0 320 V250 L120 190 L200 230 L330 150 L470 235 L560 200 L700 250 L820 175 L960 240 L1080 195 L1200 240 V320Z"
      />
      <path className={styles.midHill} d="M0 320 V262 Q150 215 300 255 T600 250 T900 252 T1200 245 V320Z" />
      <path className={styles.nearHill} d="M0 320 V290 Q200 262 420 288 T840 285 T1200 280 V320Z" />

      <g>
        <g className={styles.bird}>
          <path className={styles.wing} d="M0 70 q8 -9 16 0 q8 -9 16 0" />
        </g>
        <g className={`${styles.bird} ${styles.birdLate}`}>
          <path className={styles.wing} d="M0 104 q6 -7 12 0 q6 -7 12 0" />
        </g>
      </g>

      <g className={styles.leaves}>
        {LEAVES.map(([x, tone], i) => (
          <g key={i} transform={`translate(${x} 0)`}>
            <path className={`${styles.leaf} ${tone}`} d="M0 0 C6 -9 16 -9 22 0 C16 9 6 9 0 0Z" />
          </g>
        ))}
      </g>
    </svg>
  );
}

/** Lake with a meditating figure, lotus flowers, trees and fireflies. Sits at the bottom. */
function LakeScene() {
  return (
    <svg
      className={`${styles.scene} ${styles.lake}`}
      viewBox="0 0 1200 280"
      preserveAspectRatio="xMidYMax slice"
      aria-hidden="true"
      focusable="false"
    >
      <path className={styles.farHill} d="M0 190 Q160 120 320 170 T640 160 T960 150 T1200 170 V220 H0Z" />

      <Pine x={30} y={214} s={1.1} />
      <Tree x={92} y={208} />
      <Tree x={200} y={232} s={0.7} />
      <Tree x={1110} y={208} />
      <Tree x={1004} y={234} s={0.72} />
      <Pine x={1172} y={214} s={1.1} />

      <path className={styles.lakeBody} d="M0 172 Q300 160 600 172 T1200 172 V280 H0Z" />
      <path className={styles.lakeDeep} d="M0 208 Q300 196 600 208 T1200 208 V280 H0Z" />
      <path className={`${styles.wave} ${styles.waveA}`} d={wave(196, 9)} />
      <path className={`${styles.wave} ${styles.waveB}`} d={wave(226, 11)} />

      <ellipse className={styles.ripple} cx="600" cy="216" rx="112" ry="12" />
      <ellipse className={`${styles.ripple} ${styles.rippleLate}`} cx="600" cy="216" rx="112" ry="12" />

      <ellipse className={styles.rockDark} cx="600" cy="214" rx="100" ry="14" />
      <path className={styles.rock} d="M512 214 Q530 176 600 172 Q670 176 688 214Z" />

      <circle className={styles.aura} cx="600" cy="124" r="58" />
      <circle className={styles.haloRing} cx="600" cy="124" r="70" />
      <g className={styles.figure}>
        <ellipse className={styles.legs} cx="600" cy="168" rx="46" ry="11" />
        <path className={styles.robe} d="M572 168 Q574 124 600 120 Q626 124 628 168Z" />
        <path className={styles.arm} d="M577 134 Q558 154 571 166" />
        <path className={styles.arm} d="M623 134 Q642 154 629 166" />
        <circle className={styles.skin} cx="570" cy="166" r="4.5" />
        <circle className={styles.skin} cx="630" cy="166" r="4.5" />
        <circle className={styles.skin} cx="600" cy="106" r="12" />
        <path className={styles.hair} d="M588 105 Q588 92 600 92 Q612 92 612 105 Q606 98 600 98 Q594 98 588 105Z" />
      </g>

      {LOTUSES.map(([x, y, s]) => (
        <Lotus key={x} x={x} y={y} s={s} />
      ))}

      <Bank />
      <g transform="translate(1200 0) scale(-1 1)">
        <Bank />
      </g>

      <g className={styles.fireflies}>
        {FIREFLIES.map(([x, y]) => (
          <circle key={x} className={styles.firefly} cx={x} cy={y} r="3" />
        ))}
      </g>
    </svg>
  );
}

/* ---------- Small components ---------- */

function IconBtn({
  icon: Icon,
  text,
  who,
  onClick,
  disabled,
  danger,
  spin,
}: {
  icon: LucideIcon;
  text: string;
  who: string;
  onClick: () => void;
  disabled?: boolean;
  danger?: boolean;
  spin?: boolean;
}) {
  return (
    <button
      type="button"
      className={`${styles.iconBtn} ${danger ? styles.danger : ""}`}
      title={text}
      aria-label={`${text} – ${who}`}
      disabled={disabled}
      onClick={onClick}
    >
      <Icon size={16} className={spin ? styles.spin : undefined} />
    </button>
  );
}

function MeetingCard({
  row,
  busy,
  copied,
  onAction,
}: {
  row: MeetingRow;
  busy: boolean;
  copied: boolean;
  onAction: (row: MeetingRow, kind: CardAction) => void;
}) {
  const date = toDate(row.scheduledDate);
  const who = row.customerName;
  const act = (kind: CardAction) => () => onAction(row, kind);

  return (
    <li className={`${styles.card} ${styles.tone}`} data-status={row.meetingStatus}>
      <div className={styles.cardTop}>
        <div className={styles.dateBlock} aria-hidden="true">
          <span>{date.toLocaleDateString(undefined, { month: "short" })}</span>
          <strong>{date.getDate()}</strong>
        </div>
        <div className={styles.cardTitle}>
          <span className={styles.primaryText}>{row.sessionName}</span>
          <span className={styles.subText}>
            <Clock size={12} /> {row.scheduledTime} ({row.timezone}) · {row.durationMinutes} min
          </span>
        </div>
        <span className={`${styles.status} ${styles.tone}`} data-status={row.meetingStatus}>
          {label(row.meetingStatus)}
        </span>
      </div>

      <div className={styles.person}>
        <span className={styles.avatar} aria-hidden="true">
          {initial(row.customerName)}
        </span>
        <div className={styles.personText}>
          <span className={styles.primaryText}>{row.customerName}</span>
          <span className={styles.subText}>{row.customerEmail}</span>
        </div>
      </div>

      <div className={styles.metaRow}>
        <span className={styles.badge}>{row.paymentStatus}</span>
        <span className={row.coachName ? styles.coachChip : styles.coachChipEmpty}>
          <UserRound size={13} />
          {row.coachName ?? "No coach assigned"}
        </span>
      </div>

      <div className={styles.meetRow}>
        {row.googleMeetUrl ? (
          <>
            <a href={row.googleMeetUrl} target="_blank" rel="noopener noreferrer" className={styles.meetLink}>
              <Video size={14} /> Join Meet <ExternalLink size={13} />
            </a>
            <IconBtn
              icon={copied ? Check : Copy}
              text={copied ? "Copied" : "Copy Meet link"}
              who={who}
              onClick={act("copy")}
            />
          </>
        ) : (
          <span className={row.lastError ? styles.errorText : styles.subText}>
            {row.lastError && <TriangleAlert size={13} />}
            {row.lastError ? "Link generation failed" : "Meet link not generated"}
          </span>
        )}
      </div>

      <div className={styles.actions}>
        {row.meetingStatus !== "COMPLETED" && (
          <IconBtn icon={CheckCircle2} text="Mark complete" who={who} disabled={busy} onClick={act("complete")} />
        )}
        <IconBtn icon={UserRound} text="Assign coach & time" who={who} onClick={act("assign")} />
        <IconBtn icon={Eye} text="Details & reschedule" who={who} onClick={act("detail")} />
        <IconBtn
          icon={RefreshCw}
          text={row.googleMeetUrl ? "Regenerate Meet link" : "Generate Meet link"}
          who={who}
          disabled={busy}
          spin={busy}
          onClick={act("meet")}
        />
        <IconBtn icon={Mail} text="Resend meeting email" who={who} disabled={busy} onClick={act("resend")} />
        {row.meetingStatus !== "CANCELLED" && (
          <IconBtn icon={Ban} text="Cancel session" who={who} disabled={busy} danger onClick={act("cancel")} />
        )}
      </div>
    </li>
  );
}

/* ---------- Main component ---------- */

export default function SessionMeetingManagement() {
  const [rows, setRows] = useState<MeetingRow[]>([]);
  const [sessionTypes, setSessionTypes] = useState<SessionType[]>([]);
  const [coaches, setCoaches] = useState<Coach[]>([]);
  const [loading, setLoading] = useState(true);

  const [filters, setFilters] = useState<Filters>(NO_FILTERS);
  const [page, setPage] = useState(1);

  const [showCreate, setShowCreate] = useState(false);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({ sessionTypeId: "", name: "", email: "", date: "", time: "10:00" });

  const [detailId, setDetailId] = useState<string | null>(null);
  const [resDate, setResDate] = useState("");
  const [resTime, setResTime] = useState("");
  const [coachId, setCoachId] = useState("");

  const [assign, setAssign] = useState<AssignState | null>(null);
  const [pendingAction, setPendingAction] = useState<PendingAction | null>(null);

  const [busyId, setBusyId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ ok: boolean; text: string } | null>(null);

  const detail = rows.find((r) => r.bookingId === detailId) ?? null;
  const hasOverlay = Boolean(detailId || assign);

  const notify = useCallback((ok: boolean, text: string) => setToast({ ok, text }), []);

  const patch = (p: Partial<Filters>) => {
    setFilters((f) => ({ ...f, ...p }));
    setPage(1);
  };

  const clearFilters = () => {
    setFilters(NO_FILTERS);
    setPage(1);
  };

  const loadMeetings = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/meetings");
      if (!res.ok) throw new Error();
      const data = await res.json();
      setRows(data.meetings ?? []);
      setSessionTypes(data.sessionTypes ?? []);
      setCoaches(data.coaches ?? []);
      setForm((f) => ({ ...f, sessionTypeId: f.sessionTypeId || data.sessionTypes?.[0]?.id || "" }));
    } catch {
      notify(false, "Could not load sessions.");
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadMeetings();
  }, [loadMeetings]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3000);
    return () => clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    if (!copiedId) return;
    const t = setTimeout(() => setCopiedId(null), 1800);
    return () => clearTimeout(t);
  }, [copiedId]);

  useEffect(() => {
    if (!hasOverlay) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setDetailId(null);
      setAssign(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [hasOverlay]);

  const runAction = async (bookingId: string, payload: Record<string, unknown>, success: string) => {
    setBusyId(bookingId);
    try {
      const res = await fetch(`/api/admin/meetings/${bookingId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error();
      await loadMeetings();
      notify(true, success);
    } catch {
      notify(false, "Action failed. Please try again.");
    } finally {
      setBusyId(null);
    }
  };

  const confirm = (row: MeetingRow, payload: Record<string, unknown>, title: string, message: string, okLabel: string) =>
    setPendingAction({ bookingId: row.bookingId, payload, title, message, okLabel });

  const handleCardAction = (row: MeetingRow, kind: CardAction) => {
    const target = `"${row.sessionName}" for ${row.customerName}`;
    switch (kind) {
      case "complete":
        return confirm(
          row,
          { action: "status", meetingStatus: "COMPLETED" },
          "Mark session complete",
          `Mark ${target} as completed?`,
          "Session marked as completed."
        );
      case "cancel":
        return confirm(row, { action: "cancel" }, "Cancel session", `Cancel ${target}?`, "Session cancelled.");
      case "meet": {
        const verb = row.googleMeetUrl ? "Regenerate" : "Generate";
        return confirm(
          row,
          { action: row.googleMeetUrl ? "regenerate" : "generate" },
          `${verb} Meet link`,
          `${verb} the Google Meet link for ${target}?`,
          "Meet link updated."
        );
      }
      case "resend":
        return void runAction(row.bookingId, { action: "resend_email" }, "Email sent.");
      case "assign":
        return setAssign({ row, coachId: "", date: dayKey(row.scheduledDate), time: to24h(row.scheduledTime) });
      case "detail":
        setDetailId(row.bookingId);
        setResDate(dayKey(row.scheduledDate));
        setResTime(to24h(row.scheduledTime));
        return setCoachId(row.coachId ?? "");
      case "copy":
        if (!row.googleMeetUrl) return;
        return void navigator.clipboard
          .writeText(row.googleMeetUrl)
          .then(() => setCopiedId(row.bookingId))
          .catch(() => notify(false, "Could not copy the link."));
    }
  };

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    setCreating(true);
    try {
      const res = await fetch("/api/admin/meetings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionTypeId: form.sessionTypeId,
          guestName: form.name,
          guestEmail: form.email,
          scheduledDate: form.date,
          scheduledTime: to12h(form.time),
        }),
      });
      if (!res.ok) throw new Error();
      setForm((f) => ({ ...f, name: "", email: "", date: "" }));
      setShowCreate(false);
      await loadMeetings();
      notify(true, "Session scheduled.");
    } catch {
      notify(false, "Could not schedule the session.");
    } finally {
      setCreating(false);
    }
  };

  const counts = useMemo<Record<Quick, number>>(
    () => ({
      ALL: rows.length,
      UPCOMING: rows.filter((r) => UPCOMING.includes(r.meetingStatus)).length,
      COMPLETED: rows.filter((r) => r.meetingStatus === "COMPLETED").length,
      CANCELLED: rows.filter((r) => r.meetingStatus === "CANCELLED").length,
    }),
    [rows]
  );

  const filtered = useMemo(() => {
    const q = filters.search.trim().toLowerCase();
    const { quick, status, range, from, to } = filters;
    return rows.filter((r) => {
      if (q && ![r.customerName, r.customerEmail, r.sessionName, r.coachName ?? ""].some((v) => v.toLowerCase().includes(q))) {
        return false;
      }
      const quickOk =
        quick === "ALL" || (quick === "UPCOMING" ? UPCOMING.includes(r.meetingStatus) : r.meetingStatus === quick);
      if (!quickOk || (status !== "ALL" && r.meetingStatus !== status) || !inRange(r.scheduledDate, range)) {
        return false;
      }
      const day = dayKey(r.scheduledDate);
      if (from && to) return day >= from && day <= to;
      if (from) return day === from;
      if (to) return day <= to;
      return true;
    });
  }, [rows, filters]);

  const hasFilters = (Object.keys(NO_FILTERS) as Array<keyof Filters>).some((k) => filters[k] !== NO_FILTERS[k]);
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, totalPages);
  const paged = filtered.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);

  const assignCoach = coaches.find((c) => c.id === assign?.coachId);
  const assignSlots = assign && assignCoach ? freeSlots(assignCoach, assign.date, rows, assign.row.bookingId) : [];

  return (
    <section className={styles.section} aria-labelledby="session-meeting-heading">
      <SkyScene />
      <LakeScene />

      <div className={styles.content}>
        <header className={styles.header}>
          <div className={styles.titleWrap}>
            <span className={styles.headerIcon}>
              <Flower2 size={24} />
            </span>
            <div>
              <h2 id="session-meeting-heading" className={styles.heading}>
                Sessions &amp; Meetings
              </h2>
              <p className={styles.tagline}>Schedule, reschedule and assign coaches to live sessions.</p>
            </div>
          </div>
          <button type="button" className={styles.primaryBtn} onClick={() => setShowCreate((v) => !v)}>
            {showCreate ? <X size={16} /> : <CalendarPlus size={16} />}
            {showCreate ? "Close" : "Schedule session"}
          </button>
        </header>

        <div className={styles.tiles}>
          {TILES.map(({ key, text, Icon }) => (
            <button
              key={key}
              type="button"
              aria-pressed={filters.quick === key}
              onClick={() => patch({ quick: key })}
              className={`${styles.tile} ${filters.quick === key ? styles.tileActive : ""}`}
            >
              <span className={styles.tileIcon}>
                <Icon size={18} />
              </span>
              <strong>{counts[key]}</strong>
              <span>{text}</span>
            </button>
          ))}
        </div>

        {showCreate && (
          <form onSubmit={handleCreate} className={styles.createForm}>
            <select
              value={form.sessionTypeId}
              onChange={(e) => setForm({ ...form, sessionTypeId: e.target.value })}
              className={styles.field}
              aria-label="Session type"
              required
            >
              {sessionTypes.map((st) => (
                <option key={st.id} value={st.id}>
                  {st.name} ({st.durationMinutes} min)
                </option>
              ))}
            </select>
            <input
              type="text"
              placeholder="Customer name"
              aria-label="Customer name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className={styles.field}
              required
            />
            <input
              type="email"
              placeholder="Customer email"
              aria-label="Customer email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className={styles.field}
              required
            />
            <input
              type="date"
              value={form.date}
              onChange={(e) => setForm({ ...form, date: e.target.value })}
              className={styles.field}
              aria-label="Date"
              required
            />
            <input
              type="time"
              value={form.time}
              onChange={(e) => setForm({ ...form, time: e.target.value })}
              className={styles.field}
              aria-label="Time"
              required
            />
            <button type="submit" disabled={creating} className={styles.primaryBtn}>
              {creating ? <Loader2 size={16} className={styles.spin} /> : <Video size={16} />}
              {creating ? "Scheduling..." : "Schedule & generate Meet"}
            </button>
          </form>
        )}

        <div className={styles.filters}>
          <label className={styles.searchWrap}>
            <Search size={16} />
            <input
              type="search"
              placeholder="Search customer, email, session or coach..."
              value={filters.search}
              onChange={(e) => patch({ search: e.target.value })}
              className={styles.searchInput}
            />
          </label>
          <div className={styles.segment} role="group" aria-label="Filter by time range">
            {RANGES.map((r) => (
              <button
                key={r.value}
                type="button"
                aria-pressed={filters.range === r.value}
                onClick={() => patch({ range: r.value })}
                className={`${styles.segBtn} ${filters.range === r.value ? styles.segActive : ""}`}
              >
                {r.label}
              </button>
            ))}
          </div>
          <label className={styles.dateField} title="A single date, or the start of a range">
            <span>From</span>
            <input type="date" value={filters.from} onChange={(e) => patch({ from: e.target.value })} className={styles.field} />
          </label>
          <label className={styles.dateField} title="Optional end of the range">
            <span>To</span>
            <input type="date" value={filters.to} onChange={(e) => patch({ to: e.target.value })} className={styles.field} />
          </label>
          <select
            value={filters.status}
            onChange={(e) => patch({ status: e.target.value })}
            className={`${styles.field} ${styles.statusSelect}`}
            aria-label="Filter by meeting status"
          >
            <option value="ALL">All statuses</option>
            {STATUS_OPTIONS.map((s) => (
              <option key={s} value={s}>
                {label(s)}
              </option>
            ))}
          </select>
          {hasFilters && (
            <button type="button" className={styles.ghostBtn} onClick={clearFilters}>
              <FilterX size={15} /> Clear
            </button>
          )}
        </div>

        {loading ? (
          <ul className={styles.grid} aria-busy="true" aria-label="Loading sessions">
            {[0, 1, 2].map((n) => (
              <li key={n} className={`${styles.card} ${styles.skeletonCard}`}>
                <div className={styles.skeletonLine} />
                <div className={styles.skeletonLine} />
                <div className={styles.skeletonLine} />
              </li>
            ))}
          </ul>
        ) : filtered.length === 0 ? (
          <div className={styles.empty}>
            <Flower2 size={32} className={styles.emptyIcon} />
            <p>No sessions match these filters.</p>
            {hasFilters && (
              <button type="button" className={styles.ghostBtn} onClick={clearFilters}>
                <FilterX size={15} /> Clear filters
              </button>
            )}
          </div>
        ) : (
          <>
            <ul className={styles.grid}>
              {paged.map((row) => (
                <MeetingCard
                  key={row.bookingId}
                  row={row}
                  busy={busyId === row.bookingId}
                  copied={copiedId === row.bookingId}
                  onAction={handleCardAction}
                />
              ))}
            </ul>
            {filtered.length > PAGE_SIZE && (
              <nav className={styles.pager} aria-label="Pagination">
                <span>
                  Showing {(current - 1) * PAGE_SIZE + 1}–{Math.min(current * PAGE_SIZE, filtered.length)} of {filtered.length}
                </span>
                <div className={styles.pagerBtns}>
                  <button
                    type="button"
                    className={styles.ghostBtn}
                    disabled={current <= 1}
                    onClick={() => setPage(current - 1)}
                    aria-label="Previous page"
                  >
                    <ChevronLeft size={16} />
                  </button>
                  <span>
                    {current} / {totalPages}
                  </span>
                  <button
                    type="button"
                    className={styles.ghostBtn}
                    disabled={current >= totalPages}
                    onClick={() => setPage(current + 1)}
                    aria-label="Next page"
                  >
                    <ChevronRight size={16} />
                  </button>
                </div>
              </nav>
            )}
          </>
        )}
      </div>

      {detail && (
        <div className={styles.overlay} onClick={() => setDetailId(null)}>
          <aside
            role="dialog"
            aria-modal="true"
            aria-label="Session details"
            className={styles.drawer}
            onClick={(e) => e.stopPropagation()}
          >
            <div className={styles.drawerHead}>
              <div>
                <h3 className={styles.drawerTitle}>{detail.sessionName}</h3>
                <span className={`${styles.status} ${styles.tone}`} data-status={detail.meetingStatus}>
                  {label(detail.meetingStatus)}
                </span>
              </div>
              <button type="button" onClick={() => setDetailId(null)} className={styles.iconBtn} aria-label="Close details">
                <X size={18} />
              </button>
            </div>

            <dl className={styles.info}>
              <div>
                <dt>Student</dt>
                <dd>
                  {detail.customerName}
                  <span className={styles.subText}>{detail.customerEmail}</span>
                </dd>
              </div>
              <div>
                <dt>Schedule</dt>
                <dd>
                  {toDate(detail.scheduledDate).toLocaleDateString()} · {detail.scheduledTime}
                  <span className={styles.subText}>
                    {detail.timezone} · {detail.durationMinutes} min
                  </span>
                </dd>
              </div>
              <div>
                <dt>Payment</dt>
                <dd>{detail.paymentStatus}</dd>
              </div>
              {detail.googleEventId && (
                <div>
                  <dt>Event ID</dt>
                  <dd className={styles.mono}>{detail.googleEventId}</dd>
                </div>
              )}
            </dl>

            <div className={styles.note}>
              <strong>What will be taught</strong>
              <p>
                {detail.notes ||
                  "Guided 1-on-1 meditation, mindful breathing techniques, and personalized reflection."}
              </p>
            </div>

            <div className={styles.panel}>
              <h4 className={styles.panelTitle}>
                <CalendarClock size={16} /> Reschedule
              </h4>
              {LOCKED.includes(detail.meetingStatus) ? (
                <p className={styles.subText}>{label(detail.meetingStatus)} sessions can no longer be rescheduled.</p>
              ) : (
                <>
                  <div className={styles.twoCol}>
                    <input
                      type="date"
                      value={resDate}
                      onChange={(e) => setResDate(e.target.value)}
                      className={styles.field}
                      aria-label="New date"
                    />
                    <input
                      type="time"
                      value={resTime}
                      onChange={(e) => setResTime(e.target.value)}
                      className={styles.field}
                      aria-label="New time"
                    />
                  </div>
                  <button
                    type="button"
                    className={styles.primaryBtn}
                    disabled={!resDate || !resTime || busyId === detail.bookingId}
                    onClick={() =>
                      runAction(
                        detail.bookingId,
                        { action: "reschedule", scheduledDate: resDate, scheduledTime: to12h(resTime) },
                        "Session rescheduled."
                      )
                    }
                  >
                    <CalendarClock size={16} /> Save new time
                  </button>
                </>
              )}
            </div>

            <div className={styles.panel}>
              <h4 className={styles.panelTitle}>
                <UserRound size={16} /> Assign coach
              </h4>
              <select value={coachId} onChange={(e) => setCoachId(e.target.value)} className={styles.field} aria-label="Coach">
                <option value="">Select a coach...</option>
                {coaches.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} — {coachAvailability(c, detail, rows)}
                  </option>
                ))}
              </select>
              <button
                type="button"
                className={styles.primaryBtn}
                disabled={!coachId || coachId === detail.coachId || busyId === detail.bookingId}
                onClick={() => runAction(detail.bookingId, { action: "assign_coach", coachId }, "Coach assigned.")}
              >
                <Check size={16} /> {detail.coachId ? "Change coach" : "Assign coach"}
              </button>
            </div>
          </aside>
        </div>
      )}

      {assign && (
        <div className={`${styles.overlay} ${styles.overlayCenter}`} onClick={() => setAssign(null)}>
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Assign coach and schedule"
            className={styles.modal}
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className={styles.drawerTitle}>Assign coach &amp; time</h3>
            <p className={styles.subText}>
              {assign.row.sessionName} · {assign.row.customerName}
            </p>

            <select
              value={assign.coachId}
              onChange={(e) => setAssign({ ...assign, coachId: e.target.value })}
              className={styles.field}
              aria-label="Select life coach"
            >
              <option value="">Select a coach...</option>
              {coaches.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>

            {assignCoach && (
              <>
                <label className={styles.labelField}>
                  <span>Select date</span>
                  <input
                    type="date"
                    value={assign.date}
                    onChange={(e) => setAssign({ ...assign, date: e.target.value, time: "" })}
                    className={styles.field}
                  />
                </label>
                <div>
                  <span className={styles.fieldLabel}>Available 1-hour slots</span>
                  {assignSlots.length === 0 ? (
                    <p className={styles.subText}>No free slots on this date.</p>
                  ) : (
                    <div className={styles.slots}>
                      {assignSlots.map((slot) => (
                        <button
                          key={slot}
                          type="button"
                          aria-pressed={assign.time === slot}
                          onClick={() => setAssign({ ...assign, time: slot })}
                          className={`${styles.slot} ${assign.time === slot ? styles.slotActive : ""}`}
                        >
                          {to12h(slot)}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </>
            )}

            <div className={styles.modalActions}>
              <button type="button" className={styles.ghostBtn} onClick={() => setAssign(null)}>
                Cancel
              </button>
              <button
                type="button"
                className={styles.primaryBtn}
                disabled={!assign.coachId || Boolean(busyId)}
                onClick={async () => {
                  const { row, coachId: id, date, time } = assign;
                  setAssign(null);
                  await runAction(
                    row.bookingId,
                    { action: "assign_coach", coachId: id, scheduledDate: date, scheduledTime: time ? to12h(time) : "" },
                    "Coach assigned & schedule updated."
                  );
                }}
              >
                Assign coach
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div role="status" className={`${styles.toast} ${toast.ok ? styles.toastOk : styles.toastErr}`}>
          {toast.ok ? <Check size={16} /> : <TriangleAlert size={16} />}
          {toast.text}
        </div>
      )}

      <ConfirmModal
        open={Boolean(pendingAction)}
        title={pendingAction?.title || "Confirm action"}
        message={pendingAction?.message || "Are you sure you want to proceed?"}
        loading={Boolean(busyId)}
        onConfirm={async () => {
          if (!pendingAction) return;
          const act = pendingAction;
          setPendingAction(null);
          await runAction(act.bookingId, act.payload, act.okLabel);
        }}
        onCancel={() => setPendingAction(null)}
      />
    </section>
  );
}