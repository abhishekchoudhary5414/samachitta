"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import GroupsOutlinedIcon from "@mui/icons-material/GroupsOutlined";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import styles from "./MyLifeCoaches.module.css";

interface StudentCoachAssignment {
  id: string;
  assignmentStatus: string;
  coach: {
    id: string;
    designation: string;
    shortBio: string;
    profileImage: string | null;
    specializations: string[];
    user: { name: string };
  };
  course: { id: string; title: string; slug: string } | null;
}

export default function MyLifeCoaches() {
  const [assignments, setAssignments] = useState<StudentCoachAssignment[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetch("/api/customer/coaches")
      .then((res) => (res.ok ? res.json() : { assignments: [] }))
      .then((data) => {
        if (active) {
          setAssignments(data.assignments || []);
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

  return (
    <section className={styles.section} aria-labelledby="my-coaches-heading">
      <div className={styles.headerRow}>
        <div className={styles.titleWrap}>
          <GroupsOutlinedIcon className={styles.headerIcon} />
          <h2 id="my-coaches-heading" className={styles.heading}>
            My Life Coaches
          </h2>
        </div>
      </div>

      {loading ? (
        <p className={styles.muted}>Loading your life coaches...</p>
      ) : assignments.length === 0 ? (
        <div className={styles.emptyBox}>
          <p>
            A Life Coach will be assigned to you by our admin team once you
            enroll in a guided program.
          </p>
        </div>
      ) : (
        <div className={styles.grid}>
          {assignments.map((a) => (
            <div key={a.id} className={styles.card}>
              <div className={styles.top}>
                <span className={styles.badge}>{a.assignmentStatus}</span>
                {a.course && (
                  <span className={styles.courseTag}>{a.course.title}</span>
                )}
              </div>
              <h3 className={styles.name}>{a.coach.user.name}</h3>
              <p className={styles.designation}>{a.coach.designation}</p>
              <p className={styles.bio}>{a.coach.shortBio}</p>
              <Link
                href={`/coaches/${a.coach.id}`}
                className={styles.profileLink}
              >
                <span>View Coach Profile</span>
                <ArrowForwardIcon fontSize="inherit" />
              </Link>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
