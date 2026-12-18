"use client";

import React, { useEffect, useState } from "react";
import SchoolOutlinedIcon from "@mui/icons-material/SchoolOutlined";
import styles from "./AdminEnrollments.module.css";

interface AdminEnrollmentRow {
  id: string;
  userId: string;
  studentName: string;
  studentEmail: string;
  studentDob: string | null;
  studentGender: string | null;
  courseTitle: string;
  courseSlug: string;
  durationLabel: string;
  priceUsd: number;
  enrolledAt: string;
  coachName: string;
  bookingId: string | null;
  scheduledDate: string | null;
  scheduledTime: string | null;
}

export default function AdminEnrollments() {
  const [rows, setRows] = useState<AdminEnrollmentRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDate, setEditDate] = useState("");
  const [editTime, setEditTime] = useState("10:00 AM");
  const [saving, setSaving] = useState(false);

  const loadEnrollments = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/enrollments");
      if (res.ok) {
        const data = await res.json();
        setRows(data.enrollments || []);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadEnrollments();
  }, []);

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

  const filtered = rows.filter(
    (r) =>
      r.studentName.toLowerCase().includes(search.toLowerCase()) ||
      r.studentEmail.toLowerCase().includes(search.toLowerCase()) ||
      r.courseTitle.toLowerCase().includes(search.toLowerCase()) ||
      r.coachName.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <section
      className={styles.section}
      aria-labelledby="admin-enrollments-heading"
    >
      <div className={styles.headerRow}>
        <div className={styles.titleWrap}>
          <SchoolOutlinedIcon className={styles.headerIcon} />
          <h2 id="admin-enrollments-heading" className={styles.heading}>
            Enrolled Courses
          </h2>
        </div>

        <span className={styles.countPill}>
          Total Enrolled: <strong>{rows.length}</strong>
        </span>
      </div>

      <div className={styles.filterBar}>
        <input
          type="search"
          placeholder="Search student, email, coach, or course..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className={styles.searchInput}
        />
      </div>

      {loading ? (
        <p className={styles.muted}>Loading enrolled courses...</p>
      ) : filtered.length === 0 ? (
        <p className={styles.muted}>No enrolled courses found.</p>
      ) : (
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Student</th>
                <th>Course / Class</th>
                <th>Life Coach</th>
                <th>Session Time</th>
                <th>Tuition</th>
                <th>Enrolled On</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((row) => (
                <tr key={row.id}>
                  <td>
                    <span className={styles.primaryText}>
                      {row.studentName}
                    </span>
                    <span className={styles.subText}>{row.studentEmail}</span>
                    {(row.studentGender || row.studentDob) && (
                      <span className={styles.subText}>
                        {row.studentGender || ""}
                        {row.studentGender && row.studentDob ? " • " : ""}
                        {row.studentDob
                          ? `DOB: ${new Date(
                              row.studentDob
                            ).toLocaleDateString()}`
                          : ""}
                      </span>
                    )}
                  </td>
                  <td>
                    <span className={styles.primaryText}>
                      {row.courseTitle}
                    </span>
                    <span className={styles.subText}>{row.durationLabel}</span>
                  </td>
                  <td>
                    <span className={styles.badge}>{row.coachName}</span>
                  </td>
                  <td>
                    {editingId === row.id ? (
                      <div className={styles.editRow}>
                        <input
                          type="date"
                          value={editDate}
                          onChange={(e) => setEditDate(e.target.value)}
                          className={styles.smallInput}
                        />
                        <input
                          type="text"
                          value={editTime}
                          onChange={(e) => setEditTime(e.target.value)}
                          placeholder="10:00 AM"
                          className={styles.smallInput}
                        />
                        <button
                          type="button"
                          onClick={() => handleSaveTime(row)}
                          disabled={saving || !editDate}
                          className={styles.saveBtn}
                        >
                          {saving ? "..." : "Save"}
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className={styles.cancelBtn}
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <div className={styles.timeCell}>
                        <span className={styles.subText}>
                          {row.scheduledDate
                            ? `${new Date(
                                row.scheduledDate
                              ).toLocaleDateString()} • ${row.scheduledTime}`
                            : "Not scheduled"}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(row.id);
                            setEditDate(
                              row.scheduledDate
                                ? row.scheduledDate.slice(0, 10)
                                : new Date().toISOString().slice(0, 10)
                            );
                            setEditTime(row.scheduledTime || "10:00 AM");
                          }}
                          className={styles.changeBtn}
                        >
                          Change Time
                        </button>
                      </div>
                    )}
                  </td>
                  <td>
                    <span className={styles.badge}>
                      {row.priceUsd <= 0
                        ? "Free"
                        : `$${(row.priceUsd / 100).toFixed(2)}`}
                    </span>
                  </td>
                  <td>{new Date(row.enrolledAt).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
