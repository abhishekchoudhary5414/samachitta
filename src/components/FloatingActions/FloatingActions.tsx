"use client";

import { Mail, MessageCircle } from "lucide-react";
import siteContact from "@/data/site-contact.json";
import styles from "./FloatingActions.module.css";

export default function FloatingActions() {
  const track = (channel: "WHATSAPP" | "EMAIL") => {
    try {
      fetch("/api/track-action", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          channel,
          pageUrl: window.location.pathname,
        }),
        keepalive: true,
      }).catch(() => {});
    } catch {
      // Ignore tracking errors
    }
  };

  return (
    <div className={styles.container} aria-label="Quick contact actions">
      <a
        href={`https://wa.me/${siteContact.whatsapp.replace(/\D/g, "")}`}
        target="_blank"
        rel="noreferrer"
        onClick={() => track("WHATSAPP")}
        className={styles.actionBtn}
        aria-label="Chat on WhatsApp"
        title="Chat on WhatsApp"
      >
        <MessageCircle size={20} aria-hidden="true" />
        <span className={styles.label}>WhatsApp</span>
      </a>
      <a
        href={`mailto:${siteContact.email}`}
        onClick={() => track("EMAIL")}
        className={styles.actionBtn}
        aria-label="Send us an Email"
        title="Send us an Email"
      >
        <Mail size={20} aria-hidden="true" />
        <span className={styles.label}>Email</span>
      </a>
    </div>
  );
}
