"use client";

import React, { useEffect, useState } from "react";
import GroupsOutlinedIcon from "@mui/icons-material/GroupsOutlined";
import AddIcon from "@mui/icons-material/Add";
import CoachAssignmentManagement from "./CoachAssignmentManagement";
import CountryTimezoneSelector from "@/components/timezone/CountryTimezoneSelector";
import { getCountryOptions, getTimezoneOptions } from "@/lib/country-timezone";
import styles from "./LifeCoachManagement.module.css";

interface CoachRow {
  id: string;
  designation: string;
  shortBio: string;
  experienceYears: number;
  status: "ACTIVE" | "INACTIVE";
  user: { id: string; name: string; email: string; phone: string | null; countryCode: string | null; timezone: string };
  courses: Array<{ course: { id: string; title: string } }>;
  assignments: Array<{ id: string }>;
}

interface CourseOption {
  id: string;
  title: string;
}

interface StudentOption {
  id: string;
  name: string;
  email: string;
  countryCode: string | null;
  timezone: string;
}

interface AssignmentRow {
  id: string;
  assignmentStatus: string;
  startDate: string;
  notes: string | null;
  coach: { id: string; user: { name: string } };
  student: { id: string; name: string; email: string };
  course: { id: string; title: string } | null;
}

export default function LifeCoachManagement() {
  const [coaches, setCoaches] = useState<CoachRow[]>([]);
  const [courses, setCourses] = useState<CourseOption[]>([]);
  const [students, setStudents] = useState<StudentOption[]>([]);
  const [assignments, setAssignments] = useState<AssignmentRow[]>([]);
  const [analytics, setAnalytics] = useState({
    totalCoaches: 0,
    activeCoaches: 0,
    totalAssignedStudents: 0,
    totalActiveAssignments: 0,
    studentsWithoutCoach: 0,
    completedAssignments: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Add Coach form
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [countryCode, setCountryCode] = useState("");
  const [timezone, setTimezone] = useState("");
  const [password, setPassword] = useState("");
  const [designation, setDesignation] = useState("");
  const [shortBio, setShortBio] = useState("");
  const [biography, setBiography] = useState("");
  const [experienceYears, setExperienceYears] = useState(3);
  const [specializationsText, setSpecializationsText] = useState(
    "Meditation & Mindfulness, Breathwork"
  );
  const [selectedCourseIds, setSelectedCourseIds] = useState<string[]>([]);
  const [availabilityDays, setAvailabilityDays] = useState<number[]>([]);
  const [availabilityStart, setAvailabilityStart] = useState("09:00");
  const [availabilityEnd, setAvailabilityEnd] = useState("17:00");
  const [breakStart, setBreakStart] = useState("");
  const [breakEnd, setBreakEnd] = useState("");
  const [sessionMinutes, setSessionMinutes] = useState(60);
  const [maxSessionsPerDay, setMaxSessionsPerDay] = useState(6);
  const [coachCountryFilter, setCoachCountryFilter] = useState("");
  const [coachTimezoneFilter, setCoachTimezoneFilter] = useState("");
  const [studentCountryFilter, setStudentCountryFilter] = useState("");

  // Assign Student form
  const [assignCoachId, setAssignCoachId] = useState("");
  const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>([]);
  const [assignCourseId, setAssignCourseId] = useState("");
  const [assignNotes, setAssignNotes] = useState("");

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/coaches");
      if (res.ok) {
        const data = await res.json();
        setCoaches(data.coaches || []);
        setCourses(data.courses || []);
        setStudents(data.students || []);
        setAssignments(data.assignments || []);
        setAnalytics(data.analytics || analytics);
        if (!assignCoachId && data.coaches?.length > 0) {
          setAssignCoachId(data.coaches[0].id);
        }
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleCreateCoach = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const res = await fetch("/api/admin/coaches", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        email,
        phone,
        countryCode,
        timezone,
        password,
        designation,
        shortBio,
        biography,
        experienceYears,
        specializations: specializationsText
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        courseIds: selectedCourseIds,
        availability: {
          days: availabilityDays,
          startLocal: availabilityStart,
          endLocal: availabilityEnd,
          breakStartLocal: breakStart || null,
          breakEndLocal: breakEnd || null,
          sessionMinutes,
          maxSessionsPerDay,
        },
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Failed to create life coach.");
      return;
    }
    setName("");
    setEmail("");
    setPhone("");
    setCountryCode("");
    setTimezone("");
    setPassword("");
    setDesignation("");
    setShortBio("");
    setBiography("");
    setSelectedCourseIds([]);
    setAvailabilityDays([]);
    await loadData();
  };

  const countryOptions = getCountryOptions();
  const coachTimezones = coachCountryFilter ? getTimezoneOptions(coachCountryFilter) : [];
  const filteredCoaches = coaches.filter((coach) =>
    (!coachCountryFilter || coach.user.countryCode === coachCountryFilter) &&
    (!coachTimezoneFilter || coach.user.timezone === coachTimezoneFilter)
  );
  const filteredStudents = students.filter((student) =>
    !studentCountryFilter || student.countryCode === studentCountryFilter
  );

  const handleToggleStatus = async (coach: CoachRow) => {
    await fetch(`/api/admin/coaches/${coach.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        status: coach.status === "ACTIVE" ? "INACTIVE" : "ACTIVE",
      }),
    });
    await loadData();
  };

  const handleAssignStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (selectedStudentIds.length === 0) {
      setError("Please select at least one student.");
      return;
    }
    const res = await fetch("/api/admin/coaches/assignments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        coachId: assignCoachId,
        studentIds: selectedStudentIds,
        courseId: assignCourseId || null,
        notes: assignNotes,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Failed to assign students.");
      return;
    }
    setSelectedStudentIds([]);
    setAssignNotes("");
    await loadData();
  };

  const handleUpdateAssignmentStatus = async (
    assignmentId: string,
    assignmentStatus: string
  ) => {
    await fetch("/api/admin/coaches/assignments", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ assignmentId, assignmentStatus }),
    });
    await loadData();
  };

  return (
    <section
      className={styles.section}
      aria-labelledby="life-coach-mgmt-heading"
    >
      <div className={styles.headerRow}>
        <div className={styles.titleWrap}>
          <GroupsOutlinedIcon className={styles.headerIcon} />
          <h2 id="life-coach-mgmt-heading" className={styles.heading}>
            Life Coach Management
          </h2>
        </div>

        <div className={styles.statsRow}>
          <span className={styles.statPill}>
            Coaches: <strong>{analytics.totalCoaches}</strong> (
            {analytics.activeCoaches} active)
          </span>
          <span className={styles.statPill}>
            Assigned Students:{" "}
            <strong>{analytics.totalAssignedStudents}</strong>
          </span>
          <span className={styles.statPill}>
            Unassigned: <strong>{analytics.studentsWithoutCoach}</strong>
          </span>
        </div>
      </div>

      {error && <p className={styles.errorBox}>{error}</p>}

      {loading ? (
        <p className={styles.muted}>Loading life coach data...</p>
      ) : (
        <div className={styles.grid}>
          {/* Add Life Coach */}
          <form onSubmit={handleCreateCoach} className={styles.panel}>
            <h3 className={styles.panelTitle}>Add Life Coach</h3>
            <input
              type="text"
              placeholder="Full Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className={styles.input}
            />
            <input
              type="email"
              placeholder="Email Address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className={styles.input}
            />
            <input type="tel" placeholder="Phone number" value={phone} onChange={(e) => setPhone(e.target.value)} required className={styles.input} />
            <CountryTimezoneSelector
              countryCode={countryCode}
              timezone={timezone}
              required
              onChange={(country, zone) => { setCountryCode(country); setTimezone(zone); }}
            />
            <input
              type="password"
              placeholder="Initial Login Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className={styles.input}
            />
            <input
              type="text"
              placeholder="Designation (e.g. Senior Mindfulness Coach)"
              value={designation}
              onChange={(e) => setDesignation(e.target.value)}
              required
              className={styles.input}
            />
            <label className={styles.subLabel}>
              Years of Experience
              <input
                type="number"
                min={0}
                placeholder="Years of Experience (e.g. 5)"
                value={experienceYears}
                onChange={(e) => setExperienceYears(Number(e.target.value))}
                className={styles.input}
              />
            </label>
            <label className={styles.subLabel}>
              Specializations (comma-separated)
              <input
                type="text"
                placeholder="Specializations (comma-separated)"
                value={specializationsText}
                onChange={(e) => setSpecializationsText(e.target.value)}
                className={styles.input}
              />
            </label>
            <fieldset className={styles.courseCheckboxes}>
              <legend className={styles.subLabel}>Weekly availability (coach local time)</legend>
              <div className={styles.checkboxList}>
                {["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"].map((day, index) => (
                  <label key={day} className={styles.checkboxLabel}>
                    <input type="checkbox" checked={availabilityDays.includes(index)} onChange={(event) => setAvailabilityDays((current) => event.target.checked ? [...current, index].sort() : current.filter((item) => item !== index))} />
                    <span>{day}</span>
                  </label>
                ))}
              </div>
              <div className={styles.availabilityFields}>
                <label className={styles.subLabel}>Start<input type="time" value={availabilityStart} onChange={(e) => setAvailabilityStart(e.target.value)} className={styles.input} required /></label>
                <label className={styles.subLabel}>End<input type="time" value={availabilityEnd} onChange={(e) => setAvailabilityEnd(e.target.value)} className={styles.input} required /></label>
                <label className={styles.subLabel}>Break starts<input type="time" value={breakStart} onChange={(e) => setBreakStart(e.target.value)} className={styles.input} /></label>
                <label className={styles.subLabel}>Break ends<input type="time" value={breakEnd} onChange={(e) => setBreakEnd(e.target.value)} className={styles.input} /></label>
                <label className={styles.subLabel}>Session minutes<input type="number" min={15} max={240} step={15} value={sessionMinutes} onChange={(e) => setSessionMinutes(Number(e.target.value))} className={styles.input} /></label>
                <label className={styles.subLabel}>Max sessions/day<input type="number" min={1} max={24} value={maxSessionsPerDay} onChange={(e) => setMaxSessionsPerDay(Number(e.target.value))} className={styles.input} /></label>
              </div>
            </fieldset>
            <input
              type="text"
              placeholder="Short Introduction"
              value={shortBio}
              onChange={(e) => setShortBio(e.target.value)}
              required
              className={styles.input}
            />
            <textarea
              placeholder="Detailed Biography"
              value={biography}
              onChange={(e) => setBiography(e.target.value)}
              required
              rows={3}
              className={styles.input}
            />
            <div className={styles.courseCheckboxes}>
              <span className={styles.subLabel}>Assign Courses:</span>
              {courses.map((c) => (
                <label key={c.id} className={styles.checkboxLabel}>
                  <input
                    type="checkbox"
                    checked={selectedCourseIds.includes(c.id)}
                    onChange={(e) => {
                      if (e.target.checked) {
                        setSelectedCourseIds([...selectedCourseIds, c.id]);
                      } else {
                        setSelectedCourseIds(
                          selectedCourseIds.filter((id) => id !== c.id)
                        );
                      }
                    }}
                  />
                  <span>{c.title}</span>
                </label>
              ))}
            </div>
            <button type="submit" className={styles.primaryBtn}>
              <AddIcon fontSize="small" />
              <span>Create Life Coach</span>
            </button>
          </form>

          {/* Assign Student to Coach */}
          <div className={styles.panel}>
            <form onSubmit={handleAssignStudent} className={styles.subForm}>
              <h3 className={styles.panelTitle}>Assign Student to Coach</h3>
              <select
                value={assignCoachId}
                onChange={(e) => setAssignCoachId(e.target.value)}
                required
                className={styles.input}
              >
                <option value="">Select Life Coach</option>
                {coaches.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.user.name} ({c.designation})
                  </option>
                ))}
              </select>
              <div className={styles.courseCheckboxes}>
                <span className={styles.subLabel}>
                  Select Students ({selectedStudentIds.length} selected):
                </span>
                <select value={studentCountryFilter} onChange={(e) => setStudentCountryFilter(e.target.value)} className={styles.input} aria-label="Filter students by country">
                  <option value="">All countries</option>
                  {countryOptions.map((country) => <option key={country.code} value={country.code}>{country.flag} {country.name}</option>)}
                </select>
                {filteredStudents.map((s) => (
                  <label key={s.id} className={styles.checkboxLabel}>
                    <input
                      type="checkbox"
                      checked={selectedStudentIds.includes(s.id)}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setSelectedStudentIds([...selectedStudentIds, s.id]);
                        } else {
                          setSelectedStudentIds(
                            selectedStudentIds.filter((id) => id !== s.id)
                          );
                        }
                      }}
                    />
                    <span>
                      {s.name} ({s.email})
                    </span>
                  </label>
                ))}
              </div>
              <select
                value={assignCourseId}
                onChange={(e) => setAssignCourseId(e.target.value)}
                className={styles.input}
              >
                <option value="">General Mentorship (Optional Course)</option>
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </select>
              <input
                type="text"
                placeholder="Assignment notes (optional)"
                value={assignNotes}
                onChange={(e) => setAssignNotes(e.target.value)}
                className={styles.input}
              />
              <button type="submit" className={styles.primaryBtn}>
                Assign Student
              </button>
            </form>

            <div className={styles.listSection}>
              <h3 className={styles.panelTitle}>All Life Coaches</h3>
              <div className={styles.availabilityFields}>
                <select value={coachCountryFilter} onChange={(e) => { setCoachCountryFilter(e.target.value); setCoachTimezoneFilter(""); }} className={styles.input} aria-label="Filter coaches by country">
                  <option value="">All countries</option>
                  {countryOptions.map((country) => <option key={country.code} value={country.code}>{country.flag} {country.name}</option>)}
                </select>
                <select value={coachTimezoneFilter} onChange={(e) => setCoachTimezoneFilter(e.target.value)} className={styles.input} aria-label="Filter coaches by time zone" disabled={!coachCountryFilter}>
                  <option value="">All time zones</option>
                  {coachTimezones.map((zone) => <option key={zone.value} value={zone.value}>{zone.label} ({zone.value})</option>)}
                </select>
              </div>
              {filteredCoaches.map((c) => (
                <div key={c.id} className={styles.coachRow}>
                  <div>
                    <strong>{c.user.name}</strong>
                    <span className={styles.subText}>
                      {c.designation} • {c.user.countryCode || "Location incomplete"} • {c.user.timezone} • {c.courses.length} courses •{" "}
                      {c.assignments.length} assignments
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleToggleStatus(c)}
                    className={styles.statusBtn}
                  >
                    {c.status}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Student-Coach Assignments Table */}
      {assignments.length > 0 && (
        <div className={styles.tableWrap}>
          <h3 className={styles.panelTitle}>Student–Coach Assignments</h3>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Student</th>
                <th>Life Coach</th>
                <th>Course</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {assignments.map((a) => (
                <tr key={a.id}>
                  <td>
                    <strong>{a.student.name}</strong>
                    <span className={styles.subText}>{a.student.email}</span>
                  </td>
                  <td>{a.coach.user.name}</td>
                  <td>{a.course?.title || "General Mentorship"}</td>
                  <td>
                    <select
                      value={a.assignmentStatus}
                      onChange={(e) =>
                        handleUpdateAssignmentStatus(a.id, e.target.value)
                      }
                      className={styles.input}
                    >
                      <option value="ACTIVE">ACTIVE</option>
                      <option value="COMPLETED">COMPLETED</option>
                      <option value="PAUSED">PAUSED</option>
                      <option value="CANCELLED">CANCELLED</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <CoachAssignmentManagement />
    </section>
  );
}
