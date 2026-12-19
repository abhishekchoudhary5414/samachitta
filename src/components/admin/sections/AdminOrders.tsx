"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import DataTable from "@/components/common/DataTable";
import ConfirmModal from "@/components/ConfirmModal/ConfirmModal";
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
  const router = useRouter();
  const [refundTarget, setRefundTarget] = useState<AdminOrderRow | null>(null);
  const [refunding, setRefunding] = useState(false);

  const handleRefund = async () => {
    if (!refundTarget) return;
    setRefunding(true);
    try {
      const res = await fetch("/api/admin/orders/refund", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId: refundTarget.id }),
      });
      if (res.ok) {
        setRefundTarget(null);
        router.refresh();
      }
    } finally {
      setRefunding(false);
    }
  };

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
            exportValue: (o) =>
              new Intl.NumberFormat("en-US", {
                style: "currency",
                currency: o.currency || "USD",
              }).format(o.amountUsd / 100),
            render: (o) =>
              new Intl.NumberFormat("en-US", {
                style: "currency",
                currency: o.currency || "USD",
              }).format(o.amountUsd / 100),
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
          {
            key: "action",
            header: "Action",
            render: (o) =>
              o.status === "PAID" ? (
                <button
                  type="button"
                  onClick={() => setRefundTarget(o)}
                  className={styles.smallBtn}
                >
                  Refund
                </button>
              ) : (
                "—"
              ),
          },
        ]}
      />
      <ConfirmModal
        open={Boolean(refundTarget)}
        title="Refund Order"
        message={`Refund order for ${refundTarget?.customerEmail || "customer"} (${refundTarget?.courseTitle || "course"})? This will mark the order REFUNDED and remove course enrollment.`}
        loading={refunding}
        onConfirm={handleRefund}
        onCancel={() => setRefundTarget(null)}
      />
    </section>
  );
}
