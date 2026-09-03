import { useState } from "react";
import { DashboardSidebar, DashboardHeader } from "./AdminDashboard";
import { useLanguage } from "./LanguageContext";
import "./OffersPage.css";

// ===========================================================================
// Offer Card — individual card with spotlight interaction
// ===========================================================================

function OfferCard({ offer, isFocused, isDimmed, onMouseEnter, onMouseLeave, onToggle }) {
  const { t, language } = useLanguage();
  const cls = [
    "offer-card",
    isFocused  ? "offer-card--focused"  : "",
    isDimmed   ? "offer-card--dimmed"   : "",
  ].filter(Boolean).join(" ");

  const subcategoryText = offer.subcategoryKey
    ? t(offer.subcategoryKey)
    : (offer.subcategory || offer.section);

  const formattedDate = offer.isoDate
    ? new Date(offer.isoDate).toLocaleDateString(language === "fr" ? "fr-FR" : "en-US", {
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    : offer.date;

  return (
    <article
      className={cls}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
      onClick={onToggle}       /* tap-to-focus on touch devices */
      aria-expanded={isFocused}
      tabIndex={0}
      onFocus={onMouseEnter}
      onBlur={onMouseLeave}
    >
      {/* ── Resting content ────────────────────────────────── */}
      <div className="offer-card-body">
        <span className="offer-card-badge">
          {subcategoryText}
        </span>

        {/* Offer name remains strictly in its original form (proper noun) */}
        <h3 className="offer-card-name">{offer.name}</h3>

        <p className={`offer-card-hint${isFocused ? " hint-hidden" : ""}`}>
          {t("offers.hoverExplore")}
        </p>
      </div>

      {/* ── Stats panel — revealed on focus ────────────────── */}
      <div className={`offer-card-stats${isFocused ? " stats-visible" : ""}`}>
        <div className="offer-stat-divider" />

        <div className="offer-stat-row">
          <span className="offer-stat-label">{t("offers.published")}</span>
          <span className="offer-stat-value">{formattedDate}</span>
        </div>

        <div className="offer-stat-row">
          <span className="offer-stat-label">{t("offers.enrolled")}</span>
          <span className="offer-stat-value offer-stat-number">
            {(offer.enrolledCount !== undefined ? offer.enrolledCount : (offer.customers ?? 0)).toLocaleString()}
          </span>
        </div>

        <div className="offer-stat-row">
          <span className="offer-stat-label">{t("offers.status")}</span>
          <span className="offer-status-badge offer-status--active">
            <span className="offer-status-dot" aria-hidden="true" />
            {t("contractStatus.statuses.active.label")}
          </span>
        </div>
      </div>

      {/* Orange accent bar at card bottom */}
      <div className="offer-card-accent" aria-hidden="true" />
    </article>
  );
}

// ===========================================================================
// Offer Section — manages spotlight state across sibling cards
// ===========================================================================

export function OfferSection({ title, description, icon: Icon, offers }) {
  const [hoveredId, setHoveredId] = useState(null);
  const { t } = useLanguage();

  const handleEnter = (id) => setHoveredId(id);
  const handleLeave = ()  => setHoveredId(null);
  const handleToggle = (id) =>
    setHoveredId((prev) => (prev === id ? null : id));

  const countText = offers.length === 1
    ? t("offers.offersCount", { count: offers.length })
    : t("offers.offersCountPlural", { count: offers.length });

  return (
    <section className="offer-section animate-scale-in">
      {/* Section header */}
      <div className="offer-section-header">
        <div className="offer-section-title-group">
          {Icon && (
            <div className="offer-section-icon-wrap" aria-hidden="true">
              <Icon />
            </div>
          )}
          <div>
            <h2 className="offer-section-title">{title}</h2>
            {description && (
              <p className="offer-section-desc">{description}</p>
            )}
          </div>
        </div>
        <span className="offer-section-count" aria-label={countText}>
          {countText}
        </span>
      </div>

      {/* Card grid */}
      <div
        className={`offer-grid${hoveredId ? " has-focus" : ""}`}
        onMouseLeave={handleLeave}
      >
        {offers.map((offer) => (
          <OfferCard
            key={offer.id}
            offer={offer}
            isFocused={hoveredId === offer.id}
            isDimmed={hoveredId !== null && hoveredId !== offer.id}
            onMouseEnter={() => handleEnter(offer.id)}
            onMouseLeave={handleLeave}
            onToggle={() => handleToggle(offer.id)}
          />
        ))}
      </div>
    </section>
  );
}

// ===========================================================================
// Offers Page Layout — shared shell (header + sidebar + scrollable main)
// ===========================================================================

export function OffersPageLayout({ title, subtitle, totalCount, children }) {
  const loginId = sessionStorage.getItem("loginId");
  const { t } = useLanguage();

  const totalText = totalCount === 1
    ? t("offers.offersActive", { count: totalCount })
    : t("offers.offersActivePlural", { count: totalCount });

  return (
    <div className="dashboard-root">
      <DashboardHeader loginId={loginId} />

      <div className="dashboard-body">
        <DashboardSidebar activeItem="available-offers" />

        <main className="dashboard-main" aria-label={`${title} Content Area`}>
          <div className="offers-content-inner">

            {/* Page header */}
            <header className="offers-page-header">
              <div className="offers-page-header-text">
                <h1 className="offers-page-title">{title}</h1>
                <p className="offers-page-subtitle">{subtitle}</p>
              </div>
              <div className="offers-page-header-meta">
                <span className="offers-total-badge">
                  <span className="offers-total-dot" aria-hidden="true" />
                  {totalText}
                </span>
              </div>
            </header>

            {/* Sections injected by each page */}
            <div className="offers-sections-stack">
              {children}
            </div>

          </div>
        </main>
      </div>
    </div>
  );
}
