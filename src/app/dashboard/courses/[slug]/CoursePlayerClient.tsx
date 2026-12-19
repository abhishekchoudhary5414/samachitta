"use client";

import { useState } from "react";
import Link from "next/link";
import CourseLiveSessionPanel from "@/components/dashboard/CourseLiveSessionPanel";
import {
  CheckCircle2,
  Circle,
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import styles from "./player.module.css";

interface Lesson {
  id: string;
  title: string;
  description: string | null;
  videoUrl: string | null;
  durationMinutes: number;
}

interface Module {
  id?: string;
  title: string;
  lessons: Lesson[];
}

export default function CoursePlayerClient({
  courseTitle,
  courseSlug,
  modules,
  initialCompletedIds,
  onBack,
}: {
  courseTitle: string;
  courseSlug: string;
  modules: Module[];
  initialCompletedIds: string[];
  onBack?: () => void;
}) {
  const allLessons = modules.flatMap((m) => m.lessons);
  const [activeLessonId, setActiveLessonId] = useState(
    allLessons[0]?.id || ""
  );
  const [completedIds, setCompletedIds] = useState<string[]>(
    initialCompletedIds
  );

  const activeIndex = allLessons.findIndex((l) => l.id === activeLessonId);
  const activeLesson = allLessons[activeIndex];
  const isCompleted = activeLesson
    ? completedIds.includes(activeLesson.id)
    : false;

  const toggleComplete = async () => {
    if (!activeLesson) return;
    const nextState = !isCompleted;

    setCompletedIds((prev) =>
      nextState
        ? [...prev, activeLesson.id]
        : prev.filter((id) => id !== activeLesson.id)
    );

    await fetch("/api/progress", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        lessonId: activeLesson.id,
        completed: nextState,
      }),
    });
  };

  return (
    <div className={styles.layout}>
      <aside className={styles.sidebar}>
        {onBack ? (
          <button type="button" onClick={onBack} className={styles.backLink}>
            <ArrowLeft size={16} /> Back to Dashboard
          </button>
        ) : (
          <Link href="/dashboard" className={styles.backLink}>
            <ArrowLeft size={16} /> Back to Dashboard
          </Link>
        )}
        <h2 className={styles.courseTitle}>{courseTitle}</h2>

        <div className={styles.moduleList}>
          {modules.map((mod, modIdx) => (
            <div key={mod.id || `mod-${modIdx}`} className={styles.moduleBlock}>
              <h3 className={styles.moduleTitle}>{mod.title}</h3>
              <ul className={styles.lessonList}>
                {mod.lessons.map((lesson) => {
                  const done = completedIds.includes(lesson.id);
                  const active = lesson.id === activeLessonId;
                  return (
                    <li key={lesson.id}>
                      <button
                        type="button"
                        onClick={() => setActiveLessonId(lesson.id)}
                        className={active ? styles.lessonActive : styles.lessonBtn}
                      >
                        {done ? (
                          <CheckCircle2 size={16} className={styles.doneIcon} />
                        ) : (
                          <Circle size={16} className={styles.todoIcon} />
                        )}
                        <span>{lesson.title}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      </aside>

      <main className={styles.main}>
        {activeLesson ? (
          <>
            <div className={styles.videoWrap}>
              <CourseLiveSessionPanel
                courseSlug={courseSlug}
                lessonTitle={activeLesson.title}
                durationMinutes={activeLesson.durationMinutes}
                lessonIndex={allLessons.findIndex((l) => l.id === activeLesson.id)}
                isCompleted={completedIds.includes(activeLesson.id)}
              />
            </div>

            <div className={styles.lessonHeader}>
              <div>
                <h1>{activeLesson.title}</h1>
                <p className={styles.desc}>{activeLesson.description}</p>
              </div>
              <button
                type="button"
                onClick={toggleComplete}
                className={isCompleted ? "btnSecondary" : "btnPrimary"}
              >
                <CheckCircle2 size={18} />
                {isCompleted ? "Completed" : "Mark Complete"}
              </button>
            </div>

            <div className={styles.navControls}>
              <button
                type="button"
                disabled={activeIndex <= 0}
                onClick={() =>
                  setActiveLessonId(allLessons[activeIndex - 1]?.id || "")
                }
                className="btnSecondary"
              >
                <ChevronLeft size={16} /> Previous Lesson
              </button>
              <button
                type="button"
                disabled={activeIndex >= allLessons.length - 1}
                onClick={() =>
                  setActiveLessonId(allLessons[activeIndex + 1]?.id || "")
                }
                className="btnPrimary"
              >
                Next Lesson <ChevronRight size={16} />
              </button>
            </div>
          </>
        ) : (
          <p>No lessons available in this course yet.</p>
        )}
      </main>
    </div>
  );
}
