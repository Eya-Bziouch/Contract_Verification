import { useState, useEffect } from "react";
import { DashboardHeader, CustomerSidebar } from "./AdminDashboard";
import { navigate } from "../utils/navigate";
import { useToast } from "./ToastContext";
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

export default function CustomerProfile() {
  const loginId = sessionStorage.getItem("loginId");
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const { addToast } = useToast();
  const { t, language } = useLanguage();
  const mustReset = sessionStorage.getItem("mustResetPassword") === "true" || profile?.mustResetPassword;

  useEffect(() => {
    fetch(`${API_BASE}/api/customer/profile`, { headers: getAuthHeaders() })
      .then((r) => r.json())
      .then((data) => setProfile(data))
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  }, []);

  const handleCopyId = () => {
    if (!profile?.id) return;
    navigator.clipboard.writeText(profile.id).then(() => {
      setCopied(true);
      addToast(t("customer.toastIdCopied"), "info");
      setTimeout(() => setCopied(false), 2000);
    });
  };

  return (
    <div className="dashboard-root">
      <DashboardHeader loginId={loginId} />
      <div className="dashboard-body">
        <CustomerSidebar activeItem="profile" />

        <main className="dashboard-main customer-main">
          <div className="customer-content">
            {mustReset && (
              <div className="reset-password-banner" role="alert">
                <span className="banner-icon">⚠️</span>
                <div className="banner-text">
                  <strong>{t("customer.resetPasswordBanner.title")}</strong>
                  <p>{t("customer.resetPasswordBanner.message")}</p>
                </div>
              </div>
            )}

            <div className="profile-card">
              <div className="profile-card-header">
                <div className="profile-avatar">👤</div>
                <div className="profile-header-info">
                  <h2>
                    {profile?.type === "entreprise"
                      ? profile?.companyName
                      : `${profile?.firstname || ""} ${profile?.lastname || ""}`.trim() || t("customer.profileTitle")}
                  </h2>
                  <div className="profile-id-row">
                    <span className="profile-client-id">{profile?.id || loginId}</span>
                    <button className="cm-btn cm-btn--ghost cm-btn--sm" onClick={handleCopyId}>
                      {copied ? `✓ ${t("common.copied")}` : `⧉ ${t("customer.btnCopyId")}`}
                    </button>
                  </div>
                </div>
                <span className={`cc-type-badge ${profile?.type === "entreprise" ? "badge-ent" : "badge-pub"}`}>
                  {profile?.type === "entreprise" ? t("clientManagement.entreprise") : t("clientManagement.grandPublic")}
                </span>
              </div>

              {loading ? (
                <div className="customer-loading">
                  <div className="cm-spinner" />
                  <span>{t("common.loading")}</span>
                </div>
              ) : (
                <div className="profile-details-grid">
                  <div className="profile-item">
                    <span className="profile-label">{t("clientManagement.fields.email")}</span>
                    <span className="profile-value">{profile?.email || "—"}</span>
                  </div>

                  <div className="profile-item">
                    <span className="profile-label">{t("clientManagement.fields.phone")}</span>
                    <span className="profile-value">{profile?.phone || profile?.phoneEnterprise || "—"}</span>
                  </div>

                  <div className="profile-item">
                    <span className="profile-label">{t("clientManagement.fields.address")}</span>
                    <span className="profile-value">{profile?.address || "—"}</span>
                  </div>

                  {profile?.type === "grand_public" ? (
                    <>
                      <div className="profile-item">
                        <span className="profile-label">{t("clientManagement.fields.dob")}</span>
                        <span className="profile-value">{fmtDate(profile?.dateOfBirth, language)}</span>
                      </div>
                      <div className="profile-item">
                        <span className="profile-label">
                          {profile?.idType === "passport" ? t("clientManagement.fields.passport") : t("clientManagement.fields.cin")}
                        </span>
                        <span className="profile-value">{profile?.passport || profile?.cin || "—"}</span>
                      </div>
                      {profile?.info && (
                        <div className="profile-item profile-item-full">
                          <span className="profile-label">{t("clientManagement.fields.info")}</span>
                          <span className="profile-value">{profile.info}</span>
                        </div>
                      )}
                    </>
                  ) : (
                    <>
                      <div className="profile-item">
                        <span className="profile-label">{t("clientManagement.fields.taxNumber")}</span>
                        <span className="profile-value">{profile?.taxNumber || "—"}</span>
                      </div>
                      <div className="profile-item">
                        <span className="profile-label">{t("clientManagement.fields.contactPerson")}</span>
                        <span className="profile-value">{profile?.contactPerson || "—"}</span>
                      </div>
                      <div className="profile-item">
                        <span className="profile-label">{t("clientManagement.fields.website")}</span>
                        <span className="profile-value">{profile?.website || "—"}</span>
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
