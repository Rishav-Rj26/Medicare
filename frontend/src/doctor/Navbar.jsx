import { useMemo, useState } from "react";
import { NavLink, useLocation, useNavigate, useParams } from "react-router-dom";
import { Calendar, Edit, Home, LogOut, Menu, X } from "lucide-react";
import logo from "../assets/logo.png";
import { navbarStylesDr } from "../assets/dummyStyles";
import { clearDoctorToken } from "../utils/api";

const Navbar = () => {
  const params = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);

  const doctorId = useMemo(() => {
    if (params?.id) return params.id;
    const m = location.pathname.match(/\/doctor-admin\/([^/]+)/);
    if (m) return m[1];
    return null;
  }, [params, location.pathname]);

  const basePath = doctorId
    ? `/doctor-admin/${doctorId}`
    : "/doctor-admin/login";

  const navItems = [
    { name: "Dashboard", to: `${basePath}`, Icon: Home, end: true },
    { name: "Appointments", to: `${basePath}/appointments`, Icon: Calendar },
    { name: "Edit Profile", to: `${basePath}/profile/edit`, Icon: Edit },
  ];

  const handleLogout = () => {
    clearDoctorToken();
    setIsOpen(false);
    navigate("/doctor-admin/login", { replace: true });
  };

  return (
    <>
      <nav className={navbarStylesDr.navContainer}>
        <div className={navbarStylesDr.leftBrand}>
          <div className={navbarStylesDr.logoContainer}>
            <img
              src={logo}
              alt="Medicare Logo"
              className={navbarStylesDr.logoImage}
            />
          </div>
          <div className={navbarStylesDr.brandTextContainer}>
            <div className={navbarStylesDr.brandTitle}>Medicare</div>
            <div className={navbarStylesDr.brandSubtitle}>Doctor Admin</div>
          </div>
        </div>

        <div className={navbarStylesDr.desktopMenu}>
          <div className={navbarStylesDr.desktopMenuItems}>
            {navItems.map(({ name, to, Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  `${navbarStylesDr.baseLink} ${
                    isActive
                      ? navbarStylesDr.activeLink
                      : navbarStylesDr.inactiveLink
                  }`
                }
              >
                <span className={navbarStylesDr.linkContent}>
                  <Icon size={16} className={navbarStylesDr.linkIcon} />
                  <span className={navbarStylesDr.linkText}>{name}</span>
                </span>
              </NavLink>
            ))}
          </div>
        </div>

        <div className={navbarStylesDr.rightActions}>
          <button
            type="button"
            onClick={handleLogout}
            className={navbarStylesDr.logoutButtonDesktop}
          >
            <LogOut size={16} />
            <span>Logout</span>
          </button>

          <button
            type="button"
            onClick={() => setIsOpen((s) => !s)}
            className={navbarStylesDr.hamburgerButtonMd}
            aria-label="Toggle menu"
          >
            {isOpen ? <X size={20} /> : <Menu size={20} />}
          </button>

          <button
            type="button"
            onClick={() => setIsOpen((s) => !s)}
            className={navbarStylesDr.hamburgerButtonLg}
            aria-label="Toggle menu"
          >
            {isOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </nav>

      <div className={navbarStylesDr.mobileMenuContainer(isOpen)}>
        <div className={navbarStylesDr.mobileMenuContent}>
          {navItems.map(({ name, to, Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              onClick={() => setIsOpen(false)}
              className={({ isActive }) =>
                `${navbarStylesDr.mobileBaseLink} ${
                  isActive
                    ? navbarStylesDr.mobileActiveLink
                    : navbarStylesDr.mobileInactiveLink
                }`
              }
            >
              <Icon size={18} />
              <span>{name}</span>
            </NavLink>
          ))}

          <button
            type="button"
            onClick={handleLogout}
            className={navbarStylesDr.mobileLogoutButton}
          >
            <span className={navbarStylesDr.mobileLogoutContent}>
              <LogOut size={16} />
              <span>Logout</span>
            </span>
          </button>
        </div>
      </div>

      <div className={navbarStylesDr.spacer} />
    </>
  );
};

export default Navbar;
