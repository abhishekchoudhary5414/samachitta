"use client";

import { useState, useEffect, useRef, type TouchEvent } from "react";
import { ChevronLeft, ChevronRight, Star, Quote, CheckCircle2 } from "lucide-react";
import testimonialsJson from "@/data/testimonials.json";
import type { TestimonialsData } from "@/types/testimonial";
import styles from "./Testimonials.module.css";

export interface TestimonialItem {
  id: string;
  name: string;
  role: string | null;
  courseOrService: string;
  content: string;
  rating: number;
  isPlaceholder: boolean;
}

const data = testimonialsJson as TestimonialsData;

function getInitials(name: string): string {
  return name
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

export default function Testimonials(_props: { testimonials?: TestimonialItem[] }) {
  const published = data.testimonials
    .filter((t) => t.isPublished)
    .sort((a, b) => a.displayOrder - b.displayOrder);

  const [index, setIndex] = useState(0);
  const [visibleCount, setVisibleCount] = useState(3);
  const [paused, setPaused] = useState(false);
  const touchStartX = useRef<number | null>(null);

  useEffect(() => {
    const updateVisible = () => {
      if (window.innerWidth < 640) setVisibleCount(1);
      else if (window.innerWidth < 1024) setVisibleCount(2);
      else setVisibleCount(3);
    };
    updateVisible();
    window.addEventListener("resize", updateVisible);
    return () => window.removeEventListener("resize", updateVisible);
  }, []);

  const maxIndex = Math.max(0, published.length - visibleCount);

  useEffect(() => {
    if (!data.section.autoplay || paused || maxIndex === 0) return;
    const timer = setInterval(() => {
      setIndex((prev) => (prev >= maxIndex ? 0 : prev + 1));
    }, data.section.autoplayInterval || 5000);
    return () => clearInterval(timer);
  }, [paused, maxIndex]);

  if (published.length === 0) return null;

  const safeIndex = Math.min(index, maxIndex);
  const prev = () => setIndex((i) => (i <= 0 ? maxIndex : i - 1));
  const next = () => setIndex((i) => (i >= maxIndex ? 0 : i + 1));

  const onTouchStart = (e: TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
    setPaused(true);
  };

  const onTouchEnd = (e: TouchEvent) => {
    if (touchStartX.current === null) return;
    const diff = touchStartX.current - e.changedTouches[0].clientX;
    if (diff > 40) next();
    else if (diff < -40) prev();
    touchStartX.current = null;
    setPaused(false);
  };

  const visibleItems = published.slice(safeIndex, safeIndex + visibleCount);

  return (
    <section
      id="testimonials"
      className="section sectionLight"
      aria-labelledby="testimonials-heading"
    >
      <div className="container">
        <div className="sectionHeader">
          <span className="sectionEyebrow">{data.section.eyebrow}</span>
          <h2 id="testimonials-heading" className="sectionTitle">
            {data.section.title}
          </h2>
          <p className="sectionSubtitle">{data.section.description}</p>
        </div>

        <div
          className={styles.sliderWrap}
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          onFocus={() => setPaused(true)}
          onBlur={() => setPaused(false)}
          onTouchStart={onTouchStart}
          onTouchEnd={onTouchEnd}
        >
          <div className={styles.grid}>
            {visibleItems.map((item) => {
              const rating = Math.min(5, Math.max(1, item.rating));
              return (
                <article key={item.id} className={styles.card}>
                  <div className={styles.cardTop}>
                    <div className={styles.stars} aria-label={`${rating} out of 5 stars`}>
                      {Array.from({ length: rating }).map((_, idx) => (
                        <Star
                          key={idx}
                          size={15}
                          fill="currentColor"
                          aria-hidden="true"
                        />
                      ))}
                    </div>
                    <Quote size={20} className={styles.quoteIcon} aria-hidden="true" />
                  </div>

                  <h3 className={styles.cardTitle}>{item.title}</h3>
                  <p className={styles.review}>{item.review}</p>

                  {item.course && (
                    <span className={styles.courseTag}>Course: {item.course}</span>
                  )}

                  <div className={styles.authorRow}>
                    <div className={styles.avatar} aria-hidden="true">
                      {getInitials(item.name)}
                    </div>
                    <div className={styles.authorInfo}>
                      <strong>{item.name}</strong>
                      {item.location && <span>{item.location}</span>}
                      {item.isVerified ? (
                        <span className={styles.verified}>
                          <CheckCircle2 size={12} aria-hidden="true" />
                          Verified Student
                        </span>
                      ) : item.isPlaceholder ? (
                        <span className={styles.placeholderTag}>
                          Sample placeholder review
                        </span>
                      ) : null}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          {maxIndex > 0 && (
            <div className={styles.controls}>
              <button
                type="button"
                onClick={prev}
                className={styles.navBtn}
                aria-label="Previous testimonials"
              >
                <ChevronLeft size={20} />
              </button>
              <div className={styles.dots}>
                {Array.from({ length: maxIndex + 1 }).map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setIndex(idx)}
                    className={idx === safeIndex ? styles.dotActive : styles.dot}
                    aria-label={`Go to slide ${idx + 1}`}
                  />
                ))}
              </div>
              <button
                type="button"
                onClick={next}
                className={styles.navBtn}
                aria-label="Next testimonials"
              >
                <ChevronRight size={20} />
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
