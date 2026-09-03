import { useState, useEffect, useCallback, useRef } from "react";
import { useLanguage } from "./LanguageContext";
import { DashboardSidebar } from "./AdminDashboard";
import "./ContractHistoryPanel.css";

const API_BASE = "http://localhost:8080";
const PAGE_SIZE = 25;

// ── Action badge meta ─────────────────────────────────────────────────────────
const ACTION_META = {
  created:           { label: "Créé",               emoji: "✦" },
  confirmed:         { label: "Confirmé",            emoji: "✓" },
  cancelled:         { label: "Annulé",              emoji: "✕" },
  removed_from_cart: { label: "Retiré du panier",   emoji: "🗑" },
};

function actionLabel(action, t) {
  return t(`contractHistory.action.${action}`) || ACTION_META[action]?.label || action;
}

function formatTs(isoString) {
  if (!isoString) return "—";
  const d = new Date(isoString);
  return d.toLocaleString("fr-FR", {
    year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", second: "2-digit",
  });
}

function formatDate(dateString) {
  if (!dateString) return null;
  const d = new Date(dateString);
  return d.toLocaleDateString("fr-FR", { year: "numeric", month: "2-digit", day: "2-digit" });
}

// ── Inline per-contract timeline (expands on click) ─────────────────────────
function InlineTimeline({ contractId }) {
  const [entries, setEntries] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    fetch(`${API_BASE}/api/contracts/${contractId}/history`)
      .then(r => r.ok ? r.json() : [])
      .then(data => { if (!cancelled) { setEntries(data); setLoading(false); } })
      .catch(() => { if (!cancelled) { setEntries([]); setLoading(false); } });
    return () => { cancelled = true; };
  }, [contractId]);

  if (loading) return <div className="history-inline-timeline"><span style={{ fontSize: "0.75rem", color: "#64748b" }}>Chargement…</span></div>;
  if (!entries || entries.length === 0) return null;

  return (
    <div className="history-inline-timeline">
      {entries.map((e) => (
        <div key={e.id} className="history-inline-row">
          <span className={`history-inline-dot history-dot--${e.action}`} style={{ background: dotColor(e.action) }} />
          <span className={`history-action-badge action-badge--${e.action}`}>{ACTION_META[e.action]?.label || e.action}</span>
          <span style={{ color: "#cbd5e1", fontSize: "0.73rem" }}>{e.status}</span>
          <span className="history-inline-ts">{formatTs(e.timestamp)}</span>
        </div>
      ))}
    </div>
  );
}

function dotColor(action) {
  const map = {
    created: "#818cf8",
    confirmed: "#22c55e",
    cancelled: "#ef4444",
    removed_from_cart: "#f59e0b",
  };
  return map[action] || "#64748b";
}

// ── Single history entry row ──────────────────────────────────────────────────
function HistoryEntry({ entry, t }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="history-entry" onClick={() => setExpanded(v => !v)}>
      {/* Timeline dot */}
      <span className={`history-dot history-dot--${entry.action}`} title={entry.action} />

      <div className="history-entry-body">
        <div className="history-entry-top">
          <span className={`history-action-badge action-badge--${entry.action}`}>
            {ACTION_META[entry.action]?.emoji} {actionLabel(entry.action, t)}
          </span>
          <span className="history-contract-id">{entry.contractId}</span>
          <span className="history-status-chip">{entry.status}</span>
          <span className="history-timestamp">{formatTs(entry.timestamp)}</span>
        </div>

        <div className="history-entry-meta">
          {entry.clientId && (
            <span className="history-meta-item">
              <span className="history-meta-label">{t("cart.client")}:</span>
              <span className="history-meta-value">{entry.clientId}</span>
            </span>
          )}
          {entry.offerId && (
            <span className="history-meta-item">
              <span className="history-meta-label">{t("cart.offer")}:</span>
              <span className="history-meta-value">{entry.offerId}</span>
            </span>
          )}
          {entry.snapshotMonthlyPrice != null && (
            <span className="history-meta-item">
              <span className="history-meta-label">{t("cart.monthlyPrice")}:</span>
              <span className="history-meta-value history-price">
                {Number(entry.snapshotMonthlyPrice).toFixed(2)} TND
              </span>
            </span>
          )}
          {entry.snapshotDateStart && (
            <span className="history-meta-item">
              <span className="history-meta-label">Début:</span>
              <span className="history-meta-value">{formatDate(entry.snapshotDateStart)}</span>
            </span>
          )}
          {entry.note && (
            <span className="history-meta-item">
              <span className="history-meta-label">Note:</span>
              <span className="history-meta-value" style={{ fontStyle: "italic", color: "#94a3b8" }}>{entry.note}</span>
            </span>
          )}
        </div>

        {/* Expand: show full per-contract timeline */}
        {expanded && <InlineTimeline contractId={entry.contractId} />}
      </div>
    </div>
  );
}

// ── Skeleton loader ───────────────────────────────────────────────────────────
function HistorySkeleton() {
  return (
    <div className="history-skeleton">
      {[...Array(8)].map((_, i) => (
        <div key={i} className="history-skeleton-row" style={{ height: `${60 + (i % 3) * 12}px`, opacity: 1 - i * 0.08 }} />
      ))}
    </div>
  );
}

// ── Main ContractHistoryPanel ─────────────────────────────────────────────────
export default function ContractHistoryPanel() {
  const { t } = useLanguage();

  // Filter state
  const [filterAction, setFilterAction]   = useState("");
  const [filterFrom,   setFilterFrom]     = useState("");
  const [filterTo,     setFilterTo]       = useState("");
  const [filterContract, setFilterContract] = useState("");

  // Data state
  const [entries,      setEntries]    = useState([]);
  const [total,        setTotal]      = useState(0);
  const [totalPages,   setTotalPages] = useState(0);
  const [page,         setPage]       = useState(0);
  const [loading,      setLoading]    = useState(true);
  const [loadingMore,  setLoadingMore] = useState(false);
  const [error,        setError]      = useState(false);

  const buildUrl = useCallback((p) => {
    const params = new URLSearchParams();
    params.set("page", p);
    params.set("size", PAGE_SIZE);
    if (filterAction)    params.set("action",     filterAction);
    if (filterContract)  params.set("contractId", filterContract.trim());
    if (filterFrom)      params.set("from",       new Date(filterFrom).toISOString());
    if (filterTo) {
      // "to" date is end-of-day
      const d = new Date(filterTo);
      d.setDate(d.getDate() + 1);
      params.set("to", d.toISOString());
    }
    return `${API_BASE}/api/contracts/history?${params.toString()}`;
  }, [filterAction, filterFrom, filterTo, filterContract]);

  const fetchHistory = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      const res = await fetch(buildUrl(0));
      if (!res.ok) throw new Error("Erreur réseau");
      const data = await res.json();
      setEntries(data.content || []);
      setTotal(data.totalElements || 0);
      setTotalPages(data.totalPages || 0);
      setPage(0);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, [buildUrl]);

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  const handleLoadMore = async () => {
    if (loadingMore || page + 1 >= totalPages) return;
    setLoadingMore(true);
    try {
      const nextPage = page + 1;
      const res = await fetch(buildUrl(nextPage));
      if (!res.ok) throw new Error();
      const data = await res.json();
      setEntries(prev => [...prev, ...(data.content || [])]);
      setPage(nextPage);
    } catch {
      // silent
    } finally {
      setLoadingMore(false);
    }
  };

  const hasActiveFilters = filterAction || filterFrom || filterTo || filterContract;

  const clearFilters = () => {
    setFilterAction("");
    setFilterFrom("");
    setFilterTo("");
    setFilterContract("");
  };

  return (
    <div className="history-page">
      <DashboardSidebar activeItem="history" />

      <main className="history-main">
        {/* Page header */}
        <div className="history-header">
          <h1>{t("contractHistory.title")}</h1>
          <p>{t("contractHistory.subtitle")}</p>
        </div>

        {/* Filter bar */}
        <div className="history-filters">
          <span className="history-filter-label">Filtrer par :</span>

          <select
            id="history-filter-action"
            className="history-filter-select"
            value={filterAction}
            onChange={e => setFilterAction(e.target.value)}
          >
            <option value="">{t("contractHistory.allActions")}</option>
            <option value="created">{t("contractHistory.action.created")}</option>
            <option value="confirmed">{t("contractHistory.action.confirmed")}</option>
            <option value="cancelled">{t("contractHistory.action.cancelled")}</option>
            <option value="removed_from_cart">{t("contractHistory.action.removed_from_cart")}</option>
          </select>

          <input
            id="history-filter-contract"
            className="history-filter-input"
            type="text"
            placeholder="Contrat (ex: C000001)"
            value={filterContract}
            onChange={e => setFilterContract(e.target.value)}
            onKeyDown={e => { if (e.key === "Enter") fetchHistory(); }}
          />

          <input
            id="history-filter-from"
            className="history-filter-input"
            type="date"
            value={filterFrom}
            onChange={e => setFilterFrom(e.target.value)}
            style={{ minWidth: 140 }}
          />
          <span className="history-filter-label">→</span>
          <input
            id="history-filter-to"
            className="history-filter-input"
            type="date"
            value={filterTo}
            onChange={e => setFilterTo(e.target.value)}
            style={{ minWidth: 140 }}
          />

          {hasActiveFilters && (
            <button className="history-filter-clear" onClick={clearFilters}>
              ✕ Effacer
            </button>
          )}

          {!loading && (
            <span className="history-summary">
              {total.toLocaleString()} entrée{total !== 1 ? "s" : ""}
            </span>
          )}
        </div>

        {/* Card */}
        <div className="history-card">
          <div className="history-card-header">
            <div className="history-card-icon">📋</div>
            <div className="history-card-title">
              <h3>{t("contractHistory.title")}</h3>
              <p>{t("contractHistory.subtitle")}</p>
            </div>
          </div>

          <div className="history-card-body">
            {loading ? (
              <HistorySkeleton />
            ) : error ? (
              <div className="history-empty">
                <span className="history-empty-icon">⚠️</span>
                <p>Erreur lors du chargement. <button onClick={fetchHistory} style={{ background: "none", border: "none", color: "#818cf8", cursor: "pointer", textDecoration: "underline" }}>Réessayer</button></p>
              </div>
            ) : entries.length === 0 ? (
              <div className="history-empty">
                <span className="history-empty-icon">📭</span>
                <p>{t("contractHistory.empty")}</p>
              </div>
            ) : (
              <>
                <div className="history-timeline">
                  {entries.map(entry => (
                    <HistoryEntry key={entry.id} entry={entry} t={t} />
                  ))}
                </div>

                {page + 1 < totalPages && (
                  <div className="history-load-more">
                    <button
                      className="history-load-more-btn"
                      onClick={handleLoadMore}
                      disabled={loadingMore}
                    >
                      {loadingMore ? "Chargement…" : t("contractHistory.loadMore")}
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
