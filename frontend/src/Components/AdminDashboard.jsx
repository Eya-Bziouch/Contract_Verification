import { useState, useEffect, useCallback, useRef } from "react";
import { useTheme } from "./ThemeContext";
import { useLanguage } from "./LanguageContext";
import "./AdminDashboard.css";
import { navigate } from "../utils/navigate";
import ContractStatusCard from "./ContractStatusCard";
import LanguageSwitcher from "./LanguageSwitcher";
import { useCart } from "./CartContext";
import CartPanel from "./CartPanel";

const API_BASE = "http://localhost:8080";

// ===========================================================================
// SVG Icons
// ===========================================================================

function IconUser() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
         strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="8" r="4" />
      <path d="M4 20c0-4 3.6-7 8-7s8 3 8 7" />
    </svg>
  );
}

function IconShoppingCart() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
         strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="9" cy="21" r="1" />
      <circle cx="20" cy="21" r="1" />
      <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
    </svg>
  );
}

function IconSun() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
         strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="5" />
      <line x1="12" y1="1" x2="12" y2="3" />
      <line x1="12" y1="21" x2="12" y2="23" />
      <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
      <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
      <line x1="1" y1="12" x2="3" y2="12" />
      <line x1="21" y1="12" x2="23" y2="12" />
      <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
      <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
    </svg>
  );
}

function IconMoon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
         strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
    </svg>
  );
}

function IconMenu() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
         strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <line x1="3" y1="6"  x2="21" y2="6"  />
      <line x1="3" y1="12" x2="21" y2="12" />
      <line x1="3" y1="18" x2="21" y2="18" />
    </svg>
  );
}

function IconDashboard() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
         strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="3" width="7" height="7" rx="1" />
      <rect x="14" y="3" width="7" height="7" rx="1" />
      <rect x="14" y="14" width="7" height="7" rx="1" />
      <rect x="3" y="14" width="7" height="7" rx="1" />
    </svg>
  );
}

function IconUsers() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
         strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  );
}

function IconOffers() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
         strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <polyline points="14 2 14 8 20 8" />
      <line x1="16" y1="13" x2="8" y2="13" />
      <line x1="16" y1="17" x2="8" y2="17" />
    </svg>
  );
}

function IconChevronRight() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"
         strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polyline points="9 18 15 12 9 6" />
    </svg>
  );
}

function IconSmartphone() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
         strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="5" y="2" width="14" height="20" rx="2" ry="2" />
      <line x1="12" y1="18" x2="12.01" y2="18" strokeWidth="2.5" />
    </svg>
  );
}

function IconWifi() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
         strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 12.55a11 11 0 0 1 14.08 0" />
      <path d="M1.42 9a16 16 0 0 1 21.16 0" />
      <path d="M8.53 16.11a6 6 0 0 1 6.95 0" />
      <circle cx="12" cy="20" r="1" fill="currentColor" />
    </svg>
  );
}

function IconTrendingUp() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"
         strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" width="14" height="14">
      <polyline points="23 6 13.5 15.5 8.5 10.5 1 18" />
      <polyline points="17 6 23 6 23 12" />
    </svg>
  );
}

function IconActivity() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
         strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
    </svg>
  );
}

// ===========================================================================
// Sidebar — exported so offer pages can reuse the same sidebar shell
// ===========================================================================

export function DashboardSidebar({ activeItem }) {
  const [expanded, setExpanded] = useState(false);
  const { t } = useLanguage();
  const currentPath = window.location.pathname;
  const isOffersPath = currentPath.startsWith("/offers");

  return (
    <aside
      className={`dashboard-sidebar${expanded ? " sidebar-expanded" : ""}`}
      onMouseEnter={() => setExpanded(true)}
      onMouseLeave={() => setExpanded(false)}
      aria-label="Navigation sidebar"
    >
      <div className="sidebar-menu-icon" aria-hidden="true">
        <IconMenu />
      </div>

      <nav className="sidebar-nav">
        {/* Dashboard */}
        <a
          href="/admin"
          className={`sidebar-nav-item${activeItem === "dashboard" ? " nav-item-active" : ""}`}
          onClick={(e) => { e.preventDefault(); navigate("/admin"); }}
          aria-current={activeItem === "dashboard" ? "page" : undefined}
        >
          <span className="nav-item-icon"><IconDashboard /></span>
          <span className="nav-item-label">{t("nav.dashboard")}</span>
        </a>


        {/* Gestion Clients */}
        <a
          href="/admin/clients"
          className={`sidebar-nav-item${activeItem === "clients" ? " nav-item-active" : ""}`}
          onClick={(e) => { e.preventDefault(); navigate("/admin/clients"); }}
          aria-current={activeItem === "clients" ? "page" : undefined}
        >
          <span className="nav-item-icon"><IconUsers /></span>
          <span className="nav-item-label">{t("nav.clients")}</span>
        </a>

        {/* Available Offers — parent + submenu group */}
        <div className={`sidebar-offers-group${isOffersPath ? " offers-active" : ""}`}>
          <button
            type="button"
            className={`sidebar-nav-item sidebar-nav-btn${
              activeItem === "available-offers" ? " nav-item-active" : ""
            }`}
            onClick={() => navigate("/offers/mobile")}
            aria-expanded={isOffersPath}
          >
            <span className="nav-item-icon"><IconOffers /></span>
            <span className="nav-item-label nav-item-label--row">
              {t("nav.availableOffers")}
              <span className="nav-chevron" aria-hidden="true">
                <IconChevronRight />
              </span>
            </span>
          </button>

          <div className="sidebar-submenu" role="group" aria-label="Offers submenu">
            <button
              type="button"
              className={`sidebar-subitem${
                currentPath === "/offers/mobile" ? " subitem-active" : ""
              }`}
              onClick={() => navigate("/offers/mobile")}
            >
              <span className="nav-item-icon"><IconSmartphone /></span>
              <span className="nav-item-label">{t("nav.mobileOffers")}</span>
            </button>
            <button
              type="button"
              className={`sidebar-subitem${
                currentPath === "/offers/internet" ? " subitem-active" : ""
              }`}
              onClick={() => navigate("/offers/internet")}
            >
              <span className="nav-item-icon"><IconWifi /></span>
              <span className="nav-item-label">{t("nav.internetOffers")}</span>
            </button>
          </div>
        </div>

        {/* Contract History */}
        <a
          href="/admin/history"
          className={`sidebar-nav-item${activeItem === "history" ? " nav-item-active" : ""}`}
          onClick={(e) => { e.preventDefault(); navigate("/admin/history"); }}
          aria-current={activeItem === "history" ? "page" : undefined}
        >
          <span className="nav-item-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
                 strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <circle cx="12" cy="12" r="10" />
              <polyline points="12 6 12 12 16 14" />
            </svg>
          </span>
          <span className="nav-item-label">{t("nav.history")}</span>
        </a>
      </nav>
    </aside>
  );
}

// ===========================================================================
// Customer Sidebar — identical sleek design, transitions, and icons
// ===========================================================================

export function CustomerSidebar({ activeItem }) {
  const [expanded, setExpanded] = useState(false);
  const { t } = useLanguage();

  return (
    <aside
      className={`dashboard-sidebar${expanded ? " sidebar-expanded" : ""}`}
      onMouseEnter={() => setExpanded(true)}
      onMouseLeave={() => setExpanded(false)}
      aria-label="Customer navigation sidebar"
    >
      <div className="sidebar-menu-icon" aria-hidden="true">
        <IconMenu />
      </div>

      <nav className="sidebar-nav">
        {/* Dashboard */}
        <a
          href="/customer/dashboard"
          className={`sidebar-nav-item${activeItem === "dashboard" ? " nav-item-active" : ""}`}
          onClick={(e) => { e.preventDefault(); navigate("/customer/dashboard"); }}
          aria-current={activeItem === "dashboard" ? "page" : undefined}
          title={t("nav.myDashboard")}
        >
          <span className="nav-item-icon"><IconDashboard /></span>
          <span className="nav-item-label">{t("nav.myDashboard")}</span>
        </a>

        {/* Mon Profil */}
        <a
          href="/customer/profile"
          className={`sidebar-nav-item${activeItem === "profile" ? " nav-item-active" : ""}`}
          onClick={(e) => { e.preventDefault(); navigate("/customer/profile"); }}
          aria-current={activeItem === "profile" ? "page" : undefined}
          title={t("nav.myProfile")}
        >
          <span className="nav-item-icon"><IconUser /></span>
          <span className="nav-item-label">{t("nav.myProfile")}</span>
        </a>

        {/* Mes Contrats */}
        <a
          href="/customer/contracts"
          className={`sidebar-nav-item${activeItem === "contracts" ? " nav-item-active" : ""}`}
          onClick={(e) => { e.preventDefault(); navigate("/customer/contracts"); }}
          aria-current={activeItem === "contracts" ? "page" : undefined}
          title={t("nav.myContracts")}
        >
          <span className="nav-item-icon"><IconOffers /></span>
          <span className="nav-item-label">{t("nav.myContracts")}</span>
        </a>
      </nav>
    </aside>
  );
}

function IconChevronDown() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"
         strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polyline points="6 9 12 15 18 9" />
    </svg>
  );
}

function IconLogOut() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
         strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
      <polyline points="16 17 21 12 16 7" />
      <line x1="21" y1="12" x2="9" y2="12" />
    </svg>
  );
}

// ===========================================================================
// Header — exported so offer pages can reuse the same header shell
// ===========================================================================

export function DashboardHeader({ loginId }) {
  const [cartOpen, setCartOpen] = useState(false);
  const { pendingCount } = useCart();
  const { theme, toggleTheme } = useTheme();
  const { t } = useLanguage();

  // ── Profile label & role logic ─────────────────────────────────────────────
  const role     = sessionStorage.getItem("role");
  const userName = sessionStorage.getItem("userName");
  const isClient = role === "CLIENT" || role === "CUSTOMER";

  let profileLabel;
  if (role === "ADMIN") {
    profileLabel = t("header.adminSpace");
  } else {
    profileLabel = userName || loginId || t("header.customerPortal");
  }

  // ── Dropdown state ─────────────────────────────────────────────────────────
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const wrapperRef = useRef(null);

  // Close on outside click
  useEffect(() => {
    if (!dropdownOpen) return;
    const handleOutside = (e) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [dropdownOpen]);

  // Close on Escape
  useEffect(() => {
    if (!dropdownOpen) return;
    const handleKey = (e) => {
      if (e.key === "Escape") setDropdownOpen(false);
    };
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [dropdownOpen]);

  const handleLogout = () => {
    sessionStorage.clear();
    window.location.href = "/";
  };

  return (
    <header className="dashboard-header">
      {/* Left side: Profile dropdown */}
      <div className="header-left">
        <div
          ref={wrapperRef}
          className="profile-dropdown-wrapper"
          onMouseEnter={() => setDropdownOpen(true)}
          onMouseLeave={() => setDropdownOpen(false)}
        >
          {/* Trigger pill */}
          <button
            type="button"
            className={`header-admin-account${dropdownOpen ? " account-active" : ""}${isClient ? " header-client-account" : ""}`}
            onClick={() => setDropdownOpen((prev) => !prev)}
            aria-haspopup="menu"
            aria-expanded={dropdownOpen}
            aria-label="Profile menu"
          >
            <span className="header-admin-icon"><IconUser /></span>
            <span className="header-admin-label">{profileLabel}</span>
            <span className={`profile-chevron${dropdownOpen ? " chevron-open" : ""}`}>
              <IconChevronDown />
            </span>
          </button>

          {/* Dropdown menu */}
          <div
            className={`profile-dropdown-menu${dropdownOpen ? " dropdown-open" : ""}`}
            role="menu"
            aria-label="Profile options"
          >
            <div className="dropdown-menu-user-info">
              <span className={`dropdown-menu-role${isClient ? " role-client-badge" : ""}`}>
                {role === "ADMIN" ? t("header.administrator") : t("header.client")}
              </span>
              <span className="dropdown-menu-id">{loginId}</span>
            </div>

            <div className="dropdown-menu-divider" />

            {isClient && (
              <>
                <button
                  type="button"
                  className="dropdown-menu-item"
                  role="menuitem"
                  onClick={() => {
                    setDropdownOpen(false);
                    navigate("/customer/profile");
                  }}
                >
                  <span className="dropdown-item-icon">👤</span>
                  <span>{t("header.myProfile")}</span>
                </button>

                <button
                  type="button"
                  className="dropdown-menu-item"
                  role="menuitem"
                  onClick={() => {
                    setDropdownOpen(false);
                    navigate("/customer/contracts");
                  }}
                >
                  <span className="dropdown-item-icon">📋</span>
                  <span>{t("header.myContracts")}</span>
                </button>

                <div className="dropdown-menu-divider" />
              </>
            )}

            <button
              type="button"
              className="dropdown-menu-item dropdown-menu-item--danger"
              role="menuitem"
              onClick={handleLogout}
            >
              <span className="dropdown-item-icon"><IconLogOut /></span>
              <span>{t("header.logout")}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Right side: Portal Badge (client only), Language Switcher, Cart Icon (admin only) & Theme Toggle */}
      <div className="header-right">
        {isClient && (
          <div className="header-portal-tag">
            <span className="portal-tag-dot" />
            <span>{t("header.customerPortal")}</span>
          </div>
        )}

        <LanguageSwitcher />

        {!isClient && (
          <button
            type="button"
            className="header-icon-btn header-cart-btn"
            onClick={() => setCartOpen((p) => !p)}
            title={t("header.cartTitle")}
            aria-label={t("header.cartTitle")}
            aria-expanded={cartOpen}
          >
            <IconShoppingCart />
            {pendingCount > 0 && (
              <span className="cart-badge">{pendingCount}</span>
            )}
          </button>
        )}

        <button
          type="button"
          className="header-icon-btn theme-toggle-btn"
          onClick={toggleTheme}
          title={t(theme === "dark" ? "header.themeLight" : "header.themeDark")}
          aria-label={t(theme === "dark" ? "header.themeLight" : "header.themeDark")}
        >
          {theme === "dark" ? <IconSun /> : <IconMoon />}
        </button>
      </div>

      {/* Cart Panel slide-over */}
      {cartOpen && <CartPanel onClose={() => setCartOpen(false)} />}
    </header>
  );
}

// ===========================================================================
// User Growth Chart (SVG Spline Area)
// ===========================================================================

function UserGrowthChart({ data, theme }) {
  const [hoverIndex, setHoverIndex] = useState(null);
  const { t } = useLanguage();
  const containerRef = useRef(null);

  if (!data || data.length === 0) return null;

  const width = 800;
  const height = 240;
  const padLeft = 45;
  const padRight = 20;
  const padTop = 20;
  const padBottom = 35;
  const chartW = width - padLeft - padRight;
  const chartH = height - padTop - padBottom;

  const rawMax = Math.max(1, ...data.map((d) => d.users || 0));
  const maxY = rawMax <= 4 ? 4 : Math.ceil(rawMax * 1.2);

  const points = data.map((d, i) => {
    const x = padLeft + (i / (data.length - 1 || 1)) * chartW;
    const y = padTop + chartH - ((d.users || 0) / maxY) * chartH;
    return { x, y, ...d };
  });

  let linePath = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i === 0 ? 0 : i - 1];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2 < points.length ? i + 2 : points.length - 1];
    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;
    linePath += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }

  const baseline = height - padBottom;
  const lastX = points[points.length - 1].x.toFixed(1);
  const firstX = points[0].x.toFixed(1);
  const areaPath = `${linePath} L ${lastX} ${baseline} L ${firstX} ${baseline} Z`;

  const yTicks = [0, Math.round(maxY / 3), Math.round((maxY * 2) / 3), maxY];
  const gridLines = yTicks.map((val) => {
    const y = padTop + chartH - (val / maxY) * chartH;
    return { val, y };
  });

  const step = Math.max(1, Math.floor(data.length / 6));
  const xLabels = points.filter((_, i) => i % step === 0 || i === points.length - 1);

  const handleMouseMove = (e) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const ratio = mouseX / rect.width;
    const svgX = ratio * width;
    let nearestIdx = 0;
    let minDiff = Infinity;
    points.forEach((p, idx) => {
      const diff = Math.abs(p.x - svgX);
      if (diff < minDiff) { minDiff = diff; nearestIdx = idx; }
    });
    setHoverIndex(nearestIdx);
  };

  const handleMouseLeave = () => setHoverIndex(null);
  const activePoint = hoverIndex !== null ? points[hoverIndex] : null;
  const isLight = theme === "light";
  const gridStroke = isLight ? "#f0f1f3" : "rgba(255, 255, 255, 0.05)";
  const axisText  = isLight ? "#9ca3af" : "rgba(255, 255, 255, 0.45)";

  return (
    <div
      ref={containerRef}
      className="chart-container"
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{ cursor: "crosshair", position: "relative" }}
    >
      <svg
        viewBox={`0 0 ${width} ${height}`}
        style={{ width: "100%", height: "100%", overflow: "visible" }}
        preserveAspectRatio="none"
      >
        <defs>
          <linearGradient id="userAreaGradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%"   stopColor="#ff8c42" stopOpacity={0.45} />
            <stop offset="60%"  stopColor="#ffe66d" stopOpacity={0.12} />
            <stop offset="100%" stopColor="#ff8c42" stopOpacity={0.0}  />
          </linearGradient>
        </defs>

        {gridLines.map(({ val, y }, idx) => (
          <g key={idx}>
            <line x1={padLeft} y1={y} x2={width - padRight} y2={y}
              stroke={gridStroke} strokeDasharray="4 4" strokeWidth="1" />
            <text x={padLeft - 10} y={y + 4} textAnchor="end" fill={axisText}
              fontSize="11" fontFamily="var(--font-family)">{val}</text>
          </g>
        ))}

        <path d={areaPath} fill="url(#userAreaGradient)" />
        <path d={linePath} fill="none" stroke="#ff8c42" strokeWidth="3"
          strokeLinecap="round" strokeLinejoin="round"
          style={{ transition: "d 300ms ease" }} />

        {xLabels.map((p, idx) => (
          <text key={idx} x={p.x} y={height - 10} textAnchor="middle"
            fill={axisText} fontSize="11" fontFamily="var(--font-family)">
            {p.displayDate}
          </text>
        ))}

        {activePoint && (
          <g>
            <line x1={activePoint.x} y1={padTop} x2={activePoint.x} y2={baseline}
              stroke="rgba(255, 140, 66, 0.4)" strokeDasharray="3 3" strokeWidth="1.5" />
            <circle cx={activePoint.x} cy={activePoint.y} r="7" fill="rgba(255, 140, 66, 0.3)" />
            <circle cx={activePoint.x} cy={activePoint.y} r="4.5" fill="#ff8c42"
              stroke="#ffffff" strokeWidth="2" />
          </g>
        )}
      </svg>

      {activePoint && (
        <div
          className="custom-chart-tooltip"
          style={{
            position: "absolute",
            left: `${Math.min(Math.max(10, (activePoint.x / width) * 100), 85)}%`,
            top:  `${Math.max(10, (activePoint.y / height) * 100 - 30)}%`,
            transform: "translate(-50%, -100%)",
            pointerEvents: "none",
            zIndex: 10,
          }}
        >
          <div className="tooltip-date">{activePoint.displayDate}</div>
          <div className="tooltip-row">
            <span className="tooltip-label">
              <span className="tooltip-dot" />
              {t("userAnalytics.tooltipTotal")}
            </span>
            <span className="tooltip-val">{activePoint.users}</span>
          </div>
          <div className="tooltip-row">
            <span className="tooltip-label">{t("userAnalytics.tooltipNew")}</span>
            <span className="tooltip-val">+{activePoint.newUsers || 0}</span>
          </div>
        </div>
      )}
    </div>
  );
}

// ===========================================================================
// Users Analytics Card
// ===========================================================================

function UsersAnalyticsCard() {
  const [days, setDays] = useState(7);
  const [data, setData] = useState([]);
  const [totalUsers, setTotalUsers] = useState(0);
  const [percentageChange, setPercentageChange] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const { theme } = useTheme();
  const { t } = useLanguage();

  const fetchAnalytics = useCallback(async (selectedDays) => {
    setLoading(true);
    setError(false);
    try {
      const res = await fetch(`${API_BASE}/api/admin/clients/registrations?days=${selectedDays}`);
      if (res.ok) {
        const json = await res.json();
        setData(json.data || []);
        setTotalUsers(json.totalUsers ?? 0);
        setPercentageChange(json.percentageChange ?? 0);
      } else {
        const countRes = await fetch(`${API_BASE}/api/admin/clients/count`);
        if (countRes.ok) {
          const countJson = await countRes.json();
          const count = countJson.count ?? 0;
          setTotalUsers(count);
          setPercentageChange(0);
          const fallbackData = [];
          const now = new Date();
          for (let i = selectedDays - 1; i >= 0; i--) {
            const d = new Date(now);
            d.setDate(d.getDate() - i);
            const monthStr = d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
            fallbackData.push({
              date: d.toISOString().split("T")[0],
              displayDate: monthStr,
              users: count,
              newUsers: 0,
            });
          }
          setData(fallbackData);
        } else {
          throw new Error("Unable to fetch analytics");
        }
      }
    } catch (err) {
      console.error("Failed to load user analytics:", err);
      setError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchAnalytics(days); }, [days, fetchAnalytics]);

  const handlePeriodChange = (newDays) => {
    if (newDays !== days) setDays(newDays);
  };

  return (
    <section className="users-analytics-card animate-scale-in" aria-label={t("userAnalytics.title")}>
      <div className="analytics-header">
        <div className="analytics-title-group">
          <div className="analytics-title-icon"><IconActivity /></div>
          <div className="analytics-title-text">
            <h2>{t("userAnalytics.title")}</h2>
            <p>{t("userAnalytics.subtitle")}</p>
          </div>
        </div>

        <div className="period-selector" role="group" aria-label="Time period selector">
          {[7, 30, 90].map((d) => (
            <button
              key={d}
              type="button"
              className={`period-btn${days === d ? " period-active" : ""}`}
              onClick={() => handlePeriodChange(d)}
            >
              {t("userAnalytics.daysBtn", { days: d })}
            </button>
          ))}
        </div>
      </div>

      <div className="analytics-kpi-banner">
        <div className="kpi-main">
          <span className="kpi-number">{totalUsers}</span>
          <div className="kpi-meta">
            <span className={`kpi-badge${percentageChange > 0 ? " positive" : " neutral"}`}>
              <IconTrendingUp />
              {percentageChange >= 0 ? `+${percentageChange}%` : `${percentageChange}%`}
            </span>
            <span className="kpi-label">{t("userAnalytics.vsDays", { days })}</span>
          </div>
        </div>
        <div className="kpi-sub-stats">
          <div className="sub-stat-item">
            <span className="sub-stat-label">{t("userAnalytics.totalRegistered")}</span>
            <span className="sub-stat-value">{t("userAnalytics.usersCount", { count: totalUsers })}</span>
          </div>
          <div className="sub-stat-item">
            <span className="sub-stat-label">{t("userAnalytics.timeWindow")}</span>
            <span className="sub-stat-value">{t("userAnalytics.lastDays", { days })}</span>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="analytics-loading">
          <div className="analytics-spinner" />
          <span style={{ fontSize: "0.85rem", color: "var(--dash-text-muted)" }}>
            {t("userAnalytics.loading")}
          </span>
        </div>
      ) : error ? (
        <div className="analytics-error">
          <span>{t("userAnalytics.error")}</span>
          <button type="button" className="retry-btn" onClick={() => fetchAnalytics(days)}>
            {t("common.retry")}
          </button>
        </div>
      ) : (
        <UserGrowthChart data={data} theme={theme} />
      )}

      <div className="chart-footer-note">
        <div className="footer-status-pill">
          <span className="status-dot" />
          <span>{t("userAnalytics.dbStatus")}</span>
        </div>
        <div>
          {totalUsers === 0
            ? t("userAnalytics.noRegistrations")
            : t("userAnalytics.showingTrends", { days })}
        </div>
      </div>

      <div className="users-card-accent" />
    </section>
  );
}

// ===========================================================================
// Admin Dashboard — default export (auth handled by RequireAuth in App.jsx)
// ===========================================================================

export default function AdminDashboard() {
  const loginId = sessionStorage.getItem("loginId");

  return (
    <div className="dashboard-root">
      <DashboardHeader loginId={loginId} />
      <div className="dashboard-body">
        <DashboardSidebar activeItem="dashboard" />
        <main className="dashboard-main" aria-label="Dashboard Content Area">
          <div className="dashboard-content">
            <UsersAnalyticsCard />
            <ContractStatusCard />
          </div>
        </main>
      </div>
    </div>
  );
}
