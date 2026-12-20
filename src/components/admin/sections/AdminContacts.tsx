"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowUpDown,
  Archive,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  Eye,
  Flower2,
  Inbox,
  Mail,
  MailOpen,
  MessageCircle,
  MessagesSquare,
  Phone,
  Reply,
  Search,
  User,
  X,
  type LucideIcon,
} from "lucide-react";
import DataTable from "@/components/common/DataTable";
import styles from "./AdminContacts.module.css";

export interface AdminContactRow {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  status: string;
  createdAt: string;
}

interface ContactView extends AdminContactRow {
  phone: string;
  body: string;
}

type SortKey = "default" | "oldest" | "name";

const FILTERS: { value: string; label: string; Icon: LucideIcon; tone: string }[] = [
  { value: "ALL", label: "All Inquiries", Icon: MessagesSquare, tone: styles.toneAll },
  { value: "NEW", label: "New", Icon: Inbox, tone: styles.toneNew },
  { value: "READ", label: "Read", Icon: MailOpen, tone: styles.toneRead },
  { value: "REPLIED", label: "Replied", Icon: Reply, tone: styles.toneReplied },
  { value: "ARCHIVED", label: "Archived", Icon: Archive, tone: styles.toneArchived },
];

const CONTACT_STATUSES = FILTERS.slice(1).map((f) => f.value);
const STATUS_TONE: Record<string, string> = Object.fromEntries(FILTERS.map((f) => [f.value, f.tone]));

const PHONE_RE = /^Phone:\s*(.+)$/m;
const getPhone = (message: string) => message.match(PHONE_RE)?.[1].trim() ?? "";
const getBody = (message: string) => message.replace(PHONE_RE, "").trim();
const digitsOf = (phone: string) => phone.replace(/\D/g, "");
const initials = (name: string) =>
  name.split(" ").filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase()).join("") || "?";

const RAY_ANGLES = Array.from({ length: 12 }, (_, i) => i * 30);
const PETAL_ANGLES = [-55, -28, 0, 28, 55];
const PETAL_PATH = "M0 0 C-12 -16 -12 -40 0 -56 C12 -40 12 -16 0 0Z";

function Butterfly({ x, y, delay }: { x: number; y: number; delay: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <g className={`${styles.flutter} ${delay}`}>
        <g className={styles.flap}>
          <ellipse cx="-6" cy="0" rx="6" ry="9" className={styles.wing} />
          <ellipse cx="6" cy="0" rx="6" ry="9" className={styles.wingAlt} />
        </g>
      </g>
    </g>
  );
}

function SkyScene() {
  return (
    <svg className={styles.fill} viewBox="0 0 1200 320" preserveAspectRatio="xMidYMin slice" focusable="false">
      <g transform="translate(1000 110)">
        <g className={styles.rays}>
          {RAY_ANGLES.map((angle) => (
            <line key={angle} x1="0" y1="-64" x2="0" y2="-88" transform={`rotate(${angle})`} className={styles.ray} />
          ))}
        </g>
        <circle r="68" className={styles.sunGlow} />
        <circle r="44" className={styles.sun} />
      </g>

      <g transform="translate(160 140)">
        <circle r="92" className={styles.ringOuter} />
        <circle r="64" className={styles.ringInner} />
        <circle r="5" className={styles.ringDot} />
      </g>

      <g className={styles.cloudSlow}>
        <ellipse cx="520" cy="80" rx="70" ry="20" className={styles.cloud} />
        <ellipse cx="568" cy="68" rx="46" ry="20" className={styles.cloud} />
        <ellipse cx="478" cy="88" rx="40" ry="14" className={styles.cloudShade} />
      </g>
      <g className={styles.cloudFast}>
        <ellipse cx="780" cy="170" rx="58" ry="17" className={styles.cloud} />
        <ellipse cx="816" cy="158" rx="36" ry="17" className={styles.cloud} />
      </g>

      <Butterfly x={340} y={190} delay={styles.delay0} />
      <Butterfly x={700} y={60} delay={styles.delay1} />
      <Butterfly x={880} y={220} delay={styles.delay2} />
    </svg>
  );
}

function GroundScene() {
  return (
    <>
      <svg className={styles.fill} viewBox="0 0 1200 200" preserveAspectRatio="none" focusable="false">
        <path className={styles.hillBack} d="M0 96 C200 36 380 46 560 96 C740 146 900 46 1060 66 C1130 76 1170 66 1200 56 V200 H0Z" />
        <path className={styles.hillFront} d="M0 146 C160 112 340 120 520 148 C700 176 880 112 1060 132 C1130 140 1170 134 1200 128 V200 H0Z" />
        <path className={styles.water} d="M0 178 C220 168 420 190 620 178 C820 166 1000 188 1200 176 V200 H0Z" />
        <path className={styles.wave} d="M0 186 C150 180 300 192 450 186 S750 180 900 186 S1100 190 1200 184" />
      </svg>

      <svg className={styles.fill} viewBox="0 0 1200 220" preserveAspectRatio="xMidYMax meet" focusable="false">
        <g transform="translate(110 0)">
          <rect x="-6" y="118" width="12" height="82" rx="4" className={styles.trunk} />
          <g className={styles.sway}>
            <circle cx="0" cy="98" r="40" className={styles.canopyDark} />
            <circle cx="-22" cy="120" r="28" className={styles.canopyLight} />
            <circle cx="24" cy="120" r="26" className={styles.canopyLight} />
          </g>
        </g>
        <g transform="translate(1090 20)">
          <rect x="-5" y="108" width="10" height="72" rx="4" className={styles.trunk} />
          <g className={styles.swayReverse}>
            <circle cx="0" cy="90" r="34" className={styles.canopyLight} />
            <circle cx="-18" cy="110" r="24" className={styles.canopyDark} />
          </g>
        </g>

        <g transform="translate(900 210)">
          <ellipse cx="0" cy="0" rx="34" ry="11" className={styles.rock} />
          <ellipse cx="0" cy="-14" rx="24" ry="9" className={styles.rockDark} />
          <ellipse cx="0" cy="-26" rx="14" ry="7" className={styles.rock} />
        </g>
        <ellipse cx="330" cy="208" rx="28" ry="10" className={styles.rock} />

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
      </svg>
    </>
  );
}

export default function AdminContacts({
  contacts,
  onUpdateStatus,
}: {
  contacts: AdminContactRow[];
  onUpdateStatus: (contactId: string, status: string) => void;
}) {
  const [view, setView] = useState<{ ids: string[]; index: number } | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [sort, setSort] = useState<SortKey>("default");
  const [copied, setCopied] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);

  const rows = useMemo<ContactView[]>(
    () => contacts.map((c) => ({ ...c, phone: getPhone(c.message), body: getBody(c.message) })),
    [contacts]
  );

  const counts = useMemo(() => {
    const result: Record<string, number> = { ALL: rows.length };
    for (const row of rows) result[row.status] = (result[row.status] ?? 0) + 1;
    return result;
  }, [rows]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = rows.filter((c) => {
      if (statusFilter !== "ALL" && c.status !== statusFilter) return false;
      return !q || [c.name, c.email, c.subject, c.message].some((v) => v.toLowerCase().includes(q));
    });
    if (sort === "oldest") return [...list].reverse();
    if (sort === "name") return [...list].sort((a, b) => a.name.localeCompare(b.name));
    return list;
  }, [rows, search, statusFilter, sort]);

  const selected = view ? rows.find((r) => r.id === view.ids[view.index]) ?? null : null;

  const openAt = useCallback(
    (ids: string[], index: number) => {
      setView({ ids, index });
      setCopied(false);
      const row = rows.find((r) => r.id === ids[index]);
      if (row?.status === "NEW") onUpdateStatus(row.id, "READ");
    },
    [rows, onUpdateStatus]
  );

  const close = useCallback(() => setView(null), []);

  const move = useCallback(
    (delta: number) => {
      if (!view) return;
      const next = view.index + delta;
      if (next >= 0 && next < view.ids.length) openAt(view.ids, next);
    },
    [view, openAt]
  );

  const copyEmail = async (email: string) => {
    try {
      await navigator.clipboard.writeText(email);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const isOpen = view !== null;

  useEffect(() => {
    if (!isOpen) return;
    closeRef.current?.focus();
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      if (e.key === "ArrowLeft") move(-1);
      if (e.key === "ArrowRight") move(1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, close, move]);

  return (
    <section className={styles.panel}>
      <div className={styles.sky} aria-hidden="true">
        <SkyScene />
      </div>

      <div className={styles.content}>
        <header className={styles.header}>
          <span className={styles.eyebrow}>
            <Flower2 size={16} aria-hidden="true" />
            Voices of Our Community
          </span>
          <p className={styles.subtitle}>
            Every message is an open door. Read, reply and keep the conversation flowing.
          </p>
        </header>

        <div className={styles.filters} role="group" aria-label="Filter inquiries by status">
          {FILTERS.map(({ value, label, Icon, tone }) => (
            <button
              key={value}
              type="button"
              aria-pressed={statusFilter === value}
              onClick={() => setStatusFilter(value)}
              className={`${styles.filter} ${tone} ${statusFilter === value ? styles.filterActive : ""}`}
            >
              <span className={styles.filterIcon}>
                <Icon size={20} aria-hidden="true" />
              </span>
              <span className={styles.filterBody}>
                <strong className={styles.filterCount}>{counts[value] ?? 0}</strong>
                <span className={styles.filterLabel}>{label}</span>
              </span>
            </button>
          ))}
        </div>

        <div className={styles.tableCard}>
          <div className={styles.toolbar}>
            <div className={styles.searchWrap}>
              <Search size={18} className={styles.searchIcon} aria-hidden="true" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search name, email, service, message..."
                aria-label="Search contacts"
                className={styles.search}
              />
              {search && (
                <button type="button" onClick={() => setSearch("")} aria-label="Clear search" className={styles.clear}>
                  <X size={16} aria-hidden="true" />
                </button>
              )}
            </div>

            <label className={styles.sortWrap}>
              <ArrowUpDown size={16} aria-hidden="true" />
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value as SortKey)}
                aria-label="Sort inquiries"
                className={styles.sort}
              >
                <option value="default">Default order</option>
                <option value="oldest">Oldest first</option>
                <option value="name">Name A–Z</option>
              </select>
            </label>

            <span className={styles.resultCount} aria-live="polite">
              Showing {filtered.length} of {rows.length}
            </span>
          </div>

          <DataTable
            title="Contact Inquiries"
            filename="serena-contacts"
            data={filtered}
            columns={[
              {
                key: "name",
                header: "Name",
                exportValue: (c) => c.name,
                render: (c) => (
                  <span className={styles.person}>
                    <span className={styles.avatar}>{initials(c.name)}</span>
                    <span className={styles.name}>{c.name}</span>
                  </span>
                ),
              },
              {
                key: "email",
                header: "Email",
                exportValue: (c) => c.email,
                render: (c) => c.email,
              },
              {
                key: "subject",
                header: "Service / Subject",
                exportValue: (c) => c.subject,
                render: (c) => c.subject,
              },
              {
                key: "message",
                header: "Message",
                exportValue: (c) => c.body,
                render: (c) => <span className={styles.preview}>{c.body || "—"}</span>,
              },
              {
                key: "phone",
                header: "Number",
                exportValue: (c) => c.phone,
                render: (c) => c.phone || "—",
              },
              {
                key: "date",
                header: "Date & Time (IST)",
                exportValue: (c) => c.createdAt,
                render: (c) => c.createdAt,
              },
              {
                key: "status",
                header: "Status",
                exportValue: (c) => c.status,
                render: (c) => (
                  <select
                    aria-label={`Status for ${c.email}`}
                    value={c.status}
                    onChange={(e) => onUpdateStatus(c.id, e.target.value)}
                    className={`${styles.statusSelect} ${STATUS_TONE[c.status] ?? ""}`}
                  >
                    {CONTACT_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                ),
              },
              {
                key: "actions",
                header: "Actions",
                render: (c) => {
                  const digits = digitsOf(c.phone);
                  return (
                    <div className={styles.actions}>
                      <button
                        type="button"
                        onClick={() =>
                          openAt(
                            filtered.map((f) => f.id),
                            filtered.findIndex((f) => f.id === c.id)
                          )
                        }
                        className={styles.action}
                        title="View Message"
                        aria-label={`View message from ${c.name}`}
                      >
                        <Eye size={16} />
                      </button>
                      {digits && (
                        <a
                          href={`https://wa.me/${digits}`}
                          target="_blank"
                          rel="noreferrer"
                          className={styles.action}
                          title="WhatsApp"
                          aria-label={`WhatsApp ${c.name}`}
                        >
                          <MessageCircle size={16} />
                        </a>
                      )}
                      <a href={`mailto:${c.email}`} className={styles.action} title="Email" aria-label={`Email ${c.email}`}>
                        <Mail size={16} />
                      </a>
                      {digits && (
                        <a href={`tel:${c.phone}`} className={styles.action} title="Call" aria-label={`Call ${c.name}`}>
                          <Phone size={16} />
                        </a>
                      )}
                    </div>
                  );
                },
              },
            ]}
          />
        </div>
      </div>

      <div className={styles.ground} aria-hidden="true">
        <GroundScene />
      </div>

      {selected && view && (
        <div className={styles.overlay} onClick={close} role="presentation">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="contact-msg-title"
            className={styles.modal}
            onClick={(e) => e.stopPropagation()}
          >
            <header className={styles.modalHead}>
              <span className={styles.modalAvatar}>{initials(selected.name)}</span>
              <div className={styles.modalTitleWrap}>
                <h3 id="contact-msg-title" className={styles.modalTitle}>
                  {selected.subject}
                </h3>
                <span className={styles.modalCounter}>
                  Inquiry {view.index + 1} of {view.ids.length}
                </span>
              </div>
              <button ref={closeRef} type="button" onClick={close} aria-label="Close message popup" className={styles.closeBtn}>
                <X size={20} />
              </button>
            </header>

            <ul className={styles.metaList}>
              <li className={styles.meta}>
                <User size={14} aria-hidden="true" />
                {selected.name}
              </li>
              <li className={styles.meta}>
                <Mail size={14} aria-hidden="true" />
                <span className={styles.metaText}>{selected.email}</span>
                <button
                  type="button"
                  onClick={() => copyEmail(selected.email)}
                  className={styles.copyBtn}
                  aria-label="Copy email address"
                >
                  {copied ? <Check size={14} /> : <Copy size={14} />}
                </button>
              </li>
              {selected.phone && (
                <li className={styles.meta}>
                  <Phone size={14} aria-hidden="true" />
                  {selected.phone}
                </li>
              )}
              <li className={styles.meta}>
                <Clock size={14} aria-hidden="true" />
                {selected.createdAt}
              </li>
            </ul>

            <p className={styles.messageBody}>{selected.body || "No message provided."}</p>

            <footer className={styles.modalFoot}>
              <select
                aria-label={`Status for ${selected.email}`}
                value={selected.status}
                onChange={(e) => onUpdateStatus(selected.id, e.target.value)}
                className={`${styles.statusSelect} ${STATUS_TONE[selected.status] ?? ""}`}
              >
                {CONTACT_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>

              <div className={styles.modalActions}>
                <a
                  href={`mailto:${selected.email}?subject=${encodeURIComponent(`Re: ${selected.subject}`)}`}
                  className={styles.primaryBtn}
                >
                  <Reply size={16} aria-hidden="true" />
                  Reply
                </a>
                {digitsOf(selected.phone) && (
                  <>
                    <a
                      href={`https://wa.me/${digitsOf(selected.phone)}`}
                      target="_blank"
                      rel="noreferrer"
                      className={styles.action}
                      title="WhatsApp"
                      aria-label={`WhatsApp ${selected.name}`}
                    >
                      <MessageCircle size={16} />
                    </a>
                    <a href={`tel:${selected.phone}`} className={styles.action} title="Call" aria-label={`Call ${selected.name}`}>
                      <Phone size={16} />
                    </a>
                  </>
                )}
              </div>

              <div className={styles.pager}>
                <button
                  type="button"
                  onClick={() => move(-1)}
                  disabled={view.index === 0}
                  className={styles.action}
                  aria-label="Previous inquiry"
                >
                  <ChevronLeft size={16} />
                </button>
                <button
                  type="button"
                  onClick={() => move(1)}
                  disabled={view.index === view.ids.length - 1}
                  className={styles.action}
                  aria-label="Next inquiry"
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            </footer>
          </div>
        </div>
      )}
    </section>
  );
}