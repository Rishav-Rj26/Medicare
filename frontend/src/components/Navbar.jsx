import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth, useClerk, UserButton } from "@clerk/react";
import { LogIn, Menu, ShieldCheck, Stethoscope, X } from "lucide-react";
import logo from "../assets/logo.png";
import { navbarStyles } from "../assets/dummyStyles";
import {
  DOCTOR_TOKEN_KEY,
  getDoctorIdFromToken,
  getDoctorToken,
} from "../utils/api";

const Navbar = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [showNavbar, setShowNavbar] = useState(true);
  const lastScrollY = useRef(0);
  const [isDoctorLoggedIn, setIsDoctorLoggedIn] = useState(() =>
    Boolean(getDoctorToken())
  );

  const location = useLocation();
  const navRef = useRef(null);
  const clerk = useClerk();
  const { isSignedIn } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    const handleScroll = () => {
      const currentScrollY = window.scrollY;
      const shouldShow =
        currentScrollY <= lastScrollY.current || currentScrollY <= 80;
      setShowNavbar((wasShowing) =>
        wasShowing === shouldShow ? wasShowing : shouldShow
      );
      lastScrollY.current = currentScrollY;
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === DOCTOR_TOKEN_KEY) {
        setIsDoctorLoggedIn(Boolean(e.newValue));
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (isOpen && navRef.current && !navRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isOpen]);

  const navItems = [
    { label: "Home", href: "/" },
    { label: "Doctors", href: "/doctors" },
    { label: "Services", href: "/services" },
    { label: "Appointments", href: "/appointments" },
    { label: "Contact", href: "/contact" },
  ];

  const handleDoctorAdminClick = () => {
    const docId = isDoctorLoggedIn ? getDoctorIdFromToken() : null;
    navigate(docId ? `/doctor-admin/${docId}` : "/doctor-admin/login");
    setIsOpen(false);
  };

  const handlePatientLogin = () => {
    setIsOpen(false);
    clerk.openSignIn();
  };

  return (
    <header
      ref={navRef}
      className={`${navbarStyles.navbarContainer} ${
        showNavbar ? navbarStyles.navbarVisible : navbarStyles.navbarHidden
      }`}
    >
      <div className={navbarStyles.navbarBorder} />
      <div className={navbarStyles.contentWrapper}>
        <div className={navbarStyles.flexContainer}>
          {/* Logo */}
          <Link to="/" className={navbarStyles.logoLink}>
            <div className={navbarStyles.logoContainer}>
              <div className={navbarStyles.logoImageWrapper}>
                <img
                  src={logo}
                  alt="Medicare Logo"
                  className={navbarStyles.logoImage}
                />
              </div>
            </div>
            <div className={navbarStyles.logoTextContainer}>
              <div className={navbarStyles.logoTitle}>Medicare</div>
              <div className={navbarStyles.logoSubtitle}>Healthcare Portal</div>
            </div>
          </Link>

          {/* Desktop nav */}
          <nav className={navbarStyles.desktopNav} aria-label="Main navigation">
            <div className={navbarStyles.navItemsContainer}>
              {navItems.map((item) => {
                const isActive = location.pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    to={item.href}
                    className={`${navbarStyles.navItem} ${
                      isActive
                        ? navbarStyles.navItemActive
                        : navbarStyles.navItemInactive
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </div>
          </nav>

          {/* Right actions */}
          <div className={navbarStyles.rightContainer}>
            <button
              type="button"
              onClick={handleDoctorAdminClick}
              className={navbarStyles.doctorAdminButton}
            >
              {isDoctorLoggedIn ? (
                <ShieldCheck className={navbarStyles.doctorAdminIcon} />
              ) : (
                <Stethoscope className={navbarStyles.doctorAdminIcon} />
              )}
              <span className={navbarStyles.doctorAdminText}>
                {isDoctorLoggedIn ? "Doctor Portal" : "Doctor Admin"}
              </span>
            </button>

            {isSignedIn ? (
              <div className="hidden lg:flex items-center">
                <UserButton />
              </div>
            ) : (
              <button
                type="button"
                onClick={handlePatientLogin}
                className={navbarStyles.loginButton}
              >
                <LogIn className={navbarStyles.loginIcon} />
                <span>Login</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setIsOpen((prev) => !prev)}
              className={navbarStyles.mobileToggle}
              aria-label="Toggle navigation menu"
              aria-expanded={isOpen}
            >
              {isOpen ? (
                <X className={navbarStyles.toggleIcon} />
              ) : (
                <Menu className={navbarStyles.toggleIcon} />
              )}
            </button>
          </div>
        </div>

        {/* Mobile menu */}
        {isOpen && (
          <div className={navbarStyles.mobileMenu}>
            {navItems.map((item) => {
              const isActive = location.pathname === item.href;
              return (
                <Link
                  key={item.href}
                  to={item.href}
                  onClick={() => setIsOpen(false)}
                  className={`${navbarStyles.mobileMenuItem} ${
                    isActive
                      ? navbarStyles.mobileMenuItemActive
                      : navbarStyles.mobileMenuItemInactive
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}

            <button
              type="button"
              onClick={handleDoctorAdminClick}
              className={navbarStyles.mobileDoctorAdminButton}
            >
              {isDoctorLoggedIn ? (
                <ShieldCheck className={navbarStyles.doctorAdminIcon} />
              ) : (
                <Stethoscope className={navbarStyles.doctorAdminIcon} />
              )}
              <span>{isDoctorLoggedIn ? "Doctor Portal" : "Doctor Admin"}</span>
            </button>

            <div className={navbarStyles.mobileLoginContainer}>
              {isSignedIn ? (
                <div className="flex items-center justify-between px-4 py-2 rounded-lg bg-emerald-50">
                  <span className="text-sm font-semibold text-emerald-800">
                    Account
                  </span>
                  <UserButton />
                </div>
              ) : (
                <button
                  type="button"
                  onClick={handlePatientLogin}
                  className={navbarStyles.mobileLoginButton}
                >
                  <LogIn className={navbarStyles.loginIcon} />
                  <span>Login</span>
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      <style>{navbarStyles.animationStyles}</style>
    </header>
  );
};

export default Navbar;
