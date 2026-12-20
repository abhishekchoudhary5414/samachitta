"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  RefreshCw,
  Search,
  Video,
  X,
} from "lucide-react";
import styles from "./AdminSessionManagement.module.css";

interface SessionRow {
  id: string;
  studentName: string;
  studentEmail: string;
  coachName: string;
  courseTitle: string;
  sessionNumber: number;
  studentLocalTime: string;
  istTime: string;
  sessionStatus: string;
  rescheduleCount: number;
  meetingUrl: string | null;
}

interface Summary {
  total: number;
  today: number;
  upcoming: number;
  completed: number;
  pending: number;
  rescheduled: number;
  cancelled: number;
  missed: number;
}

type SortKey = "studentName" | "courseTitle" | "coachName" | "sessionStatus";
type Filter = "ALL" | "SCHEDULED" | "COMPLETED" | "PENDING_SCHEDULING" | "CANCELLED" | "MISSED" | "RESCHEDULED";

const PAGE_SIZE = 10;

const STATUS_LABELS: Record<string, string> = {
  SCHEDULED: "Scheduled",
  COMPLETED: "Completed",
  PENDING_SCHEDULING: "Pending scheduling",
  CANCELLED: "Cancelled",
  MISSED: "Missed",
};

const FILTER_TABS: { value: Filter; label: string }[] = [
  { value: "ALL", label: "All" },
  { value: "SCHEDULED", label: "Scheduled" },
  { value: "PENDING_SCHEDULING", label: "Pending" },
  { value: "COMPLETED", label: "Completed" },
  { value: "MISSED", label: "Missed" },
  { value: "CANCELLED", label: "Cancelled" },
  { value: "RESCHEDULED", label: "Rescheduled" },
];

export default function AdminSessionManagement() {
  const [summary, setSummary] = useState<Summary | null>(null);
  const [sessions, setSessions] = useState<SessionRow[]>([]);
  const [filter, setFilter] = useState<Filter>("ALL");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<{ key: SortKey; dir: "asc" | "desc" } | null>(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyIds, setBusyIds] = useState<Set<string>>(new Set());
  const [toast, setToast] = useState<{ message: string; tone: "ok" | "error" } | null>(null);

  const showToast = useCallback((message: string, tone: "ok" | "error" = "ok") => {
    setToast({ message, tone });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(t);
  }, [toast]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/sessions");
      if (!res.ok) throw new Error("Request failed");
      const data = await res.json();
      setSummary(data.summary);
      setSessions(data.sessions || []);
    } catch {
      setError("Could not load sessions. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // Reset to first page whenever the visible set changes
  useEffect(() => {
    setPage(1);
  }, [filter, query, sort]);

  const markCompleted = async (id: string) => {
    const previous = sessions;
    setBusyIds((s) => new Set(s).add(id));
    // Optimistic update
    setSessions((rows) => rows.map((r) => (r.id === id ? { ...r, sessionStatus: "COMPLETED" } : r)));
    try {
      const res = await fetch("/api/admin/sessions", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, sessionStatus: "COMPLETED" }),
      });
      if (!res.ok) throw new Error("Update failed");
      showToast("Session marked as completed");
      load();
    } catch {
      setSessions(previous);
      showToast("Could not complete the session. Try again.", "error");
    } finally {
      setBusyIds((s) => {
        const next = new Set(s);
        next.delete(id);
        return next;
      });
    }
  };

  const copyEmail = async (email: string) => {
    try {
      await navigator.clipboard.writeText(email);
      showToast("Email copied");
    } catch {
      showToast("Could not copy email", "error");
    }
  };

  const toggleSort = (key: SortKey) => {
    setSort((cur) => {
      if (!cur || cur.key !== key) return { key, dir: "asc" };
      if (cur.dir === "asc") return { key, dir: "desc" };
      return null;
    });
  };

  const counts = useMemo(() => {
    const c: Record<string, number> = { ALL: sessions.length, RESCHEDULED: 0 };
    sessions.forEach((s) => {
      c[s.sessionStatus] = (c[s.sessionStatus] || 0) + 1;
      if (s.rescheduleCount > 0) c.RESCHEDULED += 1;
    });
    return c;
  }, [sessions]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    let rows = sessions.filter((s) => {
      if (filter === "RESCHEDULED") {
        if (s.rescheduleCount === 0) return false;
      } else if (filter !== "ALL" && s.sessionStatus !== filter) {
        return false;
      }
      if (!q) return true;
      return [s.studentName, s.studentEmail, s.coachName, s.courseTitle]
        .join(" ")
        .toLowerCase()
        .includes(q);
    });
    if (sort) {
      const dir = sort.dir === "asc" ? 1 : -1;
      rows = [...rows].sort((a, b) => a[sort.key].localeCompare(b[sort.key]) * dir);
    }
    return rows;
  }, [sessions, filter, query, sort]);

  const totalPages = Math.max(1, Math.ceil(visible.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageRows = visible.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const kpis: { label: string; value: number | undefined; filter?: Filter; tone: string }[] = [
    { label: "Total sessions", value: summary?.total, filter: "ALL", tone: "neutral" },
    { label: "Today (IST)", value: summary?.today, tone: "info" },
    { label: "Upcoming", value: summary?.upcoming, filter: "SCHEDULED", tone: "scheduled" },
    { label: "Completed", value: summary?.completed, filter: "COMPLETED", tone: "completed" },
    { label: "Pending", value: summary?.pending, filter: "PENDING_SCHEDULING", tone: "pending" },
    { label: "Rescheduled", value: summary?.rescheduled, filter: "RESCHEDULED", tone: "rescheduled" },
  ];

  const completionRate =
    summary && summary.total > 0 ? Math.round((summary.completed / summary.total) * 100) : 0;

  const renderSortIcon = (key: SortKey) => {
    if (sort?.key !== key) return null;
    return sort.dir === "asc" ? (
      <ArrowUp size={13} aria-hidden="true" />
    ) : (
      <ArrowDown size={13} aria-hidden="true" />
    );
  };

  const sortable = (key: SortKey, label: string) => (
    <th aria-sort={sort?.key === key ? (sort.dir === "asc" ? "ascending" : "descending") : "none"}>
      <button type="button" className={styles.sortBtn} onClick={() => toggleSort(key)}>
        {label}
        {renderSortIcon(key)}
      </button>
    </th>
  );

  return (
    <section className={styles.panel}>
      {/* KPI cards double as filters */}
      <div className={styles.kpiGrid}>
        {kpis.map((k) => {
          const interactive = Boolean(k.filter);
          const active = interactive && filter === k.filter;
          const content = (
            <>
              <span className={styles.kpiLabel}>{k.label}</span>
              <span className={styles.kpiValue}>
                {summary ? k.value ?? 0 : <span className={styles.skeletonInline} />}
              </span>
            </>
          );
          return interactive ? (
            <button
              key={k.label}
              type="button"
              data-tone={k.tone}
              aria-pressed={active}
              className={`${styles.kpiCard} ${styles.kpiInteractive} ${active ? styles.kpiActive : ""}`}
              onClick={() => setFilter(k.filter as Filter)}
            >
              {content}
            </button>
          ) : (
            <div key={k.label} data-tone={k.tone} className={styles.kpiCard}>
              {content}
            </div>
          );
        })}
      </div>

      {summary && summary.total > 0 && (
        <div className={styles.progressWrap}>
          <div className={styles.progressHead}>
            <span>Completion rate</span>
            <strong>{completionRate}%</strong>
          </div>
          <div
            className={styles.progressTrack}
            role="progressbar"
            aria-valuenow={completionRate}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Completion rate"
          >
            <div className={styles.progressFill} style={{ width: `${completionRate}%` }} />
          </div>
        </div>
      )}

      {/* Toolbar */}
      <div className={styles.toolbar}>
        <label className={styles.searchBox}>
          <Search size={16} aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search student, email, coach or course"
            aria-label="Search sessions"
          />
          {query && (
            <button
              type="button"
              className={styles.clearBtn}
              onClick={() => setQuery("")}
              aria-label="Clear search"
            >
              <X size={14} aria-hidden="true" />
            </button>
          )}
        </label>

        <button type="button" onClick={load} className="btnSecondary" disabled={loading}>
          <RefreshCw size={15} aria-hidden="true" className={loading ? styles.spin : undefined} />
          {loading ? "Refreshing" : "Refresh"}
        </button>
      </div>

      <div className={styles.tabs} role="tablist" aria-label="Filter by session status">
        {FILTER_TABS.map((t) => (
          <button
            key={t.value}
            type="button"
            role="tab"
            aria-selected={filter === t.value}
            className={`${styles.tab} ${filter === t.value ? styles.tabActive : ""}`}
            onClick={() => setFilter(t.value)}
          >
            {t.label}
            <span className={styles.tabCount}>{counts[t.value] ?? 0}</span>
          </button>
        ))}
      </div>

      {/* Table */}
      <div className={styles.tableWrap}>
        {error ? (
          <div className={styles.empty}>
            <p>{error}</p>
            <button type="button" className="btnSecondary" onClick={load}>
              <RefreshCw size={14} aria-hidden="true" /> Try again
            </button>
          </div>
        ) : loading && sessions.length === 0 ? (
          <div className={styles.skeletonList} aria-busy="true" aria-label="Loading sessions">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className={styles.skeletonRow} />
            ))}
          </div>
        ) : visible.length === 0 ? (
          <div className={styles.empty}>
            <p>No sessions match your filters.</p>
            {(filter !== "ALL" || query) && (
              <button
                type="button"
                className="btnSecondary"
                onClick={() => {
                  setFilter("ALL");
                  setQuery("");
                }}
              >
                Clear filters
              </button>
            )}
          </div>
        ) : (
          <table className={styles.table}>
            <thead>
              <tr>
                {sortable("studentName", "Student")}
                {sortable("courseTitle", "Course & session")}
                {sortable("coachName", "Life coach")}
                <th>Student local time</th>
                <th>Indian time (IST)</th>
                {sortable("sessionStatus", "Status")}
                <th>Actions</th>
              </tr>
            </thead>
            <tbody className={loading ? styles.dim : undefined}>
              {pageRows.map((s) => {
                const busy = busyIds.has(s.id);
                return (
                  <tr key={s.id}>
                    <td>
                      <div className={styles.person}>
                        <span className={styles.avatar} aria-hidden="true">
                          {s.studentName.trim().charAt(0).toUpperCase() || "?"}
                        </span>
                        <div className={styles.personText}>
                          <span className={styles.name}>{s.studentName}</span>
                          <button
                            type="button"
                            className={styles.emailBtn}
                            onClick={() => copyEmail(s.studentEmail)}
                            title="Copy email"
                          >
                            {s.studentEmail}
                            <Copy size={11} aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    </td>
                    <td>
                      <span className={styles.name}>{s.courseTitle}</span>
                      <span className={styles.sub}>Session {s.sessionNumber}</span>
                    </td>
                    <td>{s.coachName}</td>
                    <td className={styles.time}>
                      <Clock size={13} aria-hidden="true" /> {s.studentLocalTime}
                    </td>
                    <td className={styles.time}>
                      <Calendar size={13} aria-hidden="true" /> {s.istTime}
                    </td>
                    <td>
                      <span className={styles.badge} data-status={s.sessionStatus}>
                        <span className={styles.dot} aria-hidden="true" />
                        {STATUS_LABELS[s.sessionStatus] ?? s.sessionStatus}
                      </span>
                      {s.rescheduleCount > 0 && (
                        <span className={styles.moved}>Moved {s.rescheduleCount}x</span>
                      )}
                    </td>
                    <td>
                      <div className={styles.actions}>
                        {s.meetingUrl && s.sessionStatus === "SCHEDULED" && (
                          <a
                            href={s.meetingUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={styles.iconAction}
                          >
                            <Video size={14} aria-hidden="true" /> Join
                          </a>
                        )}
                        {s.sessionStatus !== "COMPLETED" && (
                          <button
                            type="button"
                            onClick={() => markCompleted(s.id)}
                            className={`btnSecondary ${styles.completeBtn}`}
                            disabled={busy}
                          >
                            <CheckCircle2 size={14} aria-hidden="true" />
                            {busy ? "Saving" : "Complete"}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* Pagination */}
      {!error && visible.length > PAGE_SIZE && (
        <div className={styles.pagination}>
          <span className={styles.pageInfo}>
            Showing {(currentPage - 1) * PAGE_SIZE + 1}–
            {Math.min(currentPage * PAGE_SIZE, visible.length)} of {visible.length}
          </span>
          <div className={styles.pageBtns}>
            <button
              type="button"
              className="btnSecondary"
              onClick={() => setPage(currentPage - 1)}
              disabled={currentPage === 1}
              aria-label="Previous page"
            >
              <ChevronLeft size={15} aria-hidden="true" />
            </button>
            <span className={styles.pageNum}>
              {currentPage} / {totalPages}
            </span>
            <button
              type="button"
              className="btnSecondary"
              onClick={() => setPage(currentPage + 1)}
              disabled={currentPage === totalPages}
              aria-label="Next page"
            >
              <ChevronRight size={15} aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {toast && (
        <div className={styles.toast} data-tone={toast.tone} role="status" aria-live="polite">
          {toast.message}
        </div>
      )}
    </section>
  );
}