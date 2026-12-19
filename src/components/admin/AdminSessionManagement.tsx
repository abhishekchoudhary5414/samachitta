"use client";

import { useEffect, useState } from "react";
import { Calendar, CheckCircle2, Clock, RefreshCw } from "lucide-react";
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

export default function AdminSessionManagement() {
  const [summary, setSummary] = useState<Summary | null>(null);
  const [sessions, setSessions] = useState<SessionRow[]>([]);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/sessions");
      if (res.ok) {
        const data = await res.json();
        setSummary(data.summary);
        setSessions(data.sessions || []);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const markCompleted = async (id: string) => {
    await fetch("/api/admin/sessions", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, sessionStatus: "COMPLETED" }),
    });
    load();
  };

  const filtered =
    statusFilter === "ALL"
      ? sessions
      : sessions.filter((s) => s.sessionStatus === statusFilter);

  return (
    <section className={styles.panel}>
      {summary && (
        <div className={styles.kpiGrid}>
          <div className={styles.kpiCard}>
            <span className={styles.kpiLabel}>Total Sessions</span>
            <span className={styles.kpiValue}>{summary.total}</span>
          </div>
          <div className={styles.kpiCard}>
            <span className={styles.kpiLabel}>Today (IST)</span>
            <span className={styles.kpiValue}>{summary.today}</span>
          </div>
          <div className={styles.kpiCard}>
            <span className={styles.kpiLabel}>Upcoming</span>
            <span className={styles.kpiValue}>{summary.upcoming}</span>
          </div>
          <div className={styles.kpiCard}>
            <span className={styles.kpiLabel}>Completed</span>
            <span className={styles.kpiValue}>{summary.completed}</span>
          </div>
          <div className={styles.kpiCard}>
            <span className={styles.kpiLabel}>Pending</span>
            <span className={styles.kpiValue}>{summary.pending}</span>
          </div>
          <div className={styles.kpiCard}>
            <span className={styles.kpiLabel}>Rescheduled</span>
            <span className={styles.kpiValue}>{summary.rescheduled}</span>
          </div>
        </div>
      )}

      <div className={styles.toolbar}>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className={styles.select}
          aria-label="Filter by session status"
        >
          <option value="ALL">All Statuses</option>
          <option value="SCHEDULED">Scheduled</option>
          <option value="COMPLETED">Completed</option>
          <option value="PENDING_SCHEDULING">Pending Scheduling</option>
          <option value="CANCELLED">Cancelled</option>
          <option value="MISSED">Missed</option>
        </select>

        <button type="button" onClick={load} className="btnSecondary">
          <RefreshCw size={15} aria-hidden="true" />
          Refresh
        </button>
      </div>

      <div className={styles.tableWrap}>
        {loading ? (
          <p className={styles.empty}>Loading sessions...</p>
        ) : filtered.length === 0 ? (
          <p className={styles.empty}>No sessions found.</p>
        ) : (
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Student</th>
                <th>Course &amp; Session</th>
                <th>Life Coach</th>
                <th>Student Local Time</th>
                <th>Indian Time (IST)</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((s) => (
                <tr key={s.id}>
                  <td>{s.studentName}</td>
                  <td>
                    {s.courseTitle} (#{s.sessionNumber})
                  </td>
                  <td>{s.coachName}</td>
                  <td>
                    <Clock size={13} aria-hidden="true" /> {s.studentLocalTime}
                  </td>
                  <td>
                    <Calendar size={13} aria-hidden="true" /> {s.istTime}
                  </td>
                  <td>
                    <span className={styles.badge}>
                      {s.sessionStatus}
                      {s.rescheduleCount > 0 ? ` (${s.rescheduleCount}x moved)` : ""}
                    </span>
                  </td>
                  <td>
                    {s.sessionStatus !== "COMPLETED" && (
                      <button
                        type="button"
                        onClick={() => markCompleted(s.id)}
                        className="btnSecondary"
                      >
                        <CheckCircle2 size={14} aria-hidden="true" /> Complete
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </section>
  );
}
