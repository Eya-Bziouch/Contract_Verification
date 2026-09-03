import { useState, useEffect } from "react";
import { DashboardHeader, CustomerSidebar } from "./AdminDashboard";
import { navigate } from "../utils/navigate";
import { useLanguage } from "./LanguageContext";
import "./CustomerPages.css";

const API_BASE = "http://localhost:8080";

function getAuthHeaders() {
  return {
    "Content-Type": "application/json",
    "X-Login-Id": sessionStorage.getItem("loginId") || "",
    "X-Role": sessionStorage.getItem("role") || "",
  };
}

function fmtDate(d, lang = "fr") {
  if (!d) return "—";
  const dt = new Date(d);
  if (isNaN(dt)) return d;
  return dt.toLocaleDateString(lang === "fr" ? "fr-FR" : "en-US");
}

function fmtDateTime(d, lang = "fr") {
  if (!d) return "—";
  const dt = new Date(d);
  if (isNaN(dt)) return d;
  return dt.toLocaleString(lang === "fr" ? "fr-FR" : "en-US");
}

export default function CustomerContracts() {
  const loginId = sessionStorage.getItem("loginId");
  const [contracts, setContracts] = useState([]);
  const [offers, setOffers] = useState({});
  const [filter, setFilter] = useState("all"); // "all", "active", "annulé", "pending"
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState(null);
  const { t, language } = useLanguage();

  useEffect(() => {
    async function fetchContracts() {
      try {
        const res = await fetch(`${API_BASE}/api/customer/contracts`, {
          headers: getAuthHeaders(),
        });
        if (res.ok) {
          const list = await res.json();
          setContracts(Array.isArray(list) ? list : []);

          // Fetch offer names
          const offerIds = [...new Set(list.map((c) => c.offerId).filter(Boolean))];
          const offerMap = {};
          await Promise.all(
            offerIds.map(async (id) => {
              const r = await fetch(`${API_BASE}/api/offers/${id}`, {
                headers: getAuthHeaders(),
              });
              if (r.ok) {
                const o = await r.json();
                offerMap[id] = o;
              }
            })
          );
          setOffers(offerMap);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    fetchContracts();
  }, []);

  const filteredContracts = contracts.filter((c) => {
    if (filter === "active") return c.status === "active";
    if (filter === "annulé") return c.status === "annulé" || c.status === "cancelled";
    if (filter === "pending") return c.status === "pending";
    return true;
  });

  const toggleExpand = (id) => {
    setExpandedId((prev) => (prev === id ? null : id));
  };

  return (
    <div className="dashboard-root">
      <DashboardHeader loginId={loginId} />
      <div className="dashboard-body">
        <CustomerSidebar activeItem="contracts" />

        <main className="dashboard-main customer-main">
          <div className="customer-content">
            <div className="customer-section-card">
              <div className="section-card-header">
                <div>
                  <h2>{t("customer.contractsTitle")}</h2>
                  <p className="section-subtitle">{t("customer.contractsSubtitle")}</p>
                </div>
                <div className="contract-filter-tabs">
                  <button
                    className={`filter-tab-btn ${filter === "all" ? "active" : ""}`}
                    onClick={() => setFilter("all")}
                  >
                    {t("customer.filterAll", { count: contracts.length })}
                  </button>
                  <button
                    className={`filter-tab-btn ${filter === "active" ? "active" : ""}`}
                    onClick={() => setFilter("active")}
                  >
                    {t("customer.filterActive", { count: contracts.filter((c) => c.status === "active").length })}
                  </button>
                  <button
                    className={`filter-tab-btn ${filter === "pending" ? "active" : ""}`}
                    onClick={() => setFilter("pending")}
                  >
                    {t("customer.filterPending", { count: contracts.filter((c) => c.status === "pending").length })}
                  </button>
                  <button
                    className={`filter-tab-btn ${filter === "annulé" ? "active" : ""}`}
                    onClick={() => setFilter("annulé")}
                  >
                    {t("customer.filterCancelled", { count: contracts.filter((c) => c.status === "annulé" || c.status === "cancelled").length })}
                  </button>
                </div>
              </div>

              {loading ? (
                <div className="customer-loading">
                  <div className="cm-spinner" />
                  <span>{t("common.loading")}</span>
                </div>
              ) : filteredContracts.length === 0 ? (
                <div className="customer-empty">
                  <span className="empty-icon">📄</span>
                  <p>{t("customer.noContractsFound")}</p>
                </div>
              ) : (
                <div className="contracts-table-container">
                  <table className="contracts-table">
                    <thead>
                      <tr>
                        <th>{t("clientManagement.contractFields.id")}</th>
                        <th>{t("clientManagement.contractFields.offer")}</th>
                        <th>{t("clientManagement.contractFields.status")}</th>
                        <th>{t("clientManagement.contractFields.dateStart")}</th>
                        <th>{t("clientManagement.contractFields.dateEnd")}</th>
                        <th>{t("clientManagement.fields.info")}</th>
                        <th></th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredContracts.map((c) => {
                        const statusKey = c.status === 'annulé' || c.status === 'cancelled'
                          ? 'contractStatus.statuses.cancelled.label'
                          : c.status === 'active'
                          ? 'contractStatus.statuses.active.label'
                          : c.status === 'pending'
                          ? 'contractStatus.statuses.pending.label'
                          : 'contractStatus.statuses.expired.label';
                        const isExpanded = expandedId === c.id;
                        const offer = offers[c.offerId] || {};

                        return (
                          <>
                            <tr
                              key={c.id}
                              className={`customer-contract-row ${isExpanded ? "row-expanded" : ""}`}
                              onClick={() => toggleExpand(c.id)}
                              title={t("customer.clickToExpand")}
                            >
                              <td><span className="ct-code">{c.id}</span></td>
                              <td>
                                <strong>{offer.name || c.offerId}</strong>
                                {offer.monthlyPrice && (
                                  <div className="ct-price-hint">
                                    {offer.monthlyPrice} TND{t("common.perMonth")}
                                  </div>
                                )}
                              </td>
                              <td>
                                <span className={`status-badge badge--${c.status}`}>
                                  {t(statusKey)}
                                </span>
                              </td>
                              <td>{fmtDate(c.dateStart, language)}</td>
                              <td>{fmtDate(c.dateEnd, language)}</td>
                              <td>{c.resourceLogical || c.resourcePhysical || "—"}</td>
                              <td className="ct-expand-cell">
                                <span className={`ct-expand-icon ${isExpanded ? "open" : ""}`}>
                                  ▼
                                </span>
                              </td>
                            </tr>
                            {isExpanded && (
                              <tr className="contract-detail-row" key={`${c.id}-detail`}>
                                <td colSpan="7">
                                  <div className="contract-detail-drawer">
                                    <div className="drawer-header">
                                      <span className="drawer-title">
                                        📄 {t("customer.contractDetail.title")} — <strong>{c.id}</strong>
                                      </span>
                                      <span className={`status-badge badge--${c.status}`}>
                                        {t(statusKey)}
                                      </span>
                                    </div>

                                    <div className="drawer-grid">
                                      <div className="drawer-item">
                                        <span className="drawer-label">{t("clientManagement.contractFields.offer")}</span>
                                        <span className="drawer-val"><strong>{offer.name || c.offerId}</strong></span>
                                        {offer.type && <span className="drawer-sub">{offer.type === 'mobile' ? 'Mobile' : 'Internet'}</span>}
                                      </div>

                                      {offer.monthlyPrice && (
                                        <div className="drawer-item">
                                          <span className="drawer-label">{t("customer.contractDetail.price")}</span>
                                          <span className="drawer-val text-accent">{offer.monthlyPrice} TND {t("common.perMonth")}</span>
                                        </div>
                                      )}

                                      <div className="drawer-item">
                                        <span className="drawer-label">{t("clientManagement.contractFields.dateStart")}</span>
                                        <span className="drawer-val">{fmtDate(c.dateStart, language)}</span>
                                      </div>

                                      <div className="drawer-item">
                                        <span className="drawer-label">{t("clientManagement.contractFields.dateEnd")}</span>
                                        <span className="drawer-val">{fmtDate(c.dateEnd, language)}</span>
                                      </div>

                                      {c.resourceLogical && (
                                        <div className="drawer-item">
                                          <span className="drawer-label">{t("customer.contractDetail.resourceLogical")}</span>
                                          <span className="drawer-val">{c.resourceLogical}</span>
                                        </div>
                                      )}

                                      {c.resourcePhysical && (
                                        <div className="drawer-item">
                                          <span className="drawer-label">{t("customer.contractDetail.resourcePhysical")}</span>
                                          <span className="drawer-val">{c.resourcePhysical}</span>
                                        </div>
                                      )}

                                      {c.createdAt && (
                                        <div className="drawer-item">
                                          <span className="drawer-label">{t("customer.contractDetail.createdAt")}</span>
                                          <span className="drawer-val">{fmtDateTime(c.createdAt, language)}</span>
                                        </div>
                                      )}

                                      {offer.description && (
                                        <div className="drawer-item drawer-item-full">
                                          <span className="drawer-label">{t("customer.contractDetail.offerDescription")}</span>
                                          <span className="drawer-val">{offer.description}</span>
                                        </div>
                                      )}
                                    </div>
                                  </div>
                                </td>
                              </tr>
                            )}
                          </>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
