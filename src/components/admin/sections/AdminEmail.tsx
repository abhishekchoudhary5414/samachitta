"use client";

import { useState } from "react";
import DataTable from "@/components/common/DataTable";
import styles from "./AdminSection.module.css";

export interface EmailLogRow {
  id: string;
  recipient: string;
  subject: string;
  status: string;
  sentAt: string;
}

export default function AdminEmail({
  emailLogs,
}: {
  emailLogs: EmailLogRow[];
}) {
  const [smtpStatus, setSmtpStatus] = useState("");
  const [testEmail, setTestEmail] = useState("");

  return (
    <section className={styles.panel}>
      <div className={styles.smtpBar}>
        <button
          type="button"
          onClick={async () => {
            const res = await fetch("/api/admin/smtp");
            const d = await res.json();
            setSmtpStatus(d.message || "Checked");
          }}
          className="btnSecondary"
        >
          Verify SMTP Connection
        </button>
        <input
          type="email"
          value={testEmail}
          onChange={(e) => setTestEmail(e.target.value)}
          placeholder="Test recipient email"
          className={styles.input}
        />
        <button
          type="button"
          onClick={async () => {
            const res = await fetch("/api/admin/smtp", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ to: testEmail }),
            });
            const d = await res.json();
            setSmtpStatus(d.ok ? "Test email sent!" : d.error || "Failed");
          }}
          className="btnPrimary"
        >
          Send Test Email
        </button>
      </div>

      {smtpStatus && <p className={styles.statusMsg}>{smtpStatus}</p>}

      <DataTable
        title="Email Logs (Nodemailer + Juice)"
        filename="serena-email-logs"
        data={emailLogs}
        columns={[
          {
            key: "recipient",
            header: "Recipient",
            exportValue: (l) => l.recipient,
            render: (l) => l.recipient,
          },
          {
            key: "subject",
            header: "Subject",
            exportValue: (l) => l.subject,
            render: (l) => l.subject,
          },
          {
            key: "status",
            header: "Status",
            exportValue: (l) => l.status,
            render: (l) => l.status,
          },
          {
            key: "sentAt",
            header: "Date",
            exportValue: (l) => l.sentAt,
            render: (l) => l.sentAt,
          },
        ]}
      />
    </section>
  );
}
