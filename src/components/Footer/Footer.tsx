import Link from "next/link";
import { Sparkles, Mail, MapPin, Globe, Video, Share2 } from "lucide-react";
import styles from "./Footer.module.css";

export default function Footer() {
  return (
    <footer className={styles.footer}>
      <div className={`container ${styles.grid}`}>
        <div className={styles.brandCol}>
          <Link href="/" className={styles.logo}>
            <span className={styles.logoMark}>
              <Sparkles size={18} aria-hidden="true" />
            </span>
            <span className={styles.logoText}>Samachitta</span>
          </Link>
          <p className={styles.brandDesc}>
            Guiding individuals across the United States toward deeper calm,
            mindful presence, and intentional living through online courses,
            guided meditations, and 1-on-1 coaching.
          </p>
          <div className={styles.socials}>
            <a href="https://instagram.com" target="_blank" rel="noreferrer" aria-label="Instagram" className={styles.socialLink}>
              <Globe size={18} />
            </a>
            <a href="https://youtube.com" target="_blank" rel="noreferrer" aria-label="YouTube" className={styles.socialLink}>
              <Video size={18} />
            </a>
            <a href="https://facebook.com" target="_blank" rel="noreferrer" aria-label="Facebook" className={styles.socialLink}>
              <Share2 size={18} />
            </a>
          </div>
        </div>

        <div>
          <h3 className={styles.colTitle}>Explore</h3>
          <ul className={styles.linkList}>
            <li><Link href="/">Home</Link></li>
            <li><Link href="/about">About</Link></li>
            <li><Link href="/courses">All Courses</Link></li>
            <li><Link href="/meditations">Guided Meditations</Link></li>
            <li><Link href="/book-session">Book a Session</Link></li>
            <li><Link href="/contact">Contact</Link></li>
          </ul>
        </div>

        <div>
          <h3 className={styles.colTitle}>Course Categories</h3>
          <ul className={styles.linkList}>
            <li><Link href="/courses/meditation-mindfulness">Meditation &amp; Mindfulness</Link></li>
            <li><Link href="/courses/manifestation-abundance">Manifestation &amp; Abundance</Link></li>
            <li><Link href="/courses/personal-growth">Personal Growth &amp; Self-Love</Link></li>
            <li><Link href="/courses/breathwork-calm-focus">Breathwork for Calm &amp; Focus</Link></li>
            <li><Link href="/courses/manifestation-mastery">Manifestation Mastery (Live)</Link></li>
          </ul>
        </div>

        <div>
          <h3 className={styles.colTitle}>Contact &amp; Legal</h3>
          <ul className={styles.contactList}>
            <li>
              <Mail size={16} aria-hidden="true" />
              <span>hello@serenapath.com</span>
            </li>
            <li>
              <MapPin size={16} aria-hidden="true" />
              <span>Serving Clients Nationwide (USA)</span>
            </li>
          </ul>
          <div className={styles.legalLinks}>
            <Link href="/privacy-policy">Privacy Policy</Link>
            <Link href="/terms">Terms &amp; Conditions</Link>
            <Link href="/refund-policy">Refund Policy</Link>
          </div>
        </div>
      </div>

      <div className={styles.disclaimerWrap}>
        <div className="container">
          <p className={styles.disclaimer}>
            <strong>Wellness Disclaimer:</strong> All meditation programs,
            manifestation courses, and coaching sessions offered on Samachitta
            are educational and personal wellness offerings. They are not
            intended to diagnose, treat, cure, or prevent any medical or mental
            health condition, and are not a substitute for professional medical
            or psychological care.
          </p>
        </div>
      </div>

      <div className={styles.bottomBar}>
        <div className={`container ${styles.bottomInner}`}>
          <p>&copy; {new Date().getFullYear()} Samachitta. All rights reserved.</p>
          <p>Prices in USD ($) &bull; United States</p>
        </div>
      </div>
    </footer>
  );
}
