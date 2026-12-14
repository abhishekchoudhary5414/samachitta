"use client";

import { useState } from "react";
import {
  ChevronDown,
  PlayCircle,
  Lock,
  Headphones,
  FileText,
  Wind,
  CheckCircle2,
  Sparkles,
  Clock,
} from "lucide-react";
import type { CourseModule } from "@/types/course";
import styles from "./CourseCurriculum.module.css";

export default function CourseCurriculum({ modules }: { modules: CourseModule[] }) {
  const [openIndex, setOpenIndex] = useState<number>(0);

  return (
    <div className={styles.list}>
      {modules.map((mod, idx) => {
        const isOpen = openIndex === idx;
        return (
          <div key={mod.title} className={styles.moduleCard}>
            <button
              type="button"
              onClick={() => setOpenIndex(isOpen ? -1 : idx)}
              className={styles.moduleHeader}
              aria-expanded={isOpen}
            >
              <div className={styles.moduleHeadText}>
                <span className={styles.moduleTitle}>{mod.title}</span>
                {mod.description && (
                  <p className={styles.moduleDesc}>{mod.description}</p>
                )}
                <span className={styles.lessonCount}>
                  {mod.lessons.length}{" "}
                  {mod.lessons.length === 1 ? "class" : "classes"}
                  {mod.duration ? ` • ${mod.duration}` : ""}
                </span>
              </div>
              <ChevronDown
                size={20}
                className={isOpen ? styles.chevronOpen : styles.chevron}
                aria-hidden="true"
              />
            </button>

            {isOpen && (
              <div className={styles.lessonList}>
                {mod.lessons.map((lesson) => {
                  const TypeIcon =
                    lesson.type === "audio"
                      ? Headphones
                      : lesson.type === "workbook" || lesson.type === "reading"
                        ? FileText
                        : lesson.type === "exercise"
                          ? Wind
                          : PlayCircle;

                  return (
                    <article key={lesson.title} className={styles.lessonCard}>
                      <div className={styles.lessonTop}>
                        <div className={styles.lessonTitleWrap}>
                          {lesson.isPreview ? (
                            <TypeIcon
                              size={18}
                              className={styles.previewIcon}
                              aria-hidden="true"
                            />
                          ) : (
                            <Lock
                              size={16}
                              className={styles.lockIcon}
                              aria-hidden="true"
                            />
                          )}
                          <h3 className={styles.lessonTitle}>{lesson.title}</h3>
                          {lesson.isPreview && (
                            <span className={styles.previewBadge}>
                              Free Preview
                            </span>
                          )}
                        </div>
                        <div className={styles.lessonMeta}>
                          <span className={styles.typeBadge}>
                            {lesson.type.charAt(0).toUpperCase() +
                              lesson.type.slice(1)}
                          </span>
                          <span className={styles.lessonDur}>
                            <Clock size={13} aria-hidden="true" />
                            {lesson.duration}
                          </span>
                        </div>
                      </div>

                      {lesson.description && (
                        <p className={styles.lessonDesc}>{lesson.description}</p>
                      )}

                      {lesson.whatThisClassProvides &&
                        lesson.whatThisClassProvides.length > 0 && (
                          <div className={styles.providesBox}>
                            <strong>What This Class Provides:</strong>
                            <ul>
                              {lesson.whatThisClassProvides.map((item) => (
                                <li key={item}>
                                  <CheckCircle2
                                    size={14}
                                    className={styles.checkIcon}
                                    aria-hidden="true"
                                  />
                                  <span>{item}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}

                      {lesson.howItHelps && (
                        <p className={styles.howItHelps}>
                          <Sparkles size={14} aria-hidden="true" />
                          <span>
                            <strong>How it helps:</strong> {lesson.howItHelps}
                          </span>
                        </p>
                      )}

                      {lesson.activity && (
                        <p className={styles.activity}>
                          <strong>Practical Activity:</strong> {lesson.activity}
                        </p>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
