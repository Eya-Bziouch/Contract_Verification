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

export default function CustomerDashboard() {
  const loginId = sessionStorage.getItem("loginId");
  const userName = sessionStorage.getItem("userName") || "Client";
  const [profile, setProfile] = useState(null);
  const [contracts, setContracts] = useState([]);
  const [loading, setLoading] = useState(true);
  const { t, language } = useLanguage();
  const mustReset = sessionStorage.getItem("mustResetPassword") === "true" || profile?.mustResetPassword;

  useEffect(() => {
    async function loadData() {
      try {
        const [profRes, contRes] = await Promise.all([
          fetch(`${API_BASE}/api/customer/profile`, { headers: getAuthHeaders() }),
          fetch(`${API_BASE}/api/customer/contracts`, { headers: getAuthHeaders() }),
        ]);
        if (profRes.ok) {
          const p = await profRes.json();
          setProfile(p);
        }
        if (contRes.ok) {
          const c = await contRes.json();
          setContracts(Array.isArray(c) ? c : []);
        }
      } catch (err) {
        console.error("Error loading customer data:", err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  const activeContracts = contracts.filter((c) => c.status === "active");
  const pendingContracts = contracts.filter((c) => c.status === "pending");

  const displayName = profile?.type === "entreprise"
    ? (profile?.companyName || profile?.contactPerson || userName)
    : (profile?.firstname || userName);

  return (
    <div className="dashboard-root">
      <DashboardHeader loginId={loginId} />
      <div className="dashboard-body">
        <CustomerSidebar activeItem="dashboard" />

        <main className="dashboard-main customer-main">
          <div className="customer-content animate-fade-in">
            {mustReset && (
              <div className="reset-password-banner" role="alert">
                <span className="banner-icon">⚠️</span>
                <div className="banner-text">
                  <strong>{t("customer.resetPasswordBanner.title")}</strong>
                  <p>{t("customer.resetPasswordBanner.message")}</p>
                </div>
              </div>
            )}

            {/* Welcome banner */}
            <div className="customer-welcome-banner">
              <div className="welcome-text">
                <h1>
                  {t("customer.welcomeUser", { name: displayName })} !
                </h1>
                <p>{t("customer.dashboardSubtitle")}</p>
              </div>
              <div className="welcome-badge">
                <span className="badge-dot" />
                <span>{t("header.customerPortal")}</span>
              </div>
            </div>

            {/* KPI Cards */}
            <div className="customer-kpi-grid">
              <div className="customer-kpi-card" onClick={() => navigate("/customer/profile")}>
                <div className="kpi-icon-box">👤</div>
                <div className="kpi-info">
                  <span className="kpi-label">{t("customer.quickProfile")}</span>
                  <span className="kpi-value">{profile?.id || loginId}</span>
                  <span className="kpi-subtext">
                    {profile?.type === "entreprise" ? t("clientManagement.entreprise") : t("clientManagement.grandPublic")}
                  </span>
                </div>
                <button className="kpi-link-btn">{t("customer.quickProfile")} →</button>
              </div>

              <div className="customer-kpi-card" onClick={() => navigate("/customer/contracts")}>
                <div className="kpi-icon-box kpi-icon-contracts">📋</div>
                <div className="kpi-info">
                  <span className="kpi-label">{t("customer.contractsTitle")}</span>
                  <span className="kpi-value">{contracts.length}</span>
                  <span className="kpi-subtext">
                    {activeContracts.length} {t("contractStatus.statuses.active.label")} · {pendingContracts.length} {t("contractStatus.statuses.pending.label")}
                  </span>
                </div>
                <button className="kpi-link-btn">{t("customer.quickContracts")} →</button>
              </div>
            </div>

            {/* Recent Contracts Section */}
            <div className="customer-section-card">
              <div className="section-card-header">
                <h2>{t("customer.contractsTitle")}</h2>
                <button
                  className="cm-btn cm-btn--ghost cm-btn--sm"
                  onClick={() => navigate("/customer/contracts")}
                >
                  {t("common.all")} ({contracts.length})
                </button>
              </div>

              {loading ? (
                <div className="customer-loading">
                  <div className="cm-spinner" />
                  <span>{t("common.loading")}</span>
                </div>
              ) : contracts.length === 0 ? (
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
                        <th>{t("clientManagement.contractFields.status")}</th>
                        <th>{t("clientManagement.contractFields.dateStart")}</th>
                        <th>{t("clientManagement.contractFields.dateEnd")}</th>
                        <th>{t("clientManagement.fields.info")}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {contracts.slice(0, 5).map((c) => {
                        const statusKey = c.status === 'annulé' || c.status === 'cancelled'
                          ? 'contractStatus.statuses.cancelled.label'
                          : c.status === 'active'
                          ? 'contractStatus.statuses.active.label'
                          : c.status === 'pending'
                          ? 'contractStatus.statuses.pending.label'
                          : 'contractStatus.statuses.expired.label';
                        return (
                          <tr key={c.id}>
                            <td><span className="ct-code">{c.id}</span></td>
                            <td>
                              <span className={`status-badge badge--${c.status}`}>
                                {t(statusKey)}
                              </span>
                            </td>
                            <td>{fmtDate(c.dateStart, language)}</td>
                            <td>{fmtDate(c.dateEnd, language)}</td>
                            <td>{c.resourceLogical || "—"}</td>
                          </tr>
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
