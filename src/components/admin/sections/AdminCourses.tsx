"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Trash2 } from "lucide-react";
import { formatUsd } from "@/lib/payment";
import DataTable from "@/components/common/DataTable";
import ConfirmModal from "@/components/ConfirmModal/ConfirmModal";
import styles from "./AdminSection.module.css";

export interface AdminCourseRow {
  id: string;
  title: string;
  slug: string;
  priceUsd: number;
  discountPriceUsd?: number | null;
  level: string;
  isPublished: boolean;
  categoryName: string;
}

export default function AdminCourses({
  courses,
  onTogglePublish,
  onAddCourse,
  onEditCourse,
}: {
  courses: AdminCourseRow[];
  onTogglePublish: (courseId: string, current: boolean) => void;
  onAddCourse?: () => void;
  onEditCourse?: (courseId: string) => void;
}) {
  const router = useRouter();
  const [deleteTarget, setDeleteTarget] = useState<AdminCourseRow | null>(null);
  const [deleting, setDeleting] = useState(false);

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await fetch(`/api/admin/courses/${deleteTarget.id}`, {
        method: "DELETE",
      });
      setDeleteTarget(null);
      router.refresh();
    } finally {
      setDeleting(false);
    }
  };

  return (
    <section className={styles.panel}>
      {onAddCourse && (
        <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: "1rem" }}>
          <button type="button" onClick={onAddCourse} className="btnPrimary">
            + Add Course
          </button>
        </div>
      )}
      <DataTable
        title="Course Management"
        filename="serena-courses"
        data={courses}
        columns={[
          {
            key: "title",
            header: "Title",
            exportValue: (c) => c.title,
            render: (c) => c.title,
          },
          {
            key: "category",
            header: "Category",
            exportValue: (c) => c.categoryName,
            render: (c) => c.categoryName,
          },
          {
            key: "level",
            header: "Level",
            exportValue: (c) => c.level,
            render: (c) => c.level,
          },
          {
            key: "price",
            header: "Price",
            exportValue: (c) =>
              c.discountPriceUsd && c.discountPriceUsd < c.priceUsd
                ? `${formatUsd(c.discountPriceUsd)} (was ${formatUsd(c.priceUsd)})`
                : formatUsd(c.priceUsd),
            render: (c) =>
              c.discountPriceUsd && c.discountPriceUsd < c.priceUsd ? (
                <span style={{ display: "inline-flex", alignItems: "center", gap: "0.4rem" }}>
                  <strong>{formatUsd(c.discountPriceUsd)}</strong>
                  <s style={{ opacity: 0.6, fontSize: "0.85em" }}>{formatUsd(c.priceUsd)}</s>
                </span>
              ) : (
                formatUsd(c.priceUsd)
              ),
          },
          {
            key: "status",
            header: "Status",
            exportValue: (c) => (c.isPublished ? "Published" : "Draft"),
            render: (c) => (c.isPublished ? "Published" : "Draft"),
          },
          {
            key: "action",
            header: "Action",
            render: (c) => (
              <div style={{ display: "flex", alignItems: "center", gap: "0.45rem" }}>
                <button
                  type="button"
                  onClick={() => onTogglePublish(c.id, c.isPublished)}
                  className={styles.smallBtn}
                >
                  {c.isPublished ? "Unpublish" : "Publish"}
                </button>
                <button
                  type="button"
                  onClick={() => (onEditCourse ? onEditCourse(c.id) : router.push(`/courses/${c.slug}`))}
                  className={styles.smallBtn}
                  title="Edit Course"
                  aria-label={`Edit ${c.title}`}
                >
                  <Pencil size={14} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(c)}
                  className={styles.smallBtn}
                  title="Delete Course"
                  aria-label={`Delete ${c.title}`}
                >
                  <Trash2 size={14} aria-hidden="true" />
                </button>
              </div>
            ),
          },
        ]}
      />
      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Course"
        message={`Are you sure you want to delete "${
          deleteTarget?.title || "this course"
        }"?`}
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </section>
  );
}
