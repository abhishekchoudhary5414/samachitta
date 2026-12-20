"use client";

import { useMemo, useState } from "react";
import {
  Archive,
  BadgeCheck,
  Inbox,
  Mail,
  MessageCircle,
  Phone,
  PhoneCall,
  Search,
  Sprout,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";
import DataTable from "@/components/common/DataTable";
import styles from "./AdminLeads.module.css";

export interface AdminLeadRow {
  id: string;
  name: string;
  email: string;
  phone: string;
  service: string;
  status: string;
  createdAt: string;
}

const LEAD_STATUSES = ["NEW", "CONTACTED", "CONVERTED", "ARCHIVED"] as const;

const FILTERS: { value: string; label: string; Icon: LucideIcon; tone: string }[] = [
  { value: "ALL", label: "All Leads", Icon: Users, tone: styles.toneAll },
  { value: "NEW", label: "New", Icon: Inbox, tone: styles.toneNew },
  { value: "CONTACTED", label: "Contacted", Icon: PhoneCall, tone: styles.toneContacted },
  { value: "CONVERTED", label: "Converted", Icon: BadgeCheck, tone: styles.toneConverted },
  { value: "ARCHIVED", label: "Archived", Icon: Archive, tone: styles.toneArchived },
];

const STATUS_TONE: Record<string, string> = Object.fromEntries(
  FILTERS.map((f) => [f.value, f.tone])
);

const BIRDS = [0, 1, 2];
const LEAVES = [0, 1, 2, 3];
const REEDS = [60, 90, 1110, 1140];
const MOUNTAIN_FAR = "M0 210 L160 110 L260 170 L420 70 L560 180 L700 100 L860 190 L1000 90 L1200 200 V320 H0Z";
const MOUNTAIN_NEAR = "M0 250 L200 160 L340 220 L520 140 L700 230 L900 150 L1060 220 L1200 170 V320 H0Z";
const LEAF_PATH = "M0 0 C8 -10 20 -10 28 0 C20 10 8 10 0 0Z";
const BIRD_PATH = "M0 0 Q8 -9 16 0 Q24 -9 32 0";
const PETAL_PATH = "M0 0 C-12 -16 -12 -40 0 -56 C12 -40 12 -16 0 0Z";
const PETAL_ANGLES = [-55, -28, 0, 28, 55];

function SkyScene() {
  return (
    <svg className={styles.fill} viewBox="0 0 1200 320" preserveAspectRatio="xMidYMin slice" focusable="false">
      <g transform="translate(220 140)">
        <circle r="92" className={styles.sunGlow} />
        <circle r="48" className={styles.sun} />
      </g>

      <path d={MOUNTAIN_FAR} className={styles.mountainFar} />
      <path d={MOUNTAIN_NEAR} className={styles.mountainNear} />

      <g className={styles.cloudSlow}>
        <ellipse cx="620" cy="70" rx="72" ry="20" className={styles.cloud} />
        <ellipse cx="670" cy="58" rx="46" ry="20" className={styles.cloud} />
        <ellipse cx="580" cy="78" rx="40" ry="14" className={styles.cloudShade} />
      </g>
      <g className={styles.cloudFast}>
        <ellipse cx="980" cy="120" rx="60" ry="17" className={styles.cloud} />
        <ellipse cx="1016" cy="108" rx="36" ry="17" className={styles.cloud} />
      </g>

      {BIRDS.map((i) => (
        <path
          key={i}
          d={BIRD_PATH}
          transform={`translate(${380 + i * 54} ${60 + (i % 2) * 26})`}
          className={`${styles.bird} ${styles[`birdDelay${i}`]}`}
        />
      ))}

      {LEAVES.map((i) => (
        <g key={i} transform={`translate(${760 + i * 100} ${30 + i * 18})`}>
          <path d={LEAF_PATH} className={`${styles.leaf} ${styles[`leafDelay${i}`]}`} />
        </g>
      ))}
    </svg>
  );
}

function GroundScene() {
  return (
    <>
      <svg className={styles.fill} viewBox="0 0 1200 200" preserveAspectRatio="none" focusable="false">
        <path
          className={styles.hillBack}
          d="M0 100 C200 40 380 50 560 100 C740 150 900 50 1060 70 C1130 80 1170 70 1200 60 V200 H0Z"
        />
        <path
          className={styles.hillFront}
          d="M0 146 C160 112 340 120 520 148 C700 176 880 112 1060 132 C1130 140 1170 134 1200 128 V200 H0Z"
        />
        <path
          className={styles.water}
          d="M0 178 C220 168 420 190 620 178 C820 166 1000 188 1200 176 V200 H0Z"
        />
        <path
          className={styles.wave}
          d="M0 186 C150 180 300 192 450 186 S750 180 900 186 S1100 190 1200 184"
        />
      </svg>

      <svg className={styles.fill} viewBox="0 0 1200 220" preserveAspectRatio="xMidYMax meet" focusable="false">
        {REEDS.map((x, i) => (
          <g key={x} transform={`translate(${x} 200)`} className={i % 2 ? styles.swayReverse : styles.sway}>
            <rect x="-2" y="-70" width="4" height="70" rx="2" className={styles.reed} />
            <ellipse cx="0" cy="-78" rx="6" ry="14" className={styles.reedHead} />
          </g>
        ))}

        <ellipse cx="320" cy="206" rx="32" ry="11" className={styles.rock} />
        <ellipse cx="342" cy="211" rx="18" ry="7" className={styles.rockDark} />
        <ellipse cx="880" cy="208" rx="26" ry="9" className={styles.rock} />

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

        <circle cx="440" cy="150" r="3" className={styles.firefly} />
        <circle cx="760" cy="130" r="3" className={styles.fireflyLate} />
        <circle cx="540" cy="110" r="2.5" className={styles.fireflyLate} />
      </svg>
    </>
  );
}

export default function AdminLeads({
  leads,
  onUpdateStatus,
}: {
  leads: AdminLeadRow[];
  onUpdateStatus: (leadId: string, status: string) => void;
}) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const counts = useMemo(() => {
    const result: Record<string, number> = { ALL: leads.length };
    for (const lead of leads) result[lead.status] = (result[lead.status] ?? 0) + 1;
    return result;
  }, [leads]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return leads.filter((l) => {
      if (statusFilter !== "ALL" && l.status !== statusFilter) return false;
      return (
        !q ||
        [l.name, l.email, l.phone, l.service].some((value) => value.toLowerCase().includes(q))
      );
    });
  }, [leads, search, statusFilter]);

  return (
    <section className={styles.panel}>
      <div className={styles.sky} aria-hidden="true">
        <SkyScene />
      </div>

      <div className={styles.content}>
        <header className={styles.header}>
          <span className={styles.eyebrow}>
            <Sprout size={16} aria-hidden="true" />
            Seeds of Curiosity
          </span>
          <p className={styles.subtitle}>
            Every lead is someone beginning their journey. Nurture them from first hello to enrollment.
          </p>
        </header>

        <div className={styles.filters} role="group" aria-label="Filter leads by status">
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
          <div className={styles.searchWrap}>
            <Search size={18} className={styles.searchIcon} aria-hidden="true" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, email, number, service..."
              aria-label="Search leads"
              className={styles.search}
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                aria-label="Clear search"
                className={styles.clear}
              >
                <X size={16} aria-hidden="true" />
              </button>
            )}
          </div>

          <DataTable
            title="Lead Magnet Submissions"
            filename="serena-leads"
            data={filtered}
            columns={[
              {
                key: "name",
                header: "Name",
                exportValue: (l) => l.name,
                render: (l) => <span className={styles.name}>{l.name || "—"}</span>,
              },
              {
                key: "email",
                header: "Email",
                exportValue: (l) => l.email,
                render: (l) => l.email,
              },
              {
                key: "phone",
                header: "Number",
                exportValue: (l) => l.phone,
                render: (l) => l.phone || "—",
              },
              {
                key: "service",
                header: "Service",
                exportValue: (l) => l.service,
                render: (l) => l.service || "—",
              },
              {
                key: "date",
                header: "Date & Time",
                exportValue: (l) => l.createdAt,
                render: (l) => l.createdAt,
              },
              {
                key: "status",
                header: "Status",
                exportValue: (l) => l.status,
                render: (l) => (
                  <select
                    aria-label={`Status for ${l.email}`}
                    value={l.status}
                    onChange={(e) => onUpdateStatus(l.id, e.target.value)}
                    className={`${styles.statusSelect} ${STATUS_TONE[l.status] ?? ""}`}
                  >
                    {LEAD_STATUSES.map((s) => (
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
                render: (l) => {
                  const digits = l.phone.replace(/\D/g, "");
                  return (
                    <div className={styles.actions}>
                      {digits && (
                        <a
                          href={`https://wa.me/${digits}`}
                          target="_blank"
                          rel="noreferrer"
                          className={styles.action}
                          title="WhatsApp"
                          aria-label={`WhatsApp ${l.email}`}
                        >
                          <MessageCircle size={16} />
                        </a>
                      )}
                      <a
                        href={`mailto:${l.email}`}
                        className={styles.action}
                        title="Email"
                        aria-label={`Email ${l.email}`}
                      >
                        <Mail size={16} />
                      </a>
                      {digits && (
                        <a
                          href={`tel:${l.phone}`}
                          className={styles.action}
                          title="Call"
                          aria-label={`Call ${l.email}`}
                        >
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
    </section>
  );
}