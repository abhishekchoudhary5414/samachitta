"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  CalendarDays,
  Check,
  Eye,
  Clock,
  GraduationCap,
  Leaf,
  Loader2,
  Mail,
  Pencil,
  Search,
  UserRound,
  X,
} from "lucide-react";
import styles from "./AdminEnrollments.module.css";

interface CoachOption { id: string; name: string }

interface AdminEnrollmentRow {
  id: string;
  userId: string;
  courseId: string;
  coachId: string | null;
  studentName: string;
  studentEmail: string;
  studentPhone: string | null;
  studentDob: string | null;
  studentGender: string | null;
  courseTitle: string;
  courseSlug: string;
  durationLabel: string;
  priceUsd: number;
  discountPriceUsd?: number | null;
  purchasedPriceUsd?: number | null;
  purchasedCurrency?: string;
  enrolledAt: string;
  coachName: string;
  bookingId: string | null;
  scheduledDate: string | null;
  scheduledTime: string | null;
}

const DEFAULT_TIME = "10:00 AM";

const formatDate = (value: string) => new Date(value).toLocaleDateString();

const formatMoney = (cents: number, currency = "USD") =>
  new Intl.NumberFormat("en-US", { style: "currency", currency }).format(
    cents / 100
  );

/* Seamless wave: period 400, animated by translating exactly one period. */
const wavePath = (y: number, amp: number) => {
  const segments = "t200 0 ".repeat(15);
  return `M-400 ${y} q100 ${-amp} 200 0 ${segments}V240 H-400 Z`;
};

const WAVES = [
  { d: wavePath(70, 22), className: styles.waveDeep },
  { d: wavePath(92, 18), className: styles.waveMid },
  { d: wavePath(114, 14), className: styles.waveLight },
];

const LEAVES = [0, 1, 2, 3, 4];

/* ---------- Decorative scenery (aria-hidden, no pointer events) ---------- */

function SkyScene() {
  return (
    <svg
      className={styles.sky}
      viewBox="0 0 1200 300"
      preserveAspectRatio="xMidYMin slice"
      aria-hidden="true"
      focusable="false"
    >
      <g className={styles.sun}>
        <circle className={styles.sunGlow} cx="1010" cy="95" r="95" />
        <g className={styles.sunRays}>
          {Array.from({ length: 12 }, (_, i) => (
            <line
              key={i}
              className={styles.sunRay}
              x1="1010"
              y1="95"
              x2="1010"
              y2="20"
              transform={`rotate(${i * 30} 1010 95)`}
            />
          ))}
        </g>
        <circle className={styles.sunCore} cx="1010" cy="95" r="34" />
      </g>

      <g className={styles.cloudA}>
        <ellipse className={styles.cloudShade} cx="220" cy="92" rx="86" ry="22" />
        <ellipse className={styles.cloud} cx="200" cy="80" rx="62" ry="26" />
        <ellipse className={styles.cloud} cx="256" cy="86" rx="48" ry="20" />
        <ellipse className={styles.cloud} cx="160" cy="90" rx="40" ry="16" />
      </g>

      <g className={styles.cloudB}>
        <ellipse className={styles.cloudShade} cx="640" cy="60" rx="64" ry="16" />
        <ellipse className={styles.cloud} cx="625" cy="52" rx="46" ry="19" />
        <ellipse className={styles.cloud} cx="668" cy="58" rx="36" ry="15" />
      </g>

      {LEAVES.map((i) => (
        <path
          key={i}
          className={`${styles.leaf} ${styles[`leaf${i}`]}`}
          d="M0 0 C8 -10 20 -8 24 0 C16 10 6 10 0 0 Z"
        />
      ))}
    </svg>
  );
}

function GroundScene() {
  return (
    <svg
      className={styles.ground}
      viewBox="0 0 1200 240"
      preserveAspectRatio="xMidYMax slice"
      aria-hidden="true"
      focusable="false"
    >
      {/* Hills */}
      <path
        className={styles.hillFar}
        d="M0 150 C150 80 300 90 450 135 C600 175 750 70 900 100 C1020 125 1110 95 1200 120 V240 H0 Z"
      />
      <path
        className={styles.hillNear}
        d="M0 175 C180 120 340 150 520 165 C700 180 860 120 1040 150 C1120 164 1170 158 1200 150 V240 H0 Z"
      />

      {/* Tree */}
      <g className={styles.tree}>
        <rect className={styles.trunk} x="118" y="118" width="14" height="70" rx="5" />
        <g className={styles.canopy}>
          <circle className={styles.foliageDark} cx="125" cy="98" r="38" />
          <circle className={styles.foliage} cx="100" cy="112" r="26" />
          <circle className={styles.foliage} cx="152" cy="110" r="28" />
        </g>
      </g>

      {/* Meditating figure on a rock */}
      <g transform="translate(600 0)">
        <ellipse className={styles.rockDark} cx="0" cy="190" rx="74" ry="20" />
        <ellipse className={styles.rock} cx="0" cy="182" rx="66" ry="17" />
        <g className={styles.figure}>
          <path
            className={styles.robe}
            d="M-44 176 C-30 156 30 156 44 176 C20 186 -20 186 -44 176 Z"
          />
          <path
            className={styles.robe}
            d="M-20 160 C-22 130 -14 112 0 112 C14 112 22 130 20 160 Z"
          />
          <circle className={styles.skin} cx="0" cy="98" r="13" />
          <path
            className={styles.hair}
            d="M-13 96 C-13 82 13 82 13 96 C8 90 -8 90 -13 96 Z"
          />
          <circle className={styles.aura} cx="0" cy="128" r="58" />
        </g>
      </g>

      {/* Lotus */}
      <g className={styles.lotus} transform="translate(930 168)">
        <path className={styles.petalBack} d="M0 0 C-22 -10 -26 -36 0 -50 C26 -36 22 -10 0 0 Z" />
        <path className={styles.petal} d="M0 0 C-34 2 -48 -18 -42 -34 C-18 -28 -4 -16 0 0 Z" />
        <path className={styles.petal} d="M0 0 C34 2 48 -18 42 -34 C18 -28 4 -16 0 0 Z" />
        <path className={styles.petalFront} d="M0 0 C-12 -6 -14 -26 0 -38 C14 -26 12 -6 0 0 Z" />
      </g>

      {/* Water */}
      {WAVES.map((wave, i) => (
        <path key={i} className={wave.className} d={wave.d} />
      ))}
      <ellipse className={styles.foam} cx="260" cy="118" rx="60" ry="4" />
      <ellipse className={styles.foam} cx="860" cy="126" rx="80" ry="4" />
    </svg>
  );
}

/* ------------------------------ Component ------------------------------ */

export default function AdminEnrollments() {
  const [rows, setRows] = useState<AdminEnrollmentRow[]>([]);
  const [coaches, setCoaches] = useState<CoachOption[]>([]);
  const [assigningId, setAssigningId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [detailRow, setDetailRow] = useState<AdminEnrollmentRow | null>(null);
  const [error, setError] = useState(false);
  const [search, setSearch] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDate, setEditDate] = useState("");
  const [editTime, setEditTime] = useState(DEFAULT_TIME);
  const [saving, setSaving] = useState(false);

  const loadEnrollments = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      const res = await fetch("/api/admin/enrollments");
      if (!res.ok) throw new Error("Request failed");
      const data = await res.json();
      setRows(data.enrollments || []);
      setCoaches(data.coaches || []);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadEnrollments();
  }, [loadEnrollments]);

  const startEditing = (row: AdminEnrollmentRow) => {
    setEditingId(row.id);
    setEditDate(
      row.scheduledDate
        ? row.scheduledDate.slice(0, 10)
        : new Date().toISOString().slice(0, 10)
    );
    setEditTime(row.scheduledTime || DEFAULT_TIME);
  };

  const handleSaveTime = async (row: AdminEnrollmentRow) => {
    setSaving(true);
    try {
      const res = await fetch("/api/admin/enrollments", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: row.userId,
          courseSlug: row.courseSlug,
          bookingId: row.bookingId,
          date: editDate,
          time: editTime,
        }),
      });
      if (res.ok) {
        setEditingId(null);
        await loadEnrollments();
      }
    } finally {
      setSaving(false);
    }
  };

  const handleCoachAssign = async (row: AdminEnrollmentRow, coachId: string | null) => {
    if (!coachId || coachId === row.coachId) return;
    setAssigningId(row.id);
    setError(false);
    try {
      const res = await fetch("/api/admin/enrollments", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "assign_coach",
          userId: row.userId,
          courseId: row.courseId,
          coachId,
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(data?.error || "Could not assign coach.");
      await loadEnrollments();
    } catch (assignError) {
      setError(true);
      window.alert(assignError instanceof Error ? assignError.message : "Could not assign coach.");
    } finally {
      setAssigningId(null);
    }
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((r) =>
      [r.studentName, r.studentEmail, r.courseTitle, r.coachName].some((v) =>
        v.toLowerCase().includes(q)
      )
    );
  }, [rows, search]);

  const scheduledCount = useMemo(
    () => rows.filter((r) => r.scheduledDate).length,
    [rows]
  );

  const renderPrice = (row: AdminEnrollmentRow) => {
    if (row.priceUsd <= 0) return <span className={styles.badge}>Free</span>;
    const discounted =
      row.discountPriceUsd && row.discountPriceUsd < row.priceUsd
        ? row.discountPriceUsd
        : null;
    return (
      <>
        <span className={styles.badge}>
          {formatMoney(discounted ?? row.priceUsd)}
        </span>
        {discounted && (
          <span className={styles.strike}>{formatMoney(row.priceUsd)}</span>
        )}
        {row.purchasedPriceUsd != null && (
          <span className={styles.subText}>
            Paid {formatMoney(row.purchasedPriceUsd, row.purchasedCurrency)}
          </span>
        )}
      </>
    );
  };

  const renderTime = (row: AdminEnrollmentRow) => {
    if (editingId !== row.id) {
      return (
        <div className={styles.timeCell}>
          <span className={styles.timeText}>
            <CalendarDays size={14} aria-hidden="true" />
            {row.scheduledDate
              ? `${formatDate(row.scheduledDate)} • ${row.scheduledTime}`
              : "Not scheduled"}
          </span>
          <button
            type="button"
            onClick={() => startEditing(row)}
            className={styles.changeBtn}
          >
            <Pencil size={13} aria-hidden="true" />
            Change time
          </button>
        </div>
      );
    }

    return (
      <div className={styles.editRow}>
        <input
          type="date"
          value={editDate}
          onChange={(e) => setEditDate(e.target.value)}
          className={styles.smallInput}
          aria-label="Session date"
        />
        <input
          type="text"
          value={editTime}
          onChange={(e) => setEditTime(e.target.value)}
          placeholder={DEFAULT_TIME}
          className={styles.smallInput}
          aria-label="Session time"
        />
        <button
          type="button"
          onClick={() => handleSaveTime(row)}
          disabled={saving || !editDate}
          className={styles.saveBtn}
        >
          {saving ? (
            <Loader2 size={14} className={styles.spin} aria-hidden="true" />
          ) : (
            <Check size={14} aria-hidden="true" />
          )}
          Save
        </button>
        <button
          type="button"
          onClick={() => setEditingId(null)}
          className={styles.cancelBtn}
        >
          <X size={14} aria-hidden="true" />
          Cancel
        </button>
      </div>
    );
  };

  const renderCoachSelect = (row: AdminEnrollmentRow) => {
    if (assigningId !== row.id) {
      return (
        <div className={styles.coachCell}>
          <span className={styles.coachName}>{row.coachName || "Unassigned"}</span>
          <button
            type="button"
            onClick={() => setAssigningId(row.id)}
            className={styles.assignBtn}
          >
            <Pencil size={13} aria-hidden="true" />
            Assign coach
          </button>
        </div>
      );
    }

    return (
      <div className={styles.coachEditRow}>
        <select
          value={row.coachId || ""}
          onChange={(e) => handleCoachAssign(row, e.target.value || null)}
          className={styles.coachSelect}
          aria-label="Assign coach"
        >
          <option value="">Unassign coach</option>
          {coaches.map((coach) => (
            <option key={coach.id} value={coach.id}>
              {coach.name}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={() => setAssigningId(null)}
          className={styles.cancelBtn}
        >
          <X size={14} aria-hidden="true" />
          Cancel
        </button>
      </div>
    );
  };

  return (
    <section
      className={styles.section}
      aria-labelledby="admin-enrollments-heading"
    >
      <SkyScene />

      <div className={styles.content}>
        <header className={styles.headerRow}>
          <div className={styles.titleWrap}>
            <span className={styles.iconBubble}>
              <GraduationCap size={24} aria-hidden="true" />
            </span>
            <div>
              <h2 id="admin-enrollments-heading" className={styles.heading}>
                Enrolled courses
              </h2>
              <p className={styles.tagline}>
                <Leaf size={14} aria-hidden="true" />
                Every student on their path to stillness
              </p>
            </div>
          </div>

          <div className={styles.stats}>
            <span className={styles.countPill}>
              Enrolled <strong>{rows.length}</strong>
            </span>
            <span className={styles.countPill}>
              Scheduled <strong>{scheduledCount}</strong>
            </span>
          </div>
        </header>

        <div className={styles.searchWrap}>
          <Search size={16} className={styles.searchIcon} aria-hidden="true" />
          <input
            type="search"
            placeholder="Search student, email, coach, or course"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className={styles.searchInput}
            aria-label="Search enrollments"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              className={styles.clearBtn}
              aria-label="Clear search"
            >
              <X size={14} aria-hidden="true" />
            </button>
          )}
        </div>

        {loading ? (
          <div className={styles.state} role="status">
            <Loader2 size={22} className={styles.spin} aria-hidden="true" />
            Loading enrolled courses
          </div>
        ) : error ? (
          <div className={styles.state} role="alert">
            Couldn’t load enrollments.
            <button
              type="button"
              onClick={loadEnrollments}
              className={styles.changeBtn}
            >
              Try again
            </button>
          </div>
        ) : filtered.length === 0 ? (
          <div className={styles.state}>
            {search ? "No enrollments match your search." : "No students are enrolled yet."}
          </div>
        ) : (
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Course</th>
                  <th>Life coach</th>
                  <th>Session time</th>
                  <th>Tuition</th>
                  <th>Enrolled on</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((row) => (
                  <tr key={row.id} className={styles.row}>
                    <td data-label="Student">
                      <span className={styles.primaryText}>
                        <UserRound size={15} aria-hidden="true" />
                        {row.studentName}
                      </span>
                      <span className={styles.subText}>
                        <Mail size={12} aria-hidden="true" />
                        {row.studentEmail}
                      </span>
                      {(row.studentGender || row.studentDob) && (
                        <span className={styles.subText}>
                          {[
                            row.studentGender,
                            row.studentDob && `DOB: ${formatDate(row.studentDob)}`,
                          ]
                            .filter(Boolean)
                            .join(" • ")}
                        </span>
                      )}
                    </td>
                    <td data-label="Course">
                      <span className={styles.primaryText}>{row.courseTitle}</span>
                      <span className={styles.subText}>
                        <Clock size={12} aria-hidden="true" />
                        {row.durationLabel}
                      </span>
                    </td>
                    <td data-label="Life coach">
                      <div className={styles.coachControl}>
                        {assigningId === row.id ? (
                          <span className={styles.assigning}><Loader2 size={14} className={styles.spin} /> Assigning…</span>
                        ) : (
                          <select
                            value={row.coachId || ""}
                            onChange={(event) => void handleCoachAssign(row, event.target.value)}
                            className={styles.coachSelect}
                            aria-label={`Assign life coach to ${row.studentName}`}
                          >
                            <option value="">Unassigned</option>
                            {coaches.map((coach) => (
                              <option key={coach.id} value={coach.id}>{coach.name}</option>
                            ))}
                          </select>
                        )}
                      </div>
                    </td>
                    <td data-label="Session time">{renderTime(row)}</td>
                    <td data-label="Tuition">
                      <div className={styles.priceCell}>{renderPrice(row)}</div>
                    </td>
                    <td data-label="Enrolled on">
                      <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                        <span>{formatDate(row.enrolledAt)}</span>
                        <button
                          type="button"
                          onClick={() => setDetailRow(row)}
                          className={styles.changeBtn}
                          title="View Enrollment Details"
                          aria-label={`View details for ${row.studentName}`}
                          style={{ display: "inline-flex", alignItems: "center", gap: "0.25rem" }}
                        >
                          <Eye size={14} aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <GroundScene />
      {detailRow && (
        <div className={styles.detailOverlay} role="presentation" onClick={() => setDetailRow(null)}>
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="enrollment-detail-title"
            className={styles.detailModal}
            onClick={(event) => event.stopPropagation()}
          >
            <header className={styles.detailHeader}>
              <div>
                <span className={styles.detailEyebrow}>Enrollment details</span>
                <h3 id="enrollment-detail-title">{detailRow.courseTitle}</h3>
              </div>
              <button type="button" className={styles.detailClose} onClick={() => setDetailRow(null)} aria-label="Close enrollment details"><X size={18} /></button>
            </header>

            <div className={styles.detailBody}>
              <section className={styles.detailSection}>
                <h4>Student</h4>
                <div className={styles.detailGrid}>
                  <div><span>Name</span><strong>{detailRow.studentName}</strong></div>
                  <div><span>Email</span><strong>{detailRow.studentEmail}</strong></div>
                  {detailRow.studentPhone && <div><span>Phone</span><strong>{detailRow.studentPhone}</strong></div>}
                  {(detailRow.studentGender || detailRow.studentDob) && (
                    <div><span>Profile</span><strong>{[detailRow.studentGender, detailRow.studentDob ? `DOB: ${formatDate(detailRow.studentDob)}` : null].filter(Boolean).join(" • ")}</strong></div>
                  )}
                </div>
              </section>

              <section className={styles.detailSection}>
                <h4>Course &amp; coach</h4>
                <div className={styles.detailGrid}>
                  <div><span>Duration</span><strong>{detailRow.durationLabel}</strong></div>
                  <div><span>Life coach</span><strong>{detailRow.coachName || "Unassigned"}</strong></div>
                  <div><span>Enrolled on</span><strong>{formatDate(detailRow.enrolledAt)}</strong></div>
                  {detailRow.scheduledDate && <div><span>Session</span><strong>{formatDate(detailRow.scheduledDate)} • {detailRow.scheduledTime || "TBD"}</strong></div>}
                </div>
              </section>

              <section className={styles.detailSection}>
                <h4>Payment</h4>
                <div className={styles.paymentSummary}>
                  <div><span>Regular price</span><strong>{formatMoney(detailRow.priceUsd, "USD")}</strong></div>
                  {detailRow.discountPriceUsd != null && detailRow.discountPriceUsd < detailRow.priceUsd && (
                    <div><span>Discount price</span><strong>{formatMoney(detailRow.discountPriceUsd, "USD")}</strong></div>
                  )}
                  <div className={styles.paidAmount}>
                    <span>Actual amount paid</span>
                    <strong>
                      {detailRow.purchasedPriceUsd != null
                        ? formatMoney(detailRow.purchasedPriceUsd, detailRow.purchasedCurrency)
                        : detailRow.priceUsd <= 0
                          ? "Free"
                          : "Pending / Not recorded"}
                    </strong>
                  </div>
                </div>
              </section>
            </div>

            <footer className={styles.detailFooter}>
              <button type="button" className={styles.cancelBtn} onClick={() => setDetailRow(null)}>Close</button>
            </footer>
          </div>
        </div>
      )}
    </section>
  );
}