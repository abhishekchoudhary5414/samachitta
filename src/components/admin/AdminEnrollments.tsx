"use client";

import React, { useEffect, useState } from "react";
import SchoolOutlinedIcon from "@mui/icons-material/SchoolOutlined";
import styles from "./AdminEnrollments.module.css";

interface AdminEnrollmentRow {
  id: string;
  studentName: string;
  studentEmail: string;
  courseTitle: string;
  courseSlug: string;
  durationLabel: string;
  priceUsd: number;
  enrolledAt: string;
}

export default function AdminEnrollments() {
  const [rows, setRows] = useState<AdminEnrollmentRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  useEffect(() => {
    let active = true;
    fetch("/api/admin/enrollments")
      .then((res) => (res.ok ? res.json() : { enrollments: [] }))
      .then((data) => {
        if (active) {
          setRows(data.enrollments || []);
          setLoading(false);
        }
      })
      .catch(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const filtered = rows.filter(
    (r) =>
      r.studentName.toLowerCase().includes(search.toLowerCase()) ||
      r.studentEmail.toLowerCase().includes(search.toLowerCase()) ||
      r.courseTitle.toLowerCase().includes(search.toLowerCase())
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
          placeholder="Search student name, email, or course..."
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
                <th>Duration</th>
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
                  </td>
                  <td>
                    <span className={styles.primaryText}>
                      {row.courseTitle}
                    </span>
                  </td>
                  <td>{row.durationLabel}</td>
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
