"use client";

import { useState, useMemo, useRef } from "react";
import { Search, Play, Pause, Clock } from "lucide-react";
import styles from "./meditations.module.css";

interface MeditationItem {
  id: string;
  title: string;
  slug: string;
  category: string;
  description: string;
  durationMinutes: number;
  audioUrl: string;
}

export default function MeditationsClient({
  meditations,
}: {
  meditations: MeditationItem[];
}) {
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("ALL");
  const [playingId, setPlayingId] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const categories = useMemo(() => {
    const unique = Array.from(new Set(meditations.map((m) => m.category)));
    return ["ALL", ...unique];
  }, [meditations]);

  const filtered = useMemo(() => {
    return meditations.filter((m) => {
      const matchesSearch =
        m.title.toLowerCase().includes(search.toLowerCase()) ||
        m.description.toLowerCase().includes(search.toLowerCase());
      const matchesCat =
        selectedCategory === "ALL" || m.category === selectedCategory;
      return matchesSearch && matchesCat;
    });
  }, [meditations, search, selectedCategory]);

  const togglePlay = (item: MeditationItem) => {
    if (playingId === item.id) {
      audioRef.current?.pause();
      setPlayingId(null);
      return;
    }
    if (audioRef.current) {
      audioRef.current.pause();
    }
    const audio = new Audio(item.audioUrl);
    audioRef.current = audio;
    audio.play().catch(() => {});
    audio.onended = () => setPlayingId(null);
    setPlayingId(item.id);
  };

  return (
    <>
      <section className={styles.hero}>
        <div className="container">
          <span className="sectionEyebrow">Audio Sanctuary</span>
          <h1 className={styles.title}>Guided Meditations</h1>
          <p className={styles.subtitle}>
            Press play anytime you need grounding, clarity, or a quiet reset.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className={styles.controls}>
            <div className={styles.searchWrap}>
              <Search size={18} className={styles.searchIcon} aria-hidden="true" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search meditations..."
                aria-label="Search meditations"
                className={styles.searchInput}
              />
            </div>

            <div className={styles.pills}>
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={
                    selectedCategory === cat ? styles.pillActive : styles.pill
                  }
                >
                  {cat === "ALL" ? "All Categories" : cat}
                </button>
              ))}
            </div>
          </div>

          <div className={styles.grid}>
            {filtered.map((item) => {
              const isPlaying = playingId === item.id;
              return (
                <article key={item.id} className={styles.card}>
                  <div className={styles.topRow}>
                    <span className={styles.cat}>{item.category}</span>
                    <span className={styles.dur}>
                      <Clock size={14} aria-hidden="true" />
                      {item.durationMinutes} min
                    </span>
                  </div>
                  <h2 className={styles.cardTitle}>{item.title}</h2>
                  <p className={styles.cardDesc}>{item.description}</p>
                  <button
                    type="button"
                    onClick={() => togglePlay(item)}
                    className={isPlaying ? "btnPrimary" : "btnSecondary"}
                  >
                    {isPlaying ? (
                      <>
                        <Pause size={16} aria-hidden="true" />
                        Pause Audio
                      </>
                    ) : (
                      <>
                        <Play size={16} aria-hidden="true" />
                        Play Meditation
                      </>
                    )}
                  </button>
                </article>
              );
            })}
          </div>
        </div>
      </section>
    </>
  );
}
