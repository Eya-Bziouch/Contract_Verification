import { useState, useEffect, useCallback, useMemo } from "react";
import { useTheme } from "./ThemeContext";
import { useLanguage } from "./LanguageContext";
import "./ContractStatusCard.css";

const API_BASE = "http://localhost:8080";

// ---------------------------------------------------------------------------
// Status Base Configuration (Colors and IDs) — 3 Statuses: Pending, Active, Cancelled
// ---------------------------------------------------------------------------
export const STATUS_META = {
  pending: {
    key: "pending",
    color: "#FF6600", // Orange - indicates action needed
    lightColor: "#FF8533",
    bgSoft: "rgba(255, 102, 0, 0.12)",
    badgeBorder: "rgba(255, 102, 0, 0.3)",
  },
  active: {
    key: "active",
    color: "#4CAF50", // Green - healthy/active status
    lightColor: "#66BB6A",
    bgSoft: "rgba(76, 175, 80, 0.12)",
    badgeBorder: "rgba(76, 175, 80, 0.3)",
  },
  cancelled: {
    key: "cancelled",
    color: "#E74C3C", // Red - terminated status
    lightColor: "#EF5350",
    bgSoft: "rgba(231, 76, 60, 0.12)",
    badgeBorder: "rgba(231, 76, 60, 0.3)",
  },
};

export const STATUS_ORDER = ["pending", "active", "cancelled"];

// ---------------------------------------------------------------------------
// SVG Icons
// ---------------------------------------------------------------------------
function IconPieChart() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M21.21 15.89A10 10 0 1 1 8 2.83" />
      <path d="M22 12A10 10 0 0 0 12 2v10z" />
    </svg>
  );
}

function IconInfo() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      width="14"
      height="14"
    >
      <circle cx="12" cy="12" r="10" />
      <line x1="12" y1="16" x2="12" y2="12" />
      <line x1="12" y1="8" x2="12.01" y2="8" strokeWidth="2.5" />
    </svg>
  );
}

function IconFilter() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      width="13"
      height="13"
    >
      <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" />
    </svg>
  );
}

// ---------------------------------------------------------------------------
// Math / Geometry Helpers for Donut Arcs
// ---------------------------------------------------------------------------
function polarToCartesian(centerX, centerY, radius, angleInDegrees) {
  const angleInRadians = ((angleInDegrees - 90) * Math.PI) / 180.0;
  return {
    x: centerX + radius * Math.cos(angleInRadians),
    y: centerY + radius * Math.sin(angleInRadians),
  };
}

function describeDonutSegment(centerX, centerY, innerRadius, outerRadius, startAngle, endAngle) {
  const angleDiff = endAngle - startAngle;
  const clampedEndAngle = angleDiff >= 360 ? startAngle + 359.999 : endAngle;
  const startOuter = polarToCartesian(centerX, centerY, outerRadius, clampedEndAngle);
  const endOuter = polarToCartesian(centerX, centerY, outerRadius, startAngle);
  const startInner = polarToCartesian(centerX, centerY, innerRadius, startAngle);
  const endInner = polarToCartesian(centerX, centerY, innerRadius, clampedEndAngle);

  const largeArcFlag = clampedEndAngle - startAngle <= 180 ? "0" : "1";

  return [
    "M", startOuter.x.toFixed(2), startOuter.y.toFixed(2),
    "A", outerRadius, outerRadius, 0, largeArcFlag, 0, endOuter.x.toFixed(2), endOuter.y.toFixed(2),
    "L", startInner.x.toFixed(2), startInner.y.toFixed(2),
    "A", innerRadius, innerRadius, 0, largeArcFlag, 1, endInner.x.toFixed(2), endInner.y.toFixed(2),
    "Z",
  ].join(" ");
}

// ---------------------------------------------------------------------------
// Donut Chart Component
// ---------------------------------------------------------------------------
function DonutChart({
  data,
  total,
  isEmptyState,
  activeStatus,
  onHoverStatus,
  onSelectStatus,
  theme,
  statusConfigs,
}) {
  const { t } = useLanguage();
  const [tooltipPos, setTooltipPos] = useState({ x: 0, y: 0 });

  const size = 210;
  const center = size / 2;
  const outerRadius = 86;
  const innerRadius = 56;
  const hoveredOuterRadius = 92;
  const hoveredInnerRadius = 52;
  const gapDegrees = 3; // Gap between segments in degrees

  // Calculate segments geometry
  const segments = useMemo(() => {
    if (isEmptyState) {
      // 3 equal parts (120 deg each) for empty state visual
      let currentAngle = 0;
      const span = 360 / STATUS_ORDER.length;
      return STATUS_ORDER.map((key) => {
        const start = currentAngle + gapDegrees / 2;
        const end = currentAngle + span - gapDegrees / 2;
        const mid = currentAngle + span / 2;
        currentAngle += span;
        return {
          key,
          config: statusConfigs[key],
          count: 0,
          percentage: 0,
          displayPercentage: "0.0%",
          startAngle: start,
          endAngle: end,
          midAngle: mid,
          isGhost: true,
        };
      });
    }

    // Proportional data segments across 3 statuses
    const validEntries = STATUS_ORDER.map((key) => ({
      key,
      config: statusConfigs[key],
      count: data[key] || 0,
      percentage: total > 0 ? ((data[key] || 0) / total) * 100 : 0,
      displayPercentage:
        total > 0 ? (((data[key] || 0) / total) * 100).toFixed(1) + "%" : "0.0%",
    })).filter((item) => item.count > 0);

    let currentAngle = 0;
    const numSegments = validEntries.length;
    const effectiveGap = numSegments > 1 ? gapDegrees : 0;

    return validEntries.map((item) => {
      const angleSpan = (item.percentage / 100) * 360;
      const start = currentAngle + effectiveGap / 2;
      const end = currentAngle + angleSpan - effectiveGap / 2;
      const mid = currentAngle + angleSpan / 2;
      currentAngle += angleSpan;
      return {
        ...item,
        startAngle: start,
        endAngle: end,
        midAngle: mid,
        isGhost: false,
      };
    });
  }, [data, total, isEmptyState, statusConfigs]);

  const activeSegmentData = useMemo(() => {
    if (!activeStatus) return null;
    const found = segments.find((s) => s.key === activeStatus);
    if (found) return found;
    return {
      key: activeStatus,
      config: statusConfigs[activeStatus],
      count: data[activeStatus] || 0,
      percentage: total > 0 ? ((data[activeStatus] || 0) / total) * 100 : 0,
      displayPercentage:
        total > 0 ? (((data[activeStatus] || 0) / total) * 100).toFixed(1) + "%" : "0.0%",
    };
  }, [activeStatus, segments, data, total, statusConfigs]);

  const handleMouseMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setTooltipPos({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    });
  };

  const isLight = theme === "light";
  const bgRingColor = isLight ? "rgba(0, 0, 0, 0.04)" : "rgba(255, 255, 255, 0.04)";
  const bgRingBorder = isLight ? "rgba(0, 0, 0, 0.08)" : "rgba(255, 255, 255, 0.08)";
  const centerBg = isLight ? "#ffffff" : "#121212";

  return (
    <div
      className="donut-chart-wrapper"
      onMouseMove={handleMouseMove}
      onMouseLeave={() => onHoverStatus(null)}
      role="region"
      aria-label={t("contractStatus.title")}
    >
      <svg
        viewBox={`0 0 ${size} ${size}`}
        className="donut-chart-svg"
        preserveAspectRatio="xMidYMid meet"
      >
        <defs>
          {/* Subtle drop shadow filter for highlighted segments */}
          <filter id="segmentGlow" x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow dx="0" dy="2" stdDeviation="4" floodOpacity="0.35" />
          </filter>

          {/* Gradients for status segments */}
          {STATUS_ORDER.map((key) => (
            <linearGradient
              key={`grad-${key}`}
              id={`donutGrad-${key}`}
              x1="0%"
              y1="0%"
              x2="100%"
              y2="100%"
            >
              <stop offset="0%" stopColor={STATUS_META[key].lightColor} />
              <stop offset="100%" stopColor={STATUS_META[key].color} />
            </linearGradient>
          ))}
        </defs>

        {/* Outer Background Ring Guide */}
        <circle
          cx={center}
          cy={center}
          r={(outerRadius + innerRadius) / 2}
          fill="none"
          stroke={bgRingColor}
          strokeWidth={outerRadius - innerRadius}
        />
        <circle
          cx={center}
          cy={center}
          r={outerRadius}
          fill="none"
          stroke={bgRingBorder}
          strokeWidth="1"
          strokeDasharray={isEmptyState ? "4 4" : "none"}
        />
        <circle
          cx={center}
          cy={center}
          r={innerRadius}
          fill="none"
          stroke={bgRingBorder}
          strokeWidth="1"
        />

        {/* Donut Segments */}
        <g className="donut-segments-group">
          {segments.map((seg) => {
            const isHovered = activeStatus === seg.key;
            const isDimmed = activeStatus !== null && !isHovered;

            // When hovered, expand radius slightly
            const curOuter = isHovered ? hoveredOuterRadius : outerRadius;
            const curInner = isHovered ? hoveredInnerRadius : innerRadius;

            const pathD = describeDonutSegment(
              center,
              center,
              curInner,
              curOuter,
              seg.startAngle,
              seg.endAngle
            );

            return (
              <path
                key={seg.key}
                d={pathD}
                fill={seg.isGhost ? seg.config.color : `url(#donutGrad-${seg.key})`}
                opacity={
                  seg.isGhost
                    ? isHovered
                      ? 0.95
                      : isDimmed
                      ? 0.35
                      : 0.65
                    : isHovered
                    ? 1
                    : isDimmed
                    ? 0.35
                    : 0.92
                }
                filter={isHovered ? "url(#segmentGlow)" : "none"}
                className={`donut-segment segment-${seg.key}${
                  isHovered ? " segment-hovered" : ""
                }${isDimmed ? " segment-dimmed" : ""}`}
                onMouseEnter={() => onHoverStatus(seg.key)}
                onClick={() => onSelectStatus(seg.key)}
                tabIndex="0"
                role="button"
                aria-label={`${seg.config.fullName}: ${seg.count} (${seg.displayPercentage})`}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onSelectStatus(seg.key);
                  }
                }}
              />
            );
          })}
        </g>

        {/* Center Hole / Background Pill */}
        <circle
          cx={center}
          cy={center}
          r={innerRadius - 3}
          fill={centerBg}
          stroke={bgRingBorder}
          strokeWidth="1.5"
          className="donut-center-circle"
        />
      </svg>

      {/* Center Dynamic Metric Info (Overlay HTML for crisp typography) */}
      <div
        className={`donut-center-content${activeSegmentData ? " show-active-stat" : ""}`}
        onClick={() => onSelectStatus(null)}
        title={activeSegmentData ? t("common.clear") : t("contractStatus.totalContracts")}
      >
        {activeSegmentData ? (
          <>
            <span
              className="center-stat-dot"
              style={{ backgroundColor: activeSegmentData.config.color }}
            />
            <span className="center-stat-count">
              {activeSegmentData.count.toLocaleString()}
            </span>
            <span className="center-stat-label">{activeSegmentData.config.label}</span>
            <span className="center-stat-percent">
              {isEmptyState ? t("contractStatus.emptyState0") : activeSegmentData.displayPercentage}
            </span>
          </>
        ) : (
          <>
            <span className="center-total-number">{total.toLocaleString()}</span>
            <span className="center-total-label">{t("contractStatus.totalContracts")}</span>
            <span className="center-sub-note">
              {isEmptyState ? t("contractStatus.noActiveData") : t("contractStatus.distribution")}
            </span>
          </>
        )}
      </div>

      {/* Interactive Tooltip on Hover */}
      {activeSegmentData && (
        <div
          className="donut-tooltip custom-chart-tooltip animate-fade-in"
          style={{
            left: `${Math.min(Math.max(12, (tooltipPos.x / size) * 100), 88)}%`,
            top: `${Math.max(8, (tooltipPos.y / size) * 100 - 18)}%`,
          }}
        >
          <div className="tooltip-header">
            <span
              className="tooltip-swatch"
              style={{ backgroundColor: activeSegmentData.config.color }}
            />
            <span className="tooltip-title">{activeSegmentData.config.fullName}</span>
          </div>
          <div className="tooltip-row">
            <span className="tooltip-label">{t("contractStatus.countLabel")}</span>
            <span className="tooltip-val">{activeSegmentData.count.toLocaleString()}</span>
          </div>
          <div className="tooltip-row">
            <span className="tooltip-label">{t("contractStatus.shareLabel")}</span>
            <span
              className="tooltip-val"
              style={{ color: activeSegmentData.config.color }}
            >
              {isEmptyState ? t("contractStatus.emptyShare") : activeSegmentData.displayPercentage}
            </span>
          </div>
          <div className="tooltip-desc">{activeSegmentData.config.description}</div>
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Legend Component — 3 Statuses
// ---------------------------------------------------------------------------
function ContractStatusLegend({
  data,
  total,
  isEmptyState,
  activeStatus,
  selectedStatus,
  onHoverStatus,
  onSelectStatus,
  statusConfigs,
}) {
  const { t } = useLanguage();

  return (
    <div className="contract-legend-container" role="list" aria-label={t("contractStatus.statusBreakdown")}>
      {STATUS_ORDER.map((key) => {
        const config = statusConfigs[key];
        const count = data[key] || 0;
        const percentage =
          total > 0 ? ((count / total) * 100).toFixed(1) + "%" : "0.0%";
        const isHovered = activeStatus === key;
        const isSelected = selectedStatus === key;
        const isDimmed = activeStatus !== null && !isHovered;

        return (
          <button
            key={key}
            type="button"
            className={`legend-item${isHovered ? " legend-item-hovered" : ""}${
              isSelected ? " legend-item-selected" : ""
            }${isDimmed ? " legend-item-dimmed" : ""}`}
            onMouseEnter={() => onHoverStatus(key)}
            onMouseLeave={() => onHoverStatus(null)}
            onClick={() => onSelectStatus(isSelected ? null : key)}
            role="listitem"
            aria-pressed={isSelected}
            title={`${t("common.filter")}: ${config.fullName}`}
          >
            <div className="legend-left">
              <span
                className="legend-swatch"
                style={{
                  backgroundColor: config.color,
                  boxShadow: isHovered
                    ? `0 0 10px ${config.color}`
                    : `0 0 4px ${config.bgSoft}`,
                }}
              />
              <div className="legend-labels">
                <span className="legend-status-name">{config.label}</span>
                <span className="legend-status-desc">{config.description}</span>
              </div>
            </div>

            <div className="legend-right">
              <span className="legend-count">{count.toLocaleString()}</span>
              <span
                className="legend-badge"
                style={{
                  color: config.color,
                  backgroundColor: config.bgSoft,
                  borderColor: config.badgeBorder,
                }}
              >
                {percentage}
              </span>
            </div>
          </button>
        );
      })}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Main ContractStatusCard Component
// ---------------------------------------------------------------------------
export default function ContractStatusCard({
  initialData,
  apiUrl = `${API_BASE}/api/contracts/status-overview`,
  onStatusClick,
}) {
  const { theme } = useTheme();
  const { t } = useLanguage();

  // Status configuration resolved with translations (Pending, Active, Cancelled)
  const statusConfigs = useMemo(() => {
    return {
      pending: {
        key: "pending",
        label: t("contractStatus.statuses.pending.label"),
        fullName: t("contractStatus.statuses.pending.fullName"),
        color: STATUS_META.pending.color,
        lightColor: STATUS_META.pending.lightColor,
        bgSoft: STATUS_META.pending.bgSoft,
        badgeBorder: STATUS_META.pending.badgeBorder,
        description: t("contractStatus.statuses.pending.desc"),
      },
      active: {
        key: "active",
        label: t("contractStatus.statuses.active.label"),
        fullName: t("contractStatus.statuses.active.fullName"),
        color: STATUS_META.active.color,
        lightColor: STATUS_META.active.lightColor,
        bgSoft: STATUS_META.active.bgSoft,
        badgeBorder: STATUS_META.active.badgeBorder,
        description: t("contractStatus.statuses.active.desc"),
      },
      cancelled: {
        key: "cancelled",
        label: t("contractStatus.statuses.cancelled.label"),
        fullName: t("contractStatus.statuses.cancelled.fullName"),
        color: STATUS_META.cancelled.color,
        lightColor: STATUS_META.cancelled.lightColor,
        bgSoft: STATUS_META.cancelled.bgSoft,
        badgeBorder: STATUS_META.cancelled.badgeBorder,
        description: t("contractStatus.statuses.cancelled.desc"),
      },
    };
  }, [t]);

  // Placeholder default data: { pending: 0, active: 0, cancelled: 0 }
  const defaultData = useMemo(
    () => ({
      pending: 0,
      active: 0,
      cancelled: 0,
    }),
    []
  );

  const [data, setData] = useState(initialData || defaultData);
  const [loading, setLoading] = useState(!initialData);
  const [error, setError] = useState(false);
  const [activeStatus, setActiveStatus] = useState(null);
  const [selectedStatus, setSelectedStatus] = useState(null);

  // Fetch from API or fallback gracefully to placeholder data
  const fetchStatusOverview = useCallback(async () => {
    if (initialData) return;
    setLoading(true);
    setError(false);
    try {
      const res = await fetch(apiUrl);
      if (res.ok) {
        const json = await res.json();
        setData({
          pending: json.pending ?? 0,
          active: json.active ?? 0,
          cancelled: json.cancelled ?? 0,
        });
      } else {
        setData(defaultData);
      }
    } catch (err) {
      console.warn("Contract status endpoint unreachable, using placeholder:", err.message);
      setData(defaultData);
    } finally {
      setLoading(false);
    }
  }, [apiUrl, defaultData, initialData]);

  useEffect(() => {
    if (!initialData) {
      fetchStatusOverview();
    }
  }, [fetchStatusOverview, initialData]);

  // Aggregate metrics: sum of Pending + Active + Cancelled
  const total = useMemo(() => {
    return (
      (data.pending || 0) +
      (data.active || 0) +
      (data.cancelled || 0)
    );
  }, [data]);

  const isEmptyState = total === 0;

  const handleStatusSelect = (statusKey) => {
    const nextStatus = selectedStatus === statusKey ? null : statusKey;
    setSelectedStatus(nextStatus);
    if (onStatusClick) {
      onStatusClick(nextStatus);
    }
  };

  return (
    <section
      className="contract-status-card animate-scale-in"
      aria-label={t("contractStatus.title")}
    >
      {/* Header */}
      <div className="card-header">
        <div className="card-title-group">
          <div className="card-title-icon" aria-hidden="true">
            <IconPieChart />
          </div>
          <div className="card-title-text">
            <h2>{t("contractStatus.title")}</h2>
            <p>{t("contractStatus.subtitle")}</p>
          </div>
        </div>

        <div className="card-header-actions">
          {selectedStatus && (
            <button
              type="button"
              className="filter-pill-active animate-fade-in"
              onClick={() => handleStatusSelect(null)}
              title={t("contractStatus.clearFilter")}
            >
              <IconFilter />
              <span>{t("contractStatus.filteredBy", { status: statusConfigs[selectedStatus]?.label })}</span>
              <span className="filter-pill-close">✕</span>
            </button>
          )}

          <div
            className={`status-ready-badge${isEmptyState ? " empty-badge" : " live-badge"}`}
            title={isEmptyState ? t("contractStatus.placeholderTooltip") : t("contractStatus.liveTooltip")}
          >
            <span className="status-live-dot" />
            <span>{isEmptyState ? t("contractStatus.placeholderBadge") : t("contractStatus.liveBadge")}</span>
          </div>
        </div>
      </div>

      {/* Card Body */}
      {loading ? (
        <div className="card-loading-state">
          <div className="analytics-spinner" />
          <span className="loading-text">{t("common.loading")}</span>
        </div>
      ) : error ? (
        <div className="card-error-state">
          <span>{t("contractStatus.error")}</span>
          <button type="button" className="retry-btn" onClick={fetchStatusOverview}>
            {t("common.retry")}
          </button>
        </div>
      ) : (
        <div className="card-chart-layout">
          {/* Donut Chart Viewport */}
          <div className="chart-column">
            <DonutChart
              data={data}
              total={total}
              isEmptyState={isEmptyState}
              activeStatus={activeStatus || selectedStatus}
              onHoverStatus={setActiveStatus}
              onSelectStatus={handleStatusSelect}
              theme={theme}
              statusConfigs={statusConfigs}
            />
          </div>

          {/* Legend Column (3 Statuses) */}
          <div className="legend-column">
            <div className="legend-column-header">
              <span className="legend-header-title">{t("contractStatus.statusBreakdown")}</span>
              <span className="legend-header-meta">
                {isEmptyState ? t("contractStatus.categoriesCount") : t("contractStatus.totalContractsCount", { total })}
              </span>
            </div>

            <ContractStatusLegend
              data={data}
              total={total}
              isEmptyState={isEmptyState}
              activeStatus={activeStatus}
              selectedStatus={selectedStatus}
              onHoverStatus={setActiveStatus}
              onSelectStatus={handleStatusSelect}
              statusConfigs={statusConfigs}
            />
          </div>
        </div>
      )}

      {/* Empty State Banner Note */}
      {isEmptyState && !loading && (
        <div className="empty-state-notice animate-fade-in">
          <span className="empty-notice-icon">
            <IconInfo />
          </span>
          <span className="empty-notice-text">
            {t("contractStatus.emptyNotice")}
          </span>
        </div>
      )}

      {/* Footer Info */}
      <div className="contract-card-footer">
        <div className="footer-status-pill">
          <span
            className="status-dot"
            style={{ backgroundColor: isEmptyState ? "#9ca3af" : "#22c55e" }}
          />
          <span>{isEmptyState ? t("contractStatus.readyIntegration") : t("contractStatus.realtimeDistribution")}</span>
        </div>
        <div className="footer-meta-text">
          {selectedStatus
            ? t("contractStatus.highlighting", { status: statusConfigs[selectedStatus]?.fullName })
            : t("contractStatus.clickToFilter")}
        </div>
      </div>

      {/* Bottom Accent Gradient Bar */}
      <div className="contract-card-accent" />
    </section>
  );
}
