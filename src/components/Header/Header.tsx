"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { ArrowRight, Menu, User, X } from "lucide-react";
import styles from "./Header.module.css";

interface HeaderProps {
  isAuthenticated?: boolean;
  userRole?: "CUSTOMER" | "ADMIN" | "LIFE_COACH" | null;
  userName?: string | null;
}

const navLinks = [
  { label: "Home", href: "/" },
  { label: "About", href: "/about" },
  { label: "Courses", href: "/courses" },
  { label: "Life Coaches", href: "/coaches" },
  { label: "Free Resources", href: "/free-resources" },
  { label: "Blogs", href: "/blog" },
  { label: "Contact Us", href: "/contact" },
];

const PETAL_ANGLES = [0, 60, 120, 180, 240, 300];

export default function Header({
  isAuthenticated = false,
  userRole,
  userName,
}: HeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const pathname = usePathname();
  const drawerRef = useRef<HTMLElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);

  const accountHref = userRole === "ADMIN" ? "/admin" : "/dashboard";
  const accountLabel = isAuthenticated ? "My Account" : "Login";
  const accountTarget = isAuthenticated ? accountHref : "/login";
  const userInitial = userName?.trim() ? Array.from(userName.trim())[0].toLocaleUpperCase() : null;

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : !href.includes("#") && pathname.startsWith(href);

  const closeMenu = () => setMobileOpen(false);

  // Compact the header and add a shadow once the page scrolls.
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Close the drawer if the viewport grows to the desktop layout.
  useEffect(() => {
    const query = window.matchMedia("(min-width: 1101px)");
    const onChange = (e: MediaQueryListEvent) => {
      if (e.matches) setMobileOpen(false);
    };
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, []);

  // While open: lock page scroll, trap focus inside the drawer, close on Escape.
  useEffect(() => {
    if (!mobileOpen) return;

    const focusFrame = requestAnimationFrame(() => closeRef.current?.focus());
    document.body.style.overflow = "hidden";

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMobileOpen(false);
        toggleRef.current?.focus();
        return;
      }
      if (e.key !== "Tab" || !drawerRef.current) return;

      const items = Array.from(
        drawerRef.current.querySelectorAll<HTMLElement>("a[href], button:not([disabled])")
      );
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];

      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", onKeyDown);
    return () => {
      cancelAnimationFrame(focusFrame);
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = "";
    };
  }, [mobileOpen]);

  return (
    <>
      <header className={styles.header} data-scrolled={scrolled}>
        <div className={`container ${styles.inner}`}>
          <button
            ref={toggleRef}
            type="button"
            className={styles.mobileToggle}
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={mobileOpen}
            aria-controls="mobile-drawer"
          >
            {mobileOpen ? <X size={22} aria-hidden="true" /> : <Menu size={24} aria-hidden="true" />}
          </button>

          <Link href="/" className={styles.logo}>
            <span className={styles.logoMark}>
              <Image
                src="/logo/logo.svg"
                alt="SamaChitta"
                width={34}
                height={34}
                className={styles.logoImage}
              />
            </span>
            <span className={styles.logoText}>SamaChitta</span>
          </Link>

          <nav className={styles.desktopNav} aria-label="Main navigation">
            {navLinks.map((link) => (
              <Link
                key={link.label}
                href={link.href}
                className={styles.navLink}
                aria-current={isActive(link.href) ? "page" : undefined}
              >
                {link.label}
              </Link>
            ))}
          </nav>

          <div className={styles.actions}>
            <Link
              href={accountTarget}
              className={styles.accountLink}
              aria-label={isAuthenticated ? `${accountLabel}${userName ? `, ${userName}` : ""}` : accountLabel}
            >
              <span className={styles.profileIcon} aria-hidden="true">
                {isAuthenticated && userInitial ? userInitial : <User size={18} />}
              </span>
              <span className={styles.accountLabel}>{accountLabel}</span>
            </Link>
            <Link href="/courses" className={`btnPrimary ${styles.ctaBtn}`}>
              Explore Courses
            </Link>
          </div>
        </div>
        {/* <div className={styles.mobileBottomBar} aria-label="Mobile account actions">
        {isAuthenticated ? (
          <Link href={accountHref} className={`btnPrimary ${styles.bottomFullBtn}`}>
            <User size={16} aria-hidden="true" />
            <span>My Account</span>
          </Link>
        ) : (
          <div className={styles.bottomBtnGrid}>
            <Link href="/login" className="btnSecondary">
              Login
            </Link>
            <Link href="/register" className="btnPrimary">
              Sign Up
            </Link>
          </div>
        )}
      </div> */}
    </header>

      {/* Rendered beside the header (not inside it) so its backdrop-filter can't
          trap the fixed-position drawer and break the full-height layout. */}
      <div
        className={styles.overlay}
        data-open={mobileOpen}
        onClick={closeMenu}
        aria-hidden="true"
      />

      <aside
        ref={drawerRef}
        id="mobile-drawer"
        className={styles.drawer}
        data-open={mobileOpen}
        role="dialog"
        aria-modal="true"
        aria-label="Navigation menu"
      >
        <svg
          className={styles.drawerArt}
          viewBox="0 0 240 240"
          aria-hidden="true"
          focusable="false"
        >
          <circle cx="120" cy="120" r="116" />
          <circle cx="120" cy="120" r="84" />
          {PETAL_ANGLES.map((angle) => (
            <ellipse
              key={angle}
              cx="120"
              cy="66"
              rx="26"
              ry="46"
              transform={`rotate(${angle} 120 120)`}
            />
          ))}
        </svg>

        <div className={styles.drawerTop}>
          <Link href="/" className={styles.logo} onClick={closeMenu}>
            <span className={styles.logoMark}>
              <Image
                src="/logo/logo.svg"
                alt="SamaChitta"
                width={34}
                height={34}
                className={styles.logoImage}
              />
            </span>
            <span className={styles.logoText}>SamaChitta</span>
          </Link>
          <button
            ref={closeRef}
            type="button"
            className={styles.closeBtn}
            onClick={closeMenu}
            aria-label="Close navigation menu"
          >
            <X size={22} aria-hidden="true" />
          </button>
        </div>

        <nav className={styles.drawerNav} aria-label="Mobile navigation">
          <ul className={styles.drawerList}>
            {navLinks.map((link) => (
              <li key={link.label}>
                <Link
                  href={link.href}
                  className={styles.drawerLink}
                  onClick={closeMenu}
                  aria-current={isActive(link.href) ? "page" : undefined}
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className={styles.drawerActions}>
          <Link href={accountTarget} className={styles.drawerAccount} onClick={closeMenu}>
            <span className={styles.profileIcon} aria-hidden="true">
              {isAuthenticated && userInitial ? userInitial : <User size={18} />}
            </span>
            {accountLabel}
          </Link>
          <Link href="/courses" className={`btnPrimary ${styles.drawerCta}`} onClick={closeMenu}>
            Explore Courses
            <ArrowRight size={18} aria-hidden="true" />
          </Link>
        </div>
      </aside>
    </>
  );
}