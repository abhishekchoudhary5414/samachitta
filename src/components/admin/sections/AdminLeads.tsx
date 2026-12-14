"use client";

import { useState, useMemo } from "react";
import { Mail, MessageCircle, Phone } from "lucide-react";
import DataTable from "@/components/common/DataTable";
import styles from "./AdminSection.module.css";

export interface AdminLeadRow {
  id: string;
  name: string;
  email: string;
  phone: string;
  service: string;
  status: string;
  createdAt: string;
}

const LEAD_STATUSES = ["NEW", "CONTACTED", "CONVERTED", "ARCHIVED"];

export default function AdminLeads({
  leads,
  onUpdateStatus,
}: {
  leads: AdminLeadRow[];
  onUpdateStatus: (leadId: string, status: string) => void;
}) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return leads.filter((l) => {
      const matchesSearch =
        !q ||
        l.name.toLowerCase().includes(q) ||
        l.email.toLowerCase().includes(q) ||
        l.phone.toLowerCase().includes(q) ||
        l.service.toLowerCase().includes(q);
      const matchesStatus =
        statusFilter === "ALL" || l.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [leads, search, statusFilter]);

  const totalLeads = leads.length;
  const newCount = leads.filter((l) => l.status === "NEW").length;
  const contactedCount = leads.filter((l) => l.status === "CONTACTED").length;
  const convertedCount = leads.filter((l) => l.status === "CONVERTED").length;

  return (
    <>
      <div className={styles.statsGrid}>
        <div className={styles.statCard}>
          <span>Total Leads</span>
          <strong>{totalLeads}</strong>
        </div>
        <div className={styles.statCard}>
          <span>New</span>
          <strong>{newCount}</strong>
        </div>
        <div className={styles.statCard}>
          <span>Contacted</span>
          <strong>{contactedCount}</strong>
        </div>
        <div className={styles.statCard}>
          <span>Converted</span>
          <strong>{convertedCount}</strong>
        </div>
      </div>

      <section className={styles.panel}>
      <div className={styles.smtpBar}>
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search name, email, number, service..."
          aria-label="Search leads"
          className={styles.input}
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          aria-label="Filter leads by status"
          className={styles.input}
        >
          <option value="ALL">All Statuses</option>
          {LEAD_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      <DataTable
        title="Lead Magnet Submissions"
        filename="serena-leads"
        data={filtered}
        columns={[
          {
            key: "name",
            header: "Name",
            exportValue: (l) => l.name,
            render: (l) => l.name || "—",
          },
          {
            key: "email",
            header: "Email",
            exportValue: (l) => l.email,
            render: (l) => l.email,
          },
          {
            key: "phone",
            header: "Number",
            exportValue: (l) => l.phone,
            render: (l) => l.phone || "—",
          },
          {
            key: "service",
            header: "Service",
            exportValue: (l) => l.service,
            render: (l) => l.service || "—",
          },
          {
            key: "date",
            header: "Date & Time",
            exportValue: (l) => l.createdAt,
            render: (l) => l.createdAt,
          },
          {
            key: "status",
            header: "Status",
            exportValue: (l) => l.status,
            render: (l) => (
              <select
                aria-label={`Status for ${l.email}`}
                value={l.status}
                onChange={(e) => onUpdateStatus(l.id, e.target.value)}
                className={styles.smallBtn}
              >
                {LEAD_STATUSES.map((s) => (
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
            render: (l) => {
              const digits = l.phone.replace(/\D/g, "");
              return (
                <div className={styles.actionCell}>
                  {digits && (
                    <a
                      href={`https://wa.me/${digits}`}
                      target="_blank"
                      rel="noreferrer"
                      className={styles.smallBtn}
                      title="WhatsApp"
                      aria-label={`WhatsApp ${l.email}`}
                    >
                      <MessageCircle size={14} />
                    </a>
                  )}
                  <a
                    href={`mailto:${l.email}`}
                    className={styles.smallBtn}
                    title="Email"
                    aria-label={`Email ${l.email}`}
                  >
                    <Mail size={14} />
                  </a>
                  {digits && (
                    <a
                      href={`tel:${l.phone}`}
                      className={styles.smallBtn}
                      title="Call"
                      aria-label={`Call ${l.email}`}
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
      </section>
    </>
  );
}
