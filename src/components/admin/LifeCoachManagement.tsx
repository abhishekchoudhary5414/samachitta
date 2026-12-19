"use client";

import React, { useCallback, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Award,
  BookOpen,
  CalendarCheck,
  CheckCircle2,
  ClipboardList,
  Globe2,
  Loader2,
  Plus,
  Search,
  SlidersHorizontal,
  Sparkles,
  UserCheck,
  Users,
  UserX,
  type LucideIcon,
} from "lucide-react";
import CoachAssignmentManagement from "./CoachAssignmentManagement";
import {
  Avatar,
  COACH_ROUTE,
  CoachFormDrawer,
  ErrorNotice,
  STATUS_FILTERS,
  Segmented,
  Toast,
  isWorkingToday,
  useCoachData,
  type StatusFilter,
} from "./LifeCoach/coach-shared";
import { getCountryOptions, getTimezoneOptions } from "@/lib/country-timezone";
import CoachProfile from "./LifeCoach/CoachProfile";
import styles from "./LifeCoach.module.css";

const MAX_TAGS = 3;

export default function LifeCoachManagement() {
  const { coaches, courses, assignments, analytics, loading, error, setError, reload } = useCoachData();

  const [showAdd, setShowAdd] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [selectedCoachId, setSelectedCoachId] = useState<string | null>(null);
  const [status, setStatus] = useState<StatusFilter>("ALL");
  const [showFilters, setShowFilters] = useState(false);
  const [country, setCountry] = useState("");
  const [timezone, setTimezone] = useState("");

  const countryOptions = useMemo(() => getCountryOptions(), []);
  const timezoneOptions = useMemo(() => (country ? getTimezoneOptions(country) : []), [country]);

  const activeByCoach = useMemo(() => {
    const counts = new Map<string, number>();
    assignments.forEach((a) => {
      if (a.assignmentStatus === "ACTIVE") counts.set(a.coach.id, (counts.get(a.coach.id) ?? 0) + 1);
    });
    return counts;
  }, [assignments]);

  const filteredCoaches = useMemo(() => {
    const query = search.trim().toLowerCase();
    return coaches.filter(
      (coach) =>
        (status === "ALL" || coach.status === status) &&
        (!country || coach.user.countryCode === country) &&
        (!timezone || coach.user.timezone === timezone) &&
        (!query ||
          coach.user.name.toLowerCase().includes(query) ||
          coach.user.email.toLowerCase().includes(query) ||
          coach.designation.toLowerCase().includes(query))
    );
  }, [coaches, search, status, country, timezone]);

  const closeAdd = useCallback(() => setShowAdd(false), []);
  const dismissNotice = useCallback(() => setNotice(null), []);

  const handleSaved = (message: string) => {
    setShowAdd(false);
    setNotice(message);
    void reload();
  };

  const stats: Array<{ icon: LucideIcon; label: string; value: number; hint?: string }> = [
    { icon: Users, label: "Life coaches", value: analytics.totalCoaches, hint: `${analytics.activeCoaches} active` },
    { icon: UserCheck, label: "Students with a coach", value: analytics.totalAssignedStudents },
    { icon: UserX, label: "Waiting for a coach", value: analytics.studentsWithoutCoach },
    { icon: ClipboardList, label: "Active assignments", value: analytics.totalActiveAssignments },
    { icon: CheckCircle2, label: "Completed", value: analytics.completedAssignments },
  ];

  if (selectedCoachId) {
    return (
      <CoachProfile
        coachId={selectedCoachId}
        onBack={() => setSelectedCoachId(null)}
      />
    );
  }

  return (
    <section className={styles.page} aria-labelledby="life-coach-mgmt-heading">
      <header className={styles.hero}>
        <div className={styles.heroText}>
          <span className={styles.eyebrow}>
            <Sparkles size={14} aria-hidden="true" />
            Mentor team
          </span>
          <h2 id="life-coach-mgmt-heading" className={styles.heading}>
            Life Coaches
          </h2>
          <p className={styles.subheading}>Match every student with the mentor who will guide their practice.</p>
        </div>
        <button type="button" className={styles.heroBtn} onClick={() => setShowAdd(true)}>
          <Plus size={16} aria-hidden="true" />
          <span>Add Life Coach</span>
        </button>
      </header>

      <div className={styles.stats}>
        {stats.map(({ icon: Icon, label, value, hint }) => (
          <div key={label} className={styles.stat}>
            <span className={styles.statIcon}>
              <Icon size={18} aria-hidden="true" />
            </span>
            <div>
              <strong className={styles.statValue}>{value}</strong>
              <span className={styles.statLabel}>
                {label}
                {hint && <em className={styles.statHint}> · {hint}</em>}
              </span>
            </div>
          </div>
        ))}
      </div>

      {error && !showAdd && <ErrorNotice message={error} onClose={() => setError(null)} />}

      {loading ? (
        <div className={styles.loading} role="status">
          <Loader2 size={20} className={styles.spin} aria-hidden="true" />
          <span>Loading life coach data...</span>
        </div>
      ) : (
        <>
          <div className={styles.toolbar}>
            <div className={styles.searchWrap}>
              <Search size={16} className={styles.searchIcon} aria-hidden="true" />
              <input
                type="search"
                placeholder="Search by name, email or designation"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className={`${styles.input} ${styles.searchInput}`}
                aria-label="Search coaches"
              />
            </div>
            <Segmented label="Filter by status" options={STATUS_FILTERS} value={status} onChange={setStatus} />
            <button
              type="button"
              className={styles.iconBtn}
              data-active={showFilters}
              aria-pressed={showFilters}
              aria-label="Toggle location filters"
              onClick={() => setShowFilters((current) => !current)}
            >
              <SlidersHorizontal size={18} aria-hidden="true" />
            </button>
          </div>

          {showFilters && (
            <div className={styles.filterRow}>
              <select
                value={country}
                onChange={(e) => {
                  setCountry(e.target.value);
                  setTimezone("");
                }}
                className={styles.input}
                aria-label="Filter coaches by country"
              >
                <option value="">All countries</option>
                {countryOptions.map((option) => (
                  <option key={option.code} value={option.code}>
                    {option.flag} {option.name}
                  </option>
                ))}
              </select>
              <select
                value={timezone}
                onChange={(e) => setTimezone(e.target.value)}
                className={styles.input}
                aria-label="Filter coaches by time zone"
                disabled={!country}
              >
                <option value="">All time zones</option>
                {timezoneOptions.map((zone) => (
                  <option key={zone.value} value={zone.value}>
                    {zone.label} ({zone.value})
                  </option>
                ))}
              </select>
            </div>
          )}

          {filteredCoaches.length === 0 ? (
            <div className={styles.empty}>
              <Users size={28} aria-hidden="true" />
              <p>{coaches.length === 0 ? "No life coaches yet." : "No coaches match your filters."}</p>
            </div>
          ) : (
            <ul className={styles.grid}>
              {filteredCoaches.map((coach) => {
                const tags = coach.specializations.slice(0, MAX_TAGS);
                const hiddenTags = coach.specializations.length - tags.length;
                if (selectedCoachId) {
    return (
      <CoachProfile
        coachId={selectedCoachId}
        onBack={() => setSelectedCoachId(null)}
      />
    );
  }

  return (
                  <li key={coach.id}>
                    <button
                      type="button"
                      onClick={() => setSelectedCoachId(coach.id)}
                      className={styles.card}
                      data-status={coach.status}
                      style={{ textAlign: "left", width: "100%", cursor: "pointer" }}
                    >
                      <div className={styles.cardTop}>
                        <Avatar name={coach.user.name} size="lg" />
                        <span className={styles.statusBadge} data-status={coach.status}>
                          {coach.status === "ACTIVE" ? "Active" : "Inactive"}
                        </span>
                      </div>

                      <div>
                        <h3 className={styles.cardName}>{coach.user.name}</h3>
                        <p className={styles.cardRole}>{coach.designation}</p>
                      </div>

                      {tags.length > 0 && (
                        <div className={styles.tagRow}>
                          {tags.map((tag) => (
                            <span key={tag} className={styles.tag}>
                              {tag}
                            </span>
                          ))}
                          {hiddenTags > 0 && <span className={styles.badge}>+{hiddenTags}</span>}
                        </div>
                      )}

                      <ul className={styles.cardMeta}>
                        <li>
                          <Award size={15} aria-hidden="true" />
                          <span>{coach.experienceYears} yrs</span>
                        </li>
                        <li>
                          <Users size={15} aria-hidden="true" />
                          <span>{activeByCoach.get(coach.id) ?? 0} students</span>
                        </li>
                        <li>
                          <BookOpen size={15} aria-hidden="true" />
                          <span>{coach.courses.length} courses</span>
                        </li>
                      </ul>

                      <div className={styles.cardFoot}>
                        <span className={styles.cardZone}>
                          <Globe2 size={14} aria-hidden="true" />
                          <span>{coach.user.timezone}</span>
                        </span>
                        {isWorkingToday(coach) && (
                          <span className={styles.todayBadge}>
                            <CalendarCheck size={14} aria-hidden="true" />
                            Works today
                          </span>
                        )}
                      </div>

                      <span className={styles.cardCta}>
                        View profile &amp; schedule
                        <ArrowUpRight size={16} aria-hidden="true" />
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}

      <CoachAssignmentManagement />

      {showAdd && <CoachFormDrawer courses={courses} onClose={closeAdd} onSaved={handleSaved} />}
      {notice && <Toast message={notice} onClose={dismissNotice} />}
    </section>
  );
}