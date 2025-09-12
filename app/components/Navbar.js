"use client";
import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import styles from "./Navbar.module.css";

export default function Navbar() {
  const [isOpen, setIsOpen] = useState(false);
  const pathname = usePathname();

  const toggleNavbar = () => {
    setIsOpen(!isOpen);
  };

  const closeNavbar = () => {
    setIsOpen(false);
  };

  const isActive = (path) => pathname === path;

  return (
    <nav className={`navbar navbar-expand-lg navbar-light px-4 fixed-top shadow-sm ${styles.navbar}`}>
      <div className="container-fluid">
        <Link href="/" className={`navbar-brand me-4 ${styles.navbarBrand}`} onClick={closeNavbar}>
          <Image src="/safecity.jpeg" width={65} height={65} alt="SafeCity Logo" />
        </Link>
        
        {/* Mobile hamburger button */}
        <button
          className={`navbar-toggler ${styles.navbarToggler}`}
          type="button"
          onClick={toggleNavbar}
          aria-controls="navbarNav"
          aria-expanded={isOpen}
          aria-label="Toggle navigation"
        >
          <span className={`navbar-toggler-icon ${styles.navbarTogglerIcon}`}></span>
        </button>

        {/* Collapsible navigation */}
        <div className={`collapse navbar-collapse ${styles.navbarCollapse} ${isOpen ? 'show' : ''}`} id="navbarNav">
          <ul className="navbar-nav ms-auto">
            <li className={`nav-item ${styles.navItem} ${isActive('/') ? styles.active : ''}`}>
              <Link href="/" className={`nav-link fs-5 fw-bold ${styles.navLink}`} onClick={closeNavbar}>
                <i className="bi bi-house-door me-2"></i> Home
              </Link>
            </li>
            <li className={`nav-item ${styles.navItem} ${isActive('/zone') ? styles.active : ''}`}>
              <Link href="/zone" className={`nav-link fs-5 fw-bold ${styles.navLink}`} onClick={closeNavbar}>
                <i className="bi bi-geo-alt me-2"></i> Zone
              </Link>
            </li>
            <li className={`nav-item ${styles.navItem} ${isActive('/streams') ? styles.active : ''}`}>
              <Link href="/streams" className={`nav-link fs-5 fw-bold ${styles.navLink}`} onClick={closeNavbar}>
                <i className="bi bi-camera-video me-2"></i> Streams
              </Link>
            </li>
            <li className={`nav-item ${styles.navItem} ${isActive('/live_view') ? styles.active : ''}`}>
              <Link href="/live_view" className={`nav-link fs-5 fw-bold ${styles.navLink}`} onClick={closeNavbar}>
                <i className="bi bi-eye me-2"></i> Live View
              </Link>
            </li>
            <li className={`nav-item ${styles.navItem} ${isActive('/dahua-fd') ? styles.active : ''}`}>
              <Link href="/dahua-fd" className={`nav-link fs-5 fw-bold ${styles.navLink}`} onClick={closeNavbar}>
                <i className="bi bi-building me-2"></i> Dahua FD
              </Link>
            </li>
            <li className={`nav-item ${styles.navItem} ${isActive('/dashboard') ? styles.active : ''}`}>
              <Link href="/dashboard" className={`nav-link fs-5 fw-bold ${styles.navLink}`} onClick={closeNavbar}>
                <i className="bi bi-speedometer2 me-2"></i> Dashboard
              </Link>
            </li>
          </ul>
        </div>
      </div>
    </nav>
  );
}
