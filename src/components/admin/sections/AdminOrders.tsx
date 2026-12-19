import DataTable from "@/components/common/DataTable";
import styles from "./AdminSection.module.css";

export interface AdminOrderRow {
  id: string;
  customerEmail: string;
  courseTitle: string;
  amountUsd: number;
  currency: string;
  status: string;
  createdAt: string;
}

export default function AdminOrders({ orders }: { orders: AdminOrderRow[] }) {
  return (
    <section className={styles.panel}>
      <DataTable
        title="Orders & Payments"
        filename="serena-orders"
        data={orders}
        columns={[
          {
            key: "customer",
            header: "Customer",
            exportValue: (o) => o.customerEmail,
            render: (o) => o.customerEmail,
          },
          {
            key: "course",
            header: "Course",
            exportValue: (o) => o.courseTitle,
            render: (o) => o.courseTitle,
          },
          {
            key: "amount",
            header: "Amount",
            exportValue: (o) => new Intl.NumberFormat("en-US", { style: "currency", currency: o.currency || "USD" }).format(o.amountUsd / 100),
            render: (o) => new Intl.NumberFormat("en-US", { style: "currency", currency: o.currency || "USD" }).format(o.amountUsd / 100),
          },
          {
            key: "status",
            header: "Status",
            exportValue: (o) => o.status,
            render: (o) => o.status,
          },
          {
            key: "date",
            header: "Date",
            exportValue: (o) => o.createdAt,
            render: (o) => o.createdAt,
          },
        ]}
      />
    </section>
  );
}
