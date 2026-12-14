import { formatUsd } from "@/lib/payment";
import DataTable from "@/components/common/DataTable";
import styles from "./AdminSection.module.css";

export interface AdminCourseRow {
  id: string;
  title: string;
  slug: string;
  priceUsd: number;
  level: string;
  isPublished: boolean;
  categoryName: string;
}

export default function AdminCourses({
  courses,
  onTogglePublish,
}: {
  courses: AdminCourseRow[];
  onTogglePublish: (courseId: string, current: boolean) => void;
}) {
  return (
    <section className={styles.panel}>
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
            exportValue: (c) => formatUsd(c.priceUsd),
            render: (c) => formatUsd(c.priceUsd),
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
              <button
                type="button"
                onClick={() => onTogglePublish(c.id, c.isPublished)}
                className={styles.smallBtn}
              >
                {c.isPublished ? "Unpublish" : "Publish"}
              </button>
            ),
          },
        ]}
      />
    </section>
  );
}
