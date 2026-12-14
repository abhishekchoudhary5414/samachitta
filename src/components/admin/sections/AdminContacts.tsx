"use client";

import { useState, useMemo } from "react";
import { Eye, Mail, MessageCircle, Phone, X } from "lucide-react";
import DataTable from "@/components/common/DataTable";
import styles from "./AdminSection.module.css";

export interface AdminContactRow {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  status: string;
  createdAt: string;
}

const CONTACT_STATUSES = ["NEW", "READ", "REPLIED", "ARCHIVED"];

function extractPhone(message: string): string {
  const match = message.match(/^Phone:\s*(.+)$/m);
  return match ? match[1].trim() : "";
}

export default function AdminContacts({
  contacts,
  onUpdateStatus,
}: {
  contacts: AdminContactRow[];
  onUpdateStatus: (contactId: string, status: string) => void;
}) {
  const [selected, setSelected] = useState<AdminContactRow | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return contacts.filter((c) => {
      const matchesSearch =
        !q ||
        c.name.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.subject.toLowerCase().includes(q) ||
        c.message.toLowerCase().includes(q);
      const matchesStatus =
        statusFilter === "ALL" || c.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [contacts, search, statusFilter]);

  const totalContacts = contacts.length;
  const newCount = contacts.filter((c) => c.status === "NEW").length;
  const readCount = contacts.filter((c) => c.status === "READ").length;
  const repliedCount = contacts.filter((c) => c.status === "REPLIED").length;

  return (
    <>
      <div className={styles.statsGrid}>
        <div className={styles.statCard}>
          <span>Total Inquiries</span>
          <strong>{totalContacts}</strong>
        </div>
        <div className={styles.statCard}>
          <span>New</span>
          <strong>{newCount}</strong>
        </div>
        <div className={styles.statCard}>
          <span>Read</span>
          <strong>{readCount}</strong>
        </div>
        <div className={styles.statCard}>
          <span>Replied</span>
          <strong>{repliedCount}</strong>
        </div>
      </div>

      <section className={styles.panel}>
      <div className={styles.smtpBar}>
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search name, email, service, message..."
          aria-label="Search contacts"
          className={styles.input}
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          aria-label="Filter contacts by status"
          className={styles.input}
        >
          <option value="ALL">All Statuses</option>
          {CONTACT_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      <DataTable
        title="Contact Inquiries"
        filename="serena-contacts"
        data={filtered}
        columns={[
          {
            key: "name",
            header: "Name",
            exportValue: (c) => c.name,
            render: (c) => c.name,
          },
          {
            key: "email",
            header: "Email",
            exportValue: (c) => c.email,
            render: (c) => c.email,
          },
          {
            key: "subject",
            header: "Service / Subject",
            exportValue: (c) => c.subject,
            render: (c) => c.subject,
          },
          {
            key: "phone",
            header: "Number",
            exportValue: (c) => extractPhone(c.message),
            render: (c) => extractPhone(c.message) || "—",
          },
          {
            key: "date",
            header: "Date & Time (IST)",
            exportValue: (c) => c.createdAt,
            render: (c) => c.createdAt,
          },
          {
            key: "status",
            header: "Status",
            exportValue: (c) => c.status,
            render: (c) => (
              <select
                aria-label={`Status for ${c.email}`}
                value={c.status}
                onChange={(e) => onUpdateStatus(c.id, e.target.value)}
                className={styles.smallBtn}
              >
                {CONTACT_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            ),
          },
          {
            key: "actions",
            header: "Actions",
            render: (c) => {
              const phone = extractPhone(c.message);
              const digits = phone.replace(/\D/g, "");
              return (
                <div className={styles.actionCell}>
                  <button
                    type="button"
                    onClick={() => setSelected(c)}
                    className={styles.smallBtn}
                    title="View Message"
                    aria-label={`View message from ${c.name}`}
                  >
                    <Eye size={14} />
                  </button>
                  {digits && (
                    <a
                      href={`https://wa.me/${digits}`}
                      target="_blank"
                      rel="noreferrer"
                      className={styles.smallBtn}
                      title="WhatsApp"
                      aria-label={`WhatsApp ${c.name}`}
                    >
                      <MessageCircle size={14} />
                    </a>
                  )}
                  <a
                    href={`mailto:${c.email}`}
                    className={styles.smallBtn}
                    title="Email"
                    aria-label={`Email ${c.email}`}
                  >
                    <Mail size={14} />
                  </a>
                  {digits && (
                    <a
                      href={`tel:${phone}`}
                      className={styles.smallBtn}
                      title="Call"
                      aria-label={`Call ${c.name}`}
                    >
                      <Phone size={14} />
                    </a>
                  )}
                </div>
              );
            },
          },
        ]}
      />

      {selected && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="contact-msg-title"
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 100,
            backgroundColor: "rgba(20, 18, 24, 0.55)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "1.25rem",
          }}
        >
          <div
            style={{
              width: "100%",
              maxWidth: "520px",
              backgroundColor: "var(--background)",
              borderRadius: "var(--radius-lg)",
              border: "1px solid var(--border)",
              padding: "2rem",
              boxShadow: "var(--shadow-lg)",
              position: "relative",
            }}
          >
            <button
              type="button"
              onClick={() => setSelected(null)}
              aria-label="Close message popup"
              style={{
                position: "absolute",
                top: "1rem",
                right: "1rem",
                background: "none",
                border: "none",
                cursor: "pointer",
                color: "var(--text-muted)",
              }}
            >
              <X size={20} />
            </button>
            <h3 id="contact-msg-title" style={{ marginBottom: "0.5rem" }}>
              {selected.subject}
            </h3>
            <p style={{ fontSize: "0.85rem", color: "var(--text-muted)", marginBottom: "1rem" }}>
              From <strong>{selected.name}</strong> ({selected.email}) &bull; {selected.createdAt}
            </p>
            <p style={{ whiteSpace: "pre-wrap", lineHeight: 1.7, color: "var(--text-light)" }}>
              {selected.message}
            </p>
          </div>
        </div>
      )}
      </section>
    </>
  );
}
