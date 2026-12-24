"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import CoachSidebar, {
  type CoachTab,
} from "@/components/coach/CoachSidebar";
import CoachHeader from "@/components/coach/CoachHeader";
import CoachOverview from "@/components/coach/sections/CoachOverview";
import CoachProfile from "@/components/coach/sections/CoachProfile";
import CoachAvailabilityManager from "@/components/coach/CoachAvailabilityManager";
import MessagingPanel from "@/components/common/MessagingPanel";
import styles from "./CoachDashboard.module.css";

interface CoachData {
  id: string;
  profileImage: string | null;
  designation: string;
  shortBio: string;
  biography: string;
  philosophy: string | null;
  qualifications: string | null;
  certifications: string | null;
  experienceYears: number;
  specializations: string[];
  languages: string[];
  user: { name: string; email: string; countryCode?: string | null; timezone?: string };
  courses: Array<{
    course: {
      id: string;
      title: string;
      slug: string;
      durationLabel: string;
      _count: { enrollments: number };
    };
  }>;
  assignments: Array<{
    id: string;
    assignmentStatus: string;
    startDate: string;
    notes: string | null;
    student: {
      id: string;
      name: string;
      email: string;
      dob?: string | null;
      gender?: string | null;
    };
    course: { id: string; title: string } | null;
  }>;
  sessionNotes: Array<{
    id: string;
    privateNotes: string;
    sessionSummary: string | null;
    createdAt: string;
    student: { id: string; name: string };
  }>;
}

interface StudentMeetingItem {
  id: string;
  startTime: string;
  durationMinutes: number;
  meetingStatus: string;
  googleMeetUrl: string | null;
  customer: { name: string; email: string } | null;
  sessionType: { name: string } | null;
  booking: {
    guestName: string;
    guestEmail: string;
    scheduledTime: string;
  } | null;
}

export default function CoachDashboardClient({ userName }: { userName: string }) {
  const router = useRouter();
  const [tab, setTab] = useState<CoachTab>("overview");
  const [coach, setCoach] = useState<CoachData | null>(null);
  const [studentMeetings, setStudentMeetings] = useState<StudentMeetingItem[]>([]);
  const [overview, setOverview] = useState({
    weeklySessions: [] as Array<{ label: string; value: number }>,
    monthlySessions: [] as Array<{ label: string; value: number }>,
    progressTrend: [] as Array<{ label: string; value: number }>,
    studentProgress: [] as Array<{ id: string; name: string; progress: number }>,
    schedule: [] as Array<{ id: string; student: string; course: string; time: string; mode: "video" | "in-person" }>,
    activity: [] as Array<{ id: string; text: string; time: string; kind: "student" | "course" | "note" }>,
    practiceLevels: Array.from({ length: 84 }, () => 0),
  });
  const [loading, setLoading] = useState(true);
  const [selectedStudentId, setSelectedStudentId] = useState("");
  const [noteText, setNoteText] = useState("");
  const [noteSummary, setNoteSummary] = useState("");

  const loadDashboard = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/coach/dashboard");
      if (res.ok) {
        const data = await res.json();
        setCoach(data.coach);
        setStudentMeetings(data.studentMeetings || []);
        if (data.overview) setOverview(data.overview);
        if (!selectedStudentId && data.coach?.assignments?.length > 0) {
          setSelectedStudentId(data.coach.assignments[0].student.id);
        }
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadDashboard();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudentId || !noteText) return;
    const res = await fetch("/api/coach/notes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        studentId: selectedStudentId,
        privateNotes: noteText,
        sessionSummary: noteSummary,
      }),
    });
    if (res.ok) {
      setNoteText("");
      setNoteSummary("");
      await loadDashboard();
    }
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
  };

  return (
    <div className={styles.layout}>
      <CoachSidebar
        activeTab={tab}
        onSelectTab={setTab}
        onLogout={handleLogout}
      />

      <div className={styles.contentWrap}>
        <CoachHeader
          activeTab={tab}
          userName={userName}
          designation={coach?.designation}
        />

        <main className={styles.main}>
          {tab === "messages" && <MessagingPanel role="LIFE_COACH" />}
          {loading ? (
            <p className={styles.muted}>Loading your dashboard...</p>
          ) : !coach ? (
            <p className={styles.muted}>Life Coach profile not found.</p>
          ) : (
            <>
              {tab === "overview" && (
                <CoachOverview
                  assignedStudentsCount={coach.assignments.length}
                  activeAssignmentsCount={
                    coach.assignments.filter(
                      (a) => a.assignmentStatus === "ACTIVE"
                    ).length
                  }
                  assignedCoursesCount={coach.courses.length}
                  notesCount={coach.sessionNotes.length}
                  weeklySessions={overview.weeklySessions}
                  monthlySessions={overview.monthlySessions}
                  progressTrend={overview.progressTrend}
                  studentProgress={overview.studentProgress}
                  schedule={overview.schedule}
                  activity={overview.activity}
                  practiceLevels={overview.practiceLevels}
                />
              )}

              {tab === "availability" && <CoachAvailabilityManager />}

              {(tab === "overview" || tab === "students") && (
                <section className={styles.panel}>
                  <h2>My Assigned Students</h2>
                  {coach.assignments.length === 0 ? (
                    <p className={styles.muted}>No students assigned yet.</p>
                  ) : (
                    <div className={styles.list}>
                      {coach.assignments.map((a) => (
                        <div key={a.id} className={styles.item}>
                          <div>
                            <strong>{a.student.name}</strong>
                            <span className={styles.subText}>
                              {a.student.email} •{" "}
                              {a.course?.title || "General Mentorship"}
                              {a.student.gender ? ` • ${a.student.gender}` : ""}
                              {a.student.dob
                                ? ` • DOB: ${new Date(
                                    a.student.dob
                                  ).toLocaleDateString()}`
                                : ""}
                            </span>
                          </div>
                          <span className={styles.badge}>
                            {a.assignmentStatus}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              )}

              {(tab === "overview" || tab === "courses") && (
                <section className={styles.panel}>
                  <h2>My Assigned Courses</h2>
                  {coach.courses.length === 0 ? (
                    <p className={styles.muted}>No courses assigned yet.</p>
                  ) : (
                    <div className={styles.list}>
                      {coach.courses.map(({ course }) => (
                        <div key={course.id} className={styles.item}>
                          <div>
                            <strong>{course.title}</strong>
                            <span className={styles.subText}>
                              {course.durationLabel} •{" "}
                              {course._count.enrollments} enrolled
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              )}

              {(tab === "overview" || tab === "students") && (
                <section className={styles.panel}>
                  <h2>Student Sessions &amp; Google Meet Links</h2>
                  {studentMeetings.length === 0 ? (
                    <p className={styles.muted}>
                      No upcoming Google Meet sessions for your assigned students.
                    </p>
                  ) : (
                    <div className={styles.list}>
                      {studentMeetings.map((m) => (
                        <div key={m.id} className={styles.item}>
                          <div>
                            <strong>
                              {m.customer?.name ||
                                m.booking?.guestName ||
                                "Student"}{" "}
                              — {m.sessionType?.name || "Guided Session"}
                            </strong>
                            <span className={styles.subText}>
                              {new Date(m.startTime).toLocaleDateString()}{" "}
                              {m.booking?.scheduledTime
                                ? `at ${m.booking.scheduledTime}`
                                : ""}{" "}
                              ({m.durationMinutes} min) • {m.meetingStatus}
                            </span>
                          </div>
                          {m.googleMeetUrl && (
                            <a
                              href={m.googleMeetUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className={styles.primaryBtn}
                            >
                              Join Google Meet
                            </a>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              )}

              {tab === "notes" && (
                <section className={styles.panel}>
                  <h2>Private Coach-Only Session Notes</h2>
                  <form onSubmit={handleAddNote} className={styles.noteForm}>
                    <select
                      value={selectedStudentId}
                      onChange={(e) => setSelectedStudentId(e.target.value)}
                      required
                      className={styles.input}
                    >
                      <option value="">Select Student</option>
                      {coach.assignments.map((a) => (
                        <option key={a.id} value={a.student.id}>
                          {a.student.name}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      placeholder="Session Summary (optional)"
                      value={noteSummary}
                      onChange={(e) => setNoteSummary(e.target.value)}
                      className={styles.input}
                    />
                    <textarea
                      placeholder="Private observations & notes (visible only to you)"
                      value={noteText}
                      onChange={(e) => setNoteText(e.target.value)}
                      required
                      rows={3}
                      className={styles.input}
                    />
                    <button type="submit" className={styles.primaryBtn}>
                      Save Private Note
                    </button>
                  </form>

                  <div className={styles.list}>
                    {coach.sessionNotes.map((n) => (
                      <div key={n.id} className={styles.item}>
                        <div>
                          <strong>{n.student.name}</strong>
                          {n.sessionSummary && (
                            <span className={styles.subText}>
                              {n.sessionSummary}
                            </span>
                          )}
                          <p className={styles.noteBody}>{n.privateNotes}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {tab === "profile" && (
                <CoachProfile
                  initialName={coach.user.name}
                  initialProfileImage={coach.profileImage}
                  initialShortBio={coach.shortBio}
                  initialBiography={coach.biography}
                  initialSpecializations={coach.specializations}
                  initialLanguages={coach.languages}
                  initialPhilosophy={coach.philosophy}
                  initialQualifications={coach.qualifications}
                  initialCertifications={coach.certifications}
                  initialCountry={coach.user.countryCode || null}
                  initialTimezone={coach.user.timezone || ""}
                  onSaved={loadDashboard}
                />
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}
