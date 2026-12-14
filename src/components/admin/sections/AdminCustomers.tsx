import DataTable from "@/components/common/DataTable";
import styles from "./AdminSection.module.css";

export interface AdminCustomerRow {
  id: string;
  name: string;
  email: string;
  status: string;
  enrollmentsCount: number;
  ordersCount: number;
}

export default function AdminCustomers({
  customers,
}: {
  customers: AdminCustomerRow[];
}) {
  return (
    <section className={styles.panel}>
      <DataTable
        title="Customer Management"
        filename="serena-customers"
        data={customers}
        columns={[
          {
            key: "name",
            header: "Name",
            exportValue: (u) => u.name,
            render: (u) => u.name,
          },
          {
            key: "email",
            header: "Email",
            exportValue: (u) => u.email,
            render: (u) => u.email,
          },
          {
            key: "enrollments",
            header: "Enrollments",
            exportValue: (u) => u.enrollmentsCount,
            render: (u) => u.enrollmentsCount,
          },
          {
            key: "orders",
            header: "Orders",
            exportValue: (u) => u.ordersCount,
            render: (u) => u.ordersCount,
          },
          {
            key: "status",
            header: "Status",
            exportValue: (u) => u.status,
            render: (u) => u.status,
          },
        ]}
      />
    </section>
  );
}
