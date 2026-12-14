"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import type { CourseFAQ as FAQItem } from "@/types/course";
import styles from "./CourseFAQ.module.css";

export default function CourseFAQ({ faqs }: { faqs: FAQItem[] }) {
  const [openIndex, setOpenIndex] = useState<number>(0);

  if (faqs.length === 0) return null;

  return (
    <div className={styles.list}>
      {faqs.map((faq, idx) => {
        const isOpen = openIndex === idx;
        return (
          <div key={faq.question} className={styles.item}>
            <button
              type="button"
              onClick={() => setOpenIndex(isOpen ? -1 : idx)}
              className={styles.question}
              aria-expanded={isOpen}
            >
              <span>{faq.question}</span>
              <ChevronDown
                size={18}
                className={isOpen ? styles.chevronOpen : styles.chevron}
                aria-hidden="true"
              />
            </button>
            {isOpen && <p className={styles.answer}>{faq.answer}</p>}
          </div>
        );
      })}
    </div>
  );
}
