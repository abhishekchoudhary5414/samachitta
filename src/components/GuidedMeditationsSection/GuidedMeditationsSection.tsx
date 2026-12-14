"use client";

import { useState, useRef } from "react";
import Link from "next/link";
import { Play, Pause, Clock, Headphones, ArrowRight } from "lucide-react";
import styles from "./GuidedMeditationsSection.module.css";

export interface MeditationItem {
  id: string;
  title: string;
  slug: string;
  category: string;
  description: string;
  durationMinutes: number;
  audioUrl: string;
}

interface GuidedMeditationsSectionProps {
  meditations: MeditationItem[];
}

export default function GuidedMeditationsSection({
  meditations,
}: GuidedMeditationsSectionProps) {
  const [playingId, setPlayingId] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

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
    <section className="section sectionLight">
      <div className="container">
        <div className="sectionHeader">
          <span className="sectionEyebrow">Audio Sanctuary</span>
          <h2 className="sectionTitle">Guided Meditations</h2>
          <p className="sectionSubtitle">
            Listen to calming audio previews designed for morning intention,
            mindfulness, and restful evening calm.
          </p>
        </div>

        <div className={styles.grid}>
          {meditations.map((item) => {
            const isPlaying = playingId === item.id;
            return (
              <article key={item.id} className={styles.card}>
                <div className={styles.topRow}>
                  <span className={styles.category}>{item.category}</span>
                  <span className={styles.duration}>
                    <Clock size={14} aria-hidden="true" />
                    {item.durationMinutes} min
                  </span>
                </div>
                <h3 className={styles.title}>{item.title}</h3>
                <p className={styles.desc}>{item.description}</p>
                <button
                  type="button"
                  onClick={() => togglePlay(item)}
                  className={isPlaying ? styles.playingBtn : styles.playBtn}
                >
                  {isPlaying ? (
                    <>
                      <Pause size={16} aria-hidden="true" />
                      Pause Preview
                    </>
                  ) : (
                    <>
                      <Play size={16} aria-hidden="true" />
                      Play Preview
                    </>
                  )}
                </button>
              </article>
            );
          })}
        </div>

        <div className={styles.ctaWrap}>
          <Link href="/meditations" className="btnPrimary">
            <Headphones size={18} aria-hidden="true" />
            Explore All Meditations
            <ArrowRight size={17} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}
