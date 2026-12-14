"use client";

import React, { useEffect, useState } from "react";
import VideoCallOutlinedIcon from "@mui/icons-material/VideoCallOutlined";
import ContentCopyIcon from "@mui/icons-material/ContentCopy";
import OpenInNewIcon from "@mui/icons-material/OpenInNew";
import RefreshIcon from "@mui/icons-material/Refresh";
import EmailOutlinedIcon from "@mui/icons-material/EmailOutlined";
import CancelOutlinedIcon from "@mui/icons-material/CancelOutlined";
import styles from "./SessionMeetingManagement.module.css";

interface AdminMeetingRow {
  bookingId: string;
  customerName: string;
  customerEmail: string;
  sessionName: string;
  bookingDate: string;
  scheduledDate: string;
  scheduledTime: string;
  timezone: string;
  durationMinutes: number;
  paymentStatus: string;
  meetingStatus: string;
  googleMeetUrl: string | null;
  googleEventId: string | null;
  lastError: string | null;
}

const STATUS_OPTIONS = [
  "PENDING",
  "SCHEDULED",
  "LINK_GENERATION_FAILED",
  "RESCHEDULED",
  "COMPLETED",
  "CANCELLED",
];

export default function SessionMeetingManagement() {
  const [rows, setRows] = useState<AdminMeetingRow[]>([]);
  const [sessionTypes, setSessionTypes] = useState<
    Array<{ id: string; name: string; durationMinutes: number }>
  >([]);
  const [showCreate, setShowCreate] = useState(false);
  const [newSessionTypeId, setNewSessionTypeId] = useState("");
  const [newName, setNewName] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newDate, setNewDate] = useState("");
  const [newTime, setNewTime] = useState("10:00 AM");
  const [creating, setCreating] = useState(false);
  const [summary, setSummary] = useState({
    total: 0,
    upcoming: 0,
    completed: 0,
    cancelled: 0,
  });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const loadMeetings = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/meetings");
      if (res.ok) {
        const data = await res.json();
        setRows(data.meetings || []);
        setSessionTypes(data.sessionTypes || []);
        if (!newSessionTypeId && data.sessionTypes?.length > 0) {
          setNewSessionTypeId(data.sessionTypes[0].id);
        }
        setSummary(
          data.summary || { total: 0, upcoming: 0, completed: 0, cancelled: 0 }
        );
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMeetings();
  }, []);

  const runAction = async (
    bookingId: string,
    payload: Record<string, unknown>
  ) => {
    setBusyId(bookingId);
    try {
      await fetch(`/api/admin/meetings/${bookingId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      await loadMeetings();
    } finally {
      setBusyId(null);
    }
  };

  const handleCopy = (bookingId: string, url: string) => {
    navigator.clipboard.writeText(url);
    setCopiedId(bookingId);
    setTimeout(() => setCopiedId(null), 1800);
  };

  const handleCreateSession = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    try {
      const res = await fetch("/api/admin/meetings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionTypeId: newSessionTypeId,
          guestName: newName,
          guestEmail: newEmail,
          scheduledDate: newDate,
          scheduledTime: newTime,
        }),
      });
      if (res.ok) {
        setNewName("");
        setNewEmail("");
        setNewDate("");
        setShowCreate(false);
        await loadMeetings();
      }
    } finally {
      setCreating(false);
    }
  };

  const filtered = rows.filter((r) => {
    const matchesSearch =
      r.customerName.toLowerCase().includes(search.toLowerCase()) ||
      r.customerEmail.toLowerCase().includes(search.toLowerCase()) ||
      r.sessionName.toLowerCase().includes(search.toLowerCase());
    const matchesStatus =
      statusFilter === "ALL" || r.meetingStatus === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <section
      className={styles.section}
      aria-labelledby="session-meeting-heading"
    >
      <div className={styles.headerRow}>
        <div className={styles.titleWrap}>
          <VideoCallOutlinedIcon className={styles.headerIcon} />
          <h2 id="session-meeting-heading" className={styles.heading}>
            Session &amp; Meeting Management
          </h2>
        </div>

        <div className={styles.statsRow}>
          <span className={styles.statPill}>
            Total: <strong>{summary.total}</strong>
          </span>
          <span className={styles.statPill}>
            Upcoming: <strong>{summary.upcoming}</strong>
          </span>
          <span className={styles.statPill}>
            Completed: <strong>{summary.completed}</strong>
          </span>
          <span className={styles.statPill}>
            Cancelled: <strong>{summary.cancelled}</strong>
          </span>
        </div>
      </div>

      <div className={styles.filters}>
        <input
          type="search"
          placeholder="Search customer, email, or session..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className={styles.searchInput}
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className={styles.select}
          aria-label="Filter by meeting status"
        >
          <option value="ALL">All Statuses</option>
          {STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>
              {s.replace(/_/g, " ")}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={() => setShowCreate((v) => !v)}
          className={styles.select}
        >
          {showCreate ? "Close Form" : "+ Schedule Session"}
        </button>
      </div>

      {showCreate && (
        <form onSubmit={handleCreateSession} className={styles.filters}>
          <select
            value={newSessionTypeId}
            onChange={(e) => setNewSessionTypeId(e.target.value)}
            className={styles.select}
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
            placeholder="Customer Name"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            required
            className={styles.searchInput}
          />
          <input
            type="email"
            placeholder="Customer Email"
            value={newEmail}
            onChange={(e) => setNewEmail(e.target.value)}
            required
            className={styles.searchInput}
          />
          <input
            type="date"
            value={newDate}
            onChange={(e) => setNewDate(e.target.value)}
            required
            className={styles.select}
          />
          <input
            type="text"
            placeholder="Time (e.g. 10:00 AM)"
            value={newTime}
            onChange={(e) => setNewTime(e.target.value)}
            required
            className={styles.select}
          />
          <button
            type="submit"
            disabled={creating}
            className={styles.select}
          >
            {creating ? "Scheduling..." : "Schedule & Generate Meet"}
          </button>
        </form>
      )}

      {loading ? (
        <p className={styles.muted}>Loading sessions &amp; meetings...</p>
      ) : filtered.length === 0 ? (
        <p className={styles.muted}>No sessions or meetings found.</p>
      ) : (
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Customer</th>
                <th>Session</th>
                <th>Date &amp; Time</th>
                <th>Duration</th>
                <th>Payment</th>
                <th>Meeting Status</th>
                <th>Google Meet Link</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((row) => (
                <tr key={row.bookingId}>
                  <td>
                    <span className={styles.primaryText}>
                      {row.customerName}
                    </span>
                    <span className={styles.subText}>{row.customerEmail}</span>
                  </td>
                  <td>
                    <span className={styles.primaryText}>
                      {row.sessionName}
                    </span>
                    {row.googleEventId && (
                      <span className={styles.subText}>
                        Event: {row.googleEventId.slice(0, 12)}...
                      </span>
                    )}
                  </td>
                  <td>
                    <span className={styles.primaryText}>
                      {new Date(row.scheduledDate).toLocaleDateString()}
                    </span>
                    <span className={styles.subText}>
                      {row.scheduledTime} ({row.timezone})
                    </span>
                  </td>
                  <td>{row.durationMinutes} min</td>
                  <td>
                    <span className={styles.badge}>{row.paymentStatus}</span>
                  </td>
                  <td>
                    <select
                      value={row.meetingStatus}
                      disabled={busyId === row.bookingId}
                      onChange={(e) =>
                        runAction(row.bookingId, {
                          action: "status",
                          meetingStatus: e.target.value,
                        })
                      }
                      className={styles.statusSelect}
                      aria-label={`Meeting status for ${row.customerName}`}
                    >
                      {STATUS_OPTIONS.map((s) => (
                        <option key={s} value={s}>
                          {s.replace(/_/g, " ")}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td>
                    {row.googleMeetUrl ? (
                      <div className={styles.linkActions}>
                        <a
                          href={row.googleMeetUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={styles.meetLink}
                        >
                          <span>Open</span>
                          <OpenInNewIcon fontSize="inherit" />
                        </a>
                        <button
                          type="button"
                          onClick={() =>
                            handleCopy(row.bookingId, row.googleMeetUrl!)
                          }
                          className={styles.iconBtn}
                          title="Copy Meet link"
                        >
                          <ContentCopyIcon fontSize="inherit" />
                        </button>
                        {copiedId === row.bookingId && (
                          <span className={styles.copied}>Copied</span>
                        )}
                      </div>
                    ) : (
                      <span className={styles.subText}>
                        {row.lastError ? "Failed" : "Not generated"}
                      </span>
                    )}
                  </td>
                  <td>
                    <div className={styles.actionBtns}>
                      <button
                        type="button"
                        disabled={busyId === row.bookingId}
                        onClick={() =>
                          runAction(row.bookingId, {
                            action: row.googleMeetUrl
                              ? "regenerate"
                              : "generate",
                          })
                        }
                        className={styles.iconBtn}
                        title={
                          row.googleMeetUrl
                            ? "Regenerate Meet Link"
                            : "Generate Meet Link"
                        }
                      >
                        <RefreshIcon fontSize="small" />
                      </button>
                      <button
                        type="button"
                        disabled={busyId === row.bookingId}
                        onClick={() =>
                          runAction(row.bookingId, { action: "resend_email" })
                        }
                        className={styles.iconBtn}
                        title="Resend Meeting Email"
                      >
                        <EmailOutlinedIcon fontSize="small" />
                      </button>
                      {row.meetingStatus !== "CANCELLED" && (
                        <button
                          type="button"
                          disabled={busyId === row.bookingId}
                          onClick={() =>
                            runAction(row.bookingId, { action: "cancel" })
                          }
                          className={styles.cancelBtn}
                          title="Cancel Meeting"
                        >
                          <CancelOutlinedIcon fontSize="small" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
