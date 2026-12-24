"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight, Award, Heart, Languages, Leaf, MessageCircle,
  Pause, Play, RotateCcw, Search, Users, Wind,
} from "lucide-react";
import styles from "./MyLifeCoaches.module.css";

interface Assignment {
  assignmentStatus: string;
  coach: { id: string };
  course: { title: string } | null;
}

interface Coach {
  id: string;
  designation: string;
  shortBio: string;
  profileImage: string | null;
  specializations: string[];
  languages: string[];
  experienceYears: number;
  user: { name: string; email: string };
}

type View = "all" | "assigned" | "saved";
type Sort = "recommended" | "experience" | "name";

const SAVED_KEY = "saved-life-coaches";
const VIEWS: { id: View; label: string }[] = [
  { id: "all", label: "All" },
  { id: "assigned", label: "My coaches" },
  { id: "saved", label: "Saved" },
];

const readSaved = (): string[] => {
  try {
    const value = JSON.parse(localStorage.getItem(SAVED_KEY) ?? "[]");
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
};

const unique = (values: string[]) => [...new Set(values)].sort();

export default function MyLifeCoaches({ onChat }: { onChat: (email: string) => void }) {
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [coaches, setCoaches] = useState<Coach[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [attempt, setAttempt] = useState(0);
  const [saved, setSaved] = useState<string[]>([]);
  const [view, setView] = useState<View>("all");
  const [query, setQuery] = useState("");
  const [language, setLanguage] = useState("");
  const [topic, setTopic] = useState("");
  const [sort, setSort] = useState<Sort>("recommended");
  const [breathing, setBreathing] = useState(false);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/customer/coaches", { signal: controller.signal })
      .then((res) => {
        if (!res.ok) throw new Error("Request failed");
        return res.json();
      })
      .then((data) => {
        setAssignments(data.assignments ?? []);
        setCoaches(data.coaches ?? []);
        setSaved(readSaved());
        setStatus("ready");
      })
      .catch(() => {
        if (!controller.signal.aborted) setStatus("error");
      });
    return () => controller.abort();
  }, [attempt]);

  const assigned = new Map(
    assignments
      .filter((item) => item.assignmentStatus === "ACTIVE")
      .map((item) => [item.coach.id, item])
  );

  const languages = unique(coaches.flatMap((coach) => coach.languages));
  const topics = unique(coaches.flatMap((coach) => coach.specializations));
  const term = query.trim().toLowerCase();

  const visible = coaches
    .filter((coach) =>
      (view !== "assigned" || assigned.has(coach.id)) &&
      (view !== "saved" || saved.includes(coach.id)) &&
      (!language || coach.languages.includes(language)) &&
      (!topic || coach.specializations.includes(topic)) &&
      [coach.user.name, coach.designation, ...coach.specializations]
        .join(" ").toLowerCase().includes(term)
    )
    .sort((a, b) => {
      if (sort === "experience") return b.experienceYears - a.experienceYears;
      if (sort === "name") return a.user.name.localeCompare(b.user.name);
      return Number(assigned.has(b.id)) - Number(assigned.has(a.id));
    });

  const toggleSaved = (id: string) => {
    const next = saved.includes(id) ? saved.filter((item) => item !== id) : [...saved, id];
    setSaved(next);
    try {
      localStorage.setItem(SAVED_KEY, JSON.stringify(next));
    } catch {
      /* Storage can be blocked; saving then lasts for this visit only. */
    }
  };

  const resetFilters = () => {
    setView("all");
    setQuery("");
    setLanguage("");
    setTopic("");
  };

  const retry = () => {
    setStatus("loading");
    setAttempt((count) => count + 1);
  };

  return (
    <section
      className={`${styles.section} ${paused ? styles.paused : ""}`}
      aria-labelledby="life-coaches-heading"
    >
      <Sky />

      <div className={styles.content}>
        <header className={styles.header}>
          <div className={styles.titleWrap}>
            <span className={styles.headerIcon}><Leaf aria-hidden="true" /></span>
            <div>
              <h2 id="life-coaches-heading" className={styles.heading}>Life Coaches</h2>
              <p className={styles.intro}>Find your guide, breathe, and begin your journey inward.</p>
            </div>
          </div>
          <div className={styles.headerActions}>
            <button
              type="button"
              className={styles.pill}
              aria-expanded={breathing}
              onClick={() => setBreathing(!breathing)}
            >
              <Wind size={16} aria-hidden="true" /> {breathing ? "Close breathing" : "Take a breath"}
            </button>
            <button type="button" className={styles.pill} aria-pressed={paused} onClick={() => setPaused(!paused)}>
              {paused ? <Play size={16} aria-hidden="true" /> : <Pause size={16} aria-hidden="true" />}
              {paused ? "Play motion" : "Pause motion"}
            </button>
          </div>
        </header>

        {breathing && (
          <div className={styles.breathBox}>
            <div className={styles.breathCircle} aria-hidden="true"><Wind /></div>
            <p className={styles.breathText}>
              <span>Breathe in</span><span>Hold gently</span><span>Breathe out</span>
            </p>
          </div>
        )}

        {status === "loading" && (
          <div className={styles.grid} role="status" aria-label="Loading life coaches">
            {[0, 1, 2].map((item) => <div key={item} className={styles.skeleton} />)}
          </div>
        )}

        {status === "error" && (
          <div className={styles.emptyBox} role="alert">
            <p>We couldn&apos;t load the coaches.</p>
            <button type="button" className={styles.pill} onClick={retry}>
              <RotateCcw size={16} aria-hidden="true" /> Try again
            </button>
          </div>
        )}

        {status === "ready" && coaches.length === 0 && (
          <div className={styles.emptyBox}><p>No active Life Coaches are currently available.</p></div>
        )}

        {status === "ready" && coaches.length > 0 && (
          <>
            <div className={styles.toolbar}>
              <div className={styles.tabs} role="group" aria-label="Show coaches">
                {VIEWS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className={styles.tab}
                    aria-pressed={view === item.id}
                    onClick={() => setView(item.id)}
                  >
                    {item.label}
                    <span className={styles.count}>
                      {item.id === "all" ? coaches.length
                        : coaches.filter((c) => (item.id === "assigned" ? assigned.has(c.id) : saved.includes(c.id))).length}
                    </span>
                  </button>
                ))}
              </div>
              <label className={styles.search}>
                <Search size={16} aria-hidden="true" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search name or specialty"
                  aria-label="Search coaches"
                />
              </label>
              <select className={styles.select} value={language} onChange={(e) => setLanguage(e.target.value)} aria-label="Filter by language">
                <option value="">All languages</option>
                {languages.map((item) => <option key={item}>{item}</option>)}
              </select>
              <select className={styles.select} value={sort} onChange={(e) => setSort(e.target.value as Sort)} aria-label="Sort coaches">
                <option value="recommended">Recommended</option>
                <option value="experience">Most experienced</option>
                <option value="name">Name A–Z</option>
              </select>
            </div>

            {topics.length > 0 && (
              <div className={styles.topics} role="group" aria-label="Filter by specialty">
                {topics.map((item) => (
                  <button
                    key={item}
                    type="button"
                    className={styles.topic}
                    aria-pressed={topic === item}
                    onClick={() => setTopic(topic === item ? "" : item)}
                  >
                    {item}
                  </button>
                ))}
              </div>
            )}

            {visible.length === 0 ? (
              <div className={styles.emptyBox}>
                <p>No coaches match your choices.</p>
                <button type="button" className={styles.pill} onClick={resetFilters}>
                  <RotateCcw size={16} aria-hidden="true" /> Clear filters
                </button>
              </div>
            ) : (
              <div className={styles.grid}>
                {visible.map((coach) => (
                  <CoachCard
                    key={coach.id}
                    coach={coach}
                    assignment={assigned.get(coach.id)}
                    isSaved={saved.includes(coach.id)}
                    onSave={() => toggleSaved(coach.id)}
                    onChat={() => onChat(coach.user.email)}
                  />
                ))}
              </div>
            )}
          </>
        )}
      </div>

      <Meadow />
    </section>
  );
}

function CoachCard({ coach, assignment, isSaved, onSave, onChat }: {
  coach: Coach;
  assignment?: Assignment;
  isSaved: boolean;
  onSave: () => void;
  onChat: () => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const { name } = coach.user;

  return (
    <article className={`${styles.card} ${assignment ? styles.assigned : ""}`}>
      <div className={styles.cardTop}>
        <span className={styles.badge}>{assignment ? "Assigned coach" : "Available coach"}</span>
        <button
          type="button"
          className={styles.saveButton}
          aria-pressed={isSaved}
          aria-label={`Save ${name}`}
          onClick={onSave}
        >
          <Heart size={18} aria-hidden="true" />
        </button>
      </div>

      <div className={styles.avatar}>
        {coach.profileImage ? (
          <Image src={coach.profileImage} alt={name} width={88} height={88} />
        ) : (
          <span aria-hidden="true">{name.charAt(0).toUpperCase()}</span>
        )}
      </div>

      <h3 className={styles.name}>{name}</h3>
      <p className={styles.designation}>{coach.designation}</p>
      {assignment?.course && <p className={styles.course}>{assignment.course.title}</p>}

      <div className={styles.meta}>
        <span><Award size={14} aria-hidden="true" /> {coach.experienceYears} {coach.experienceYears === 1 ? "year" : "years"}</span>
        {coach.languages.length > 0 && (
          <span><Languages size={14} aria-hidden="true" /> {coach.languages.join(", ")}</span>
        )}
      </div>

      <p className={expanded ? styles.bio : `${styles.bio} ${styles.clamped}`}>{coach.shortBio}</p>
      {coach.shortBio.length > 110 && (
        <button type="button" className={styles.more} aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
          {expanded ? "Show less" : "Read more"}
        </button>
      )}

      <div className={styles.specializations}>
        {coach.specializations.slice(0, expanded ? undefined : 4).map((item) => <span key={item}>{item}</span>)}
        {!expanded && coach.specializations.length > 4 && <span>+{coach.specializations.length - 4}</span>}
      </div>

      <div className={styles.actions}>
        <button type="button" className={styles.chatButton} onClick={onChat}>
          <MessageCircle size={16} aria-hidden="true" /> Chat now
        </button>
        <Link href={`/coaches/${coach.id}`} className={styles.profileLink}>
          View Profile <ArrowRight size={16} aria-hidden="true" />
        </Link>
      </div>
    </article>
  );
}

/* ---------- Scenery: decorative only, coloured from the CSS module ---------- */

function Sky() {
  return (
    <div className={styles.sky} aria-hidden="true">
      <svg className={styles.sun} viewBox="0 0 100 100">
        <circle className={styles.sunGlow} cx="50" cy="50" r="46" />
        <circle className={styles.sunCore} cx="50" cy="50" r="26" />
      </svg>

      {[styles.cloudOne, styles.cloudTwo].map((position) => (
        <svg key={position} className={`${styles.cloud} ${position}`} viewBox="0 0 160 70">
          <path className={styles.cloudShape} d="M30 62C8 62 6 34 30 34C30 14 62 6 74 26C88 10 122 18 120 40C148 34 156 62 130 62Z" />
        </svg>
      ))}

      {[styles.birdOne, styles.birdTwo, styles.birdThree].map((position) => (
        <svg key={position} className={`${styles.bird} ${position}`} viewBox="0 0 80 50">
          <path className={`${styles.wing} ${styles.farWing}`} d="M42 27C40 14 48 5 62 2C56 12 56 21 50 29Z" />
          <path className={styles.birdBody} d="M4 34L20 27C28 21 44 22 54 25C57 18 68 18 69 26L78 29L68 31C62 40 36 41 22 33L8 40L13 33Z" />
          <path className={styles.wing} d="M34 28C24 16 22 7 27 1C34 11 46 17 48 28Z" />
          <circle className={styles.eyeLight} cx="64" cy="25" r="1.4" />
        </svg>
      ))}

      {[styles.butterflyOne, styles.butterflyTwo].map((position) => (
        <svg key={position} className={`${styles.butterfly} ${position}`} viewBox="0 0 60 50">
          <g className={styles.flutter}>
            <path className={styles.wingUpper} d="M29 24C20 2 2 2 4 15C5 26 18 28 29 26ZM31 24C40 2 58 2 56 15C55 26 42 28 31 26Z" />
            <path className={styles.wingLower} d="M29 27C14 27 8 38 16 43C23 47 28 37 29 27ZM31 27C46 27 52 38 44 43C37 47 32 37 31 27Z" />
            <path className={styles.wingSpot} d="M10 13a4 4 0 1 0 8 0a4 4 0 1 0-8 0M42 13a4 4 0 1 0 8 0a4 4 0 1 0-8 0" />
          </g>
          <ellipse className={styles.fillTrunk} cx="30" cy="28" rx="2.2" ry="12" />
          <path className={styles.feeler} d="M29 17Q26 8 21 7M31 17Q34 8 39 7" />
        </svg>
      ))}
    </div>
  );
}

function Meadow() {
  return (
    <div className={styles.meadow} aria-hidden="true">
      <svg className={styles.hills} viewBox="0 0 1200 220" preserveAspectRatio="none">
        <path className={styles.hillFar} d="M0 110C180 20 340 50 520 108S900 30 1200 80V220H0Z" />
        <path className={styles.hillNear} d="M0 150C220 90 420 180 650 140S1010 100 1200 145V220H0Z" />
        <path className={styles.river} d="M0 180C200 166 350 196 600 180S1000 166 1200 182V220H0Z" />
        <path className={styles.ripple} d="M0 196Q50 188 100 196T200 196T300 196T400 196T500 196T600 196T700 196T800 196T900 196T1000 196T1100 196T1200 196" />
      </svg>

      <div className={styles.animals}>
        {/* Deer, grazing */}
        <svg className={`${styles.animal} ${styles.deer}`} viewBox="0 0 150 140">
          <path className={styles.legFar} d="M48 82L42 132M102 82L108 132" />
          <ellipse className={styles.fillTrunk} cx="74" cy="76" rx="42" ry="22" />
          <path className={styles.legNear} d="M58 88L60 134M92 88L90 134" />
          <path className={styles.fillFoam} d="M34 66Q22 58 28 78Q34 78 38 74Z" />
          <path className={styles.spots} d="M56 66h.1M68 62h.1M80 67h.1M64 74h.1M90 63h.1" />
          <g className={styles.deerHead}>
            <path className={styles.fillTrunk} d="M94 72L112 34L128 42L114 82Z" />
            <ellipse className={styles.fillTrunk} cx="124" cy="36" rx="18" ry="12" />
            <path className={styles.fillSkin} d="M110 30Q96 22 98 14Q112 16 116 28ZM132 36Q146 36 144 44Q136 48 128 45Z" />
            <path className={styles.antler} d="M118 26Q112 10 100 6M113 15L118 3M125 26Q132 12 144 9M132 15L130 3" />
            <circle className={styles.eye} cx="128" cy="33" r="2.4" />
            <circle className={styles.eye} cx="142" cy="40" r="2.6" />
          </g>
        </svg>

        {/* Rabbit, hopping */}
        <svg className={`${styles.animal} ${styles.rabbit}`} viewBox="0 0 90 90">
          <g className={styles.hop}>
            <g className={styles.ears}>
              <path className={styles.fur} d="M55 36C45 20 45 4 52 3C60 4 62 22 63 34ZM63 35C65 18 74 5 80 9C83 17 74 29 70 38Z" />
              <path className={styles.fillSkin} d="M56 31C50 19 50 10 53 9C57 12 59 22 60 31Z" />
            </g>
            <ellipse className={styles.fur} cx="38" cy="63" rx="26" ry="20" />
            <circle className={styles.fur} cx="64" cy="47" r="16" />
            <ellipse className={styles.fur} cx="34" cy="80" rx="20" ry="7" />
            <ellipse className={styles.fur} cx="63" cy="78" rx="7" ry="9" />
            <circle className={styles.fillFoam} cx="13" cy="61" r="9" />
            <circle className={styles.eye} cx="69" cy="44" r="2.6" />
            <circle className={styles.fillSkin} cx="79" cy="51" r="2.8" />
            <path className={styles.feeler} d="M75 53L88 51M75 55L87 60" />
          </g>
        </svg>

        {/* Meditator under a lotus */}
        <svg className={`${styles.animal} ${styles.meditator}`} viewBox="0 0 160 160">
          <circle className={styles.aura} cx="80" cy="78" r="62" />
          <path className={styles.rock} d="M14 156Q22 128 56 132H110Q142 130 148 156Z" />
          <g className={styles.breathe}>
            <path className={styles.hair} d="M58 46C54 8 106 8 102 46L108 70H52Z" />
            <circle className={styles.fillSkin} cx="80" cy="46" r="18" />
            <path className={styles.hair} d="M62 44Q64 24 80 26Q98 26 98 44Q84 40 78 32Q74 42 62 44Z" />
            <path className={styles.face} d="M70 47q4 3 8 0M84 47q4 3 8 0M74 55q6 4 12 0" />
            <path className={styles.robe} d="M60 68Q80 60 100 68L106 118H54Z" />
            <path className={styles.arm} d="M63 74Q42 94 40 116M97 74Q118 94 120 116" />
            <path className={styles.legs} d="M30 130Q34 108 80 114Q126 108 130 130Q112 144 80 136Q48 144 30 130Z" />
            <circle className={styles.fillSkin} cx="40" cy="118" r="6" />
            <circle className={styles.fillSkin} cx="120" cy="118" r="6" />
          </g>
        </svg>

        {/* Frog on a lily pad */}
        <svg className={`${styles.animal} ${styles.frog}`} viewBox="0 0 100 80">
          <ellipse className={styles.lilyPad} cx="50" cy="68" rx="46" ry="10" />
          <path className={styles.frogSkin} d="M20 66Q8 44 34 46Q28 22 40 22Q50 24 50 32Q50 24 60 22Q72 22 66 46Q92 44 80 66Q66 72 62 64H38Q34 72 20 66Z" />
          <ellipse className={styles.throat} cx="50" cy="55" rx="13" ry="8" />
          <circle className={styles.fillFoam} cx="39" cy="31" r="6" />
          <circle className={styles.fillFoam} cx="61" cy="31" r="6" />
          <g className={styles.blink}>
            <circle className={styles.eye} cx="39" cy="31" r="3" />
            <circle className={styles.eye} cx="61" cy="31" r="3" />
          </g>
          <path className={styles.feeler} d="M39 44Q50 50 61 44" />
        </svg>

        {/* Swan, gliding */}
        <svg className={`${styles.animal} ${styles.swan}`} viewBox="0 0 140 110">
          <path className={styles.swanBody} d="M8 66Q28 74 38 60Q56 46 84 62Q100 60 98 44C94 28 86 22 94 12C102 2 120 6 120 20Q116 26 110 22Q106 14 100 20C96 26 112 36 114 52C118 78 102 94 66 94C36 94 18 84 8 66Z" />
          <path className={styles.swanWing} d="M30 68Q56 50 90 68Q76 86 46 80L56 76L40 74L50 71Z" />
          <path className={styles.beak} d="M117 15L136 27L118 25Z" />
          <circle className={styles.eye} cx="112" cy="15" r="2" />
          <path className={styles.wake} d="M4 98Q22 90 40 98T76 98T112 98T136 98" />
        </svg>
      </div>

      {/* Fish, leaping */}
      <svg className={styles.fish} viewBox="0 0 70 40">
        <path className={styles.fishTail} d="M18 20L2 6Q8 20 2 34Z" />
        <path className={styles.fishBody} d="M14 20Q34 0 58 14Q68 20 58 26Q34 40 14 20Z" />
        <path className={styles.fishTail} d="M32 10Q40 0 48 10Z" />
        <circle className={styles.eye} cx="54" cy="18" r="2.2" />
      </svg>
    </div>
  );
}