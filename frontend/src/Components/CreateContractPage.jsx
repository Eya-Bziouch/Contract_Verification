import { useState, useEffect } from "react";
import { DashboardHeader, DashboardSidebar } from "./AdminDashboard";
import { navigate } from "../utils/navigate";
import { useToast } from "./ToastContext";
import { useCart } from "./CartContext";
import { useLanguage } from "./LanguageContext";
import "./CreateContractPage.css";

const API_BASE = "http://localhost:8080";

function getAuthHeaders() {
  return {
    "Content-Type": "application/json",
  };
}

// ── Copy button ───────────────────────────────────────────────────────────────
function CopyButton({ text, t }) {
  const [copied, setCopied] = useState(false);
  const handleCopy = () => {
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    });
  };
  return (
    <button type="button" className="ccrp-copy-btn" onClick={handleCopy} title={t("common.copy")}>
      {copied ? "✓" : "⧉"}
    </button>
  );
}

// ── Field ─────────────────────────────────────────────────────────────────────
function Field({ label, required, error, hint, children }) {
  return (
    <div className={`ccrp-field${error ? " has-error" : ""}`}>
      <label className="ccrp-label">
        {label}
        {required && <span className="ccrp-req">*</span>}
        {hint && <span className="ccrp-hint">{hint}</span>}
      </label>
      {children}
      {error && <span className="ccrp-error">{error}</span>}
    </div>
  );
}

// ── Offer card ────────────────────────────────────────────────────────────────
function OfferCard({ offer, selected, onClick, t }) {
  return (
    <div
      className={`ccrp-offer-card${selected ? " selected" : ""}`}
      onClick={onClick}
      tabIndex={0}
      role="button"
      onKeyDown={(e) => e.key === "Enter" && onClick()}
    >
      <div className="ccrp-offer-name">{offer.name}</div>
      <div className="ccrp-offer-price">{Number(offer.monthlyPrice).toFixed(2)} TND<span>{t("common.perMonth")}</span></div>
      <div className="ccrp-offer-desc">{offer.description}</div>
    </div>
  );
}

// ── Cancel dialog ─────────────────────────────────────────────────────────────
function CancelDialog({ onConfirm, onCancel, t }) {
  return (
    <div className="ccrp-overlay" role="dialog" aria-modal="true">
      <div className="ccrp-dialog">
        <div className="ccrp-dialog-icon">⚠️</div>
        <h3>{t("createClient.cancelDialogTitle")}</h3>
        <p>{t("createClient.cancelDialogMsg")}</p>
        <div className="ccrp-dialog-actions">
          <button className="ccrp-btn ccrp-btn--ghost" onClick={onCancel}>{t("common.continue")}</button>
          <button className="ccrp-btn ccrp-btn--danger" onClick={onConfirm}>{t("common.quit")}</button>
        </div>
      </div>
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────
export default function CreateContractPage() {
  const loginId    = sessionStorage.getItem("loginId");
  const clientId   = sessionStorage.getItem("selectedClientId")   || "";
  const clientName = sessionStorage.getItem("selectedClientName") || clientId;

  const { addToast } = useToast();
  const { addToCart } = useCart();
  const { t } = useLanguage();

  const [contractId,   setContractId]   = useState("");
  const [loadingId,    setLoadingId]    = useState(true);
  const [offerType,    setOfferType]    = useState(""); // "mobile" | "internet"
  const [offers,       setOffers]       = useState([]);
  const [loadingOffers,setLoadingOffers]= useState(false);
  const [selectedOffer,setSelectedOffer]= useState(null);
  const [resPhy,       setResPhy]       = useState("");
  const [resLog,       setResLog]       = useState("");
  const [errors,       setErrors]       = useState({});
  const [submitting,   setSubmitting]   = useState(false);
  const [showCancel,   setShowCancel]   = useState(false);

  // ── Redirect if no client selected ────────────────────────────────────────
  useEffect(() => {
    if (!clientId) { navigate("/admin/clients"); }
  }, [clientId]);

  // ── Generate contract ID ──────────────────────────────────────────────────
  useEffect(() => {
    (async () => {
      try {
        const res = await fetch(`${API_BASE}/api/contracts/generate-id`, {
          headers: getAuthHeaders(),
        });
        if (res.ok) {
          const data = await res.json();
          setContractId(data.id);
        }
      } finally {
        setLoadingId(false);
      }
    })();
  }, []);

  // ── Load offers by type ───────────────────────────────────────────────────
  useEffect(() => {
    if (!offerType) { setOffers([]); setSelectedOffer(null); return; }
    setLoadingOffers(true);
    setSelectedOffer(null);
    fetch(`${API_BASE}/api/offers/type/${offerType}`)
      .then((r) => r.json())
      .then((data) => setOffers(Array.isArray(data) ? data : []))
      .catch(() => setOffers([]))
      .finally(() => setLoadingOffers(false));
  }, [offerType]);

  const validate = () => {
    const errs = {};
    if (!offerType)     errs.offerType = t("createContract.validation.offerRequired");
    if (!selectedOffer) errs.offer     = t("createContract.validation.offerRequired");
    return errs;
  };

  const handleSubmit = async () => {
    const errs = validate();
    if (Object.keys(errs).length > 0) { setErrors(errs); return; }
    setErrors({});
    setSubmitting(true);

    const payload = {
      id:               contractId,
      clientId:         clientId,
      offerId:          selectedOffer.id,
      resourcePhysical: resPhy || null,
      resourceLogical:  resLog || null,
    };

    try {
      const res = await fetch(`${API_BASE}/api/contracts/create`, {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (res.ok) {
        // Add to cart context
        addToCart(data.contract, data.offer, null);
        addToast(t("createContract.toastSuccess"), "success");
        navigate("/admin/clients");
      } else {
        addToast(data.message || t("createContract.toastError"), "error");
      }
    } catch {
      addToast(t("createContract.toastError"), "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="dashboard-root">
      <DashboardHeader loginId={loginId} />
      <div className="dashboard-body">
        <DashboardSidebar activeItem="clients" />

        <main className="dashboard-main ccrp-main">
          <div className="ccrp-card">
            {/* Header */}
            <div className="ccrp-card-header">
              <h1 className="ccrp-title">
                <span className="ccrp-title-icon">📋</span>
                {t("createContract.title")}
              </h1>
              <p className="ccrp-subtitle">
                {t("createContract.selectedClientLabel")} <strong>{clientName}</strong> — <span className="ccrp-client-id">{clientId}</span>
              </p>
            </div>

            {/* Body */}
            <div className="ccrp-card-body">
              {/* Contract ID */}
              <Field label={t("createContract.contractCodeLabel")} hint={`(${t("common.placeholderData")})`}>
                <div className="ccrp-id-wrap">
                  <input
                    className="ccrp-input ccrp-input--readonly"
                    value={loadingId ? t("common.loading") : contractId}
                    readOnly
                    disabled
                  />
                  {contractId && <CopyButton text={contractId} t={t} />}
                </div>
              </Field>

              {/* Offer type toggle */}
              <Field label={t("clientManagement.contractFields.offer")} required error={errors.offerType}>
                <div className="ccrp-offer-toggle">
                  <button
                    type="button"
                    className={`ccrp-toggle-btn${offerType === "mobile" ? " active" : ""}`}
                    onClick={() => setOfferType("mobile")}
                  >
                    📱 {t("createContract.filterMobile")}
                  </button>
                  <button
                    type="button"
                    className={`ccrp-toggle-btn${offerType === "internet" ? " active" : ""}`}
                    onClick={() => setOfferType("internet")}
                  >
                    🌐 {t("createContract.filterInternet")}
                  </button>
                </div>
              </Field>

              {/* Offer selection */}
              {offerType && (
                <Field label={t("createContract.selectedOfferLabel")} required error={errors.offer}>
                  {loadingOffers ? (
                    <div className="ccrp-loading">
                      <div className="ccrp-spinner" />
                      <span>{t("common.loading")}</span>
                    </div>
                  ) : offers.length === 0 ? (
                    <p className="ccrp-no-offers">{t("common.none")}</p>
                  ) : (
                    <div className="ccrp-offers-grid">
                      {offers.map((o) => (
                        <OfferCard
                          key={o.id}
                          offer={o}
                          selected={selectedOffer?.id === o.id}
                          onClick={() => setSelectedOffer(o)}
                          t={t}
                        />
                      ))}
                    </div>
                  )}
                </Field>
              )}

              {/* Status (read-only) */}
              <Field
                label={t("clientManagement.contractFields.status")}
                hint={`(${t("common.placeholderData")})`}
              >
                <div className="ccrp-status-badge">
                  <span className="ccrp-status-dot" />
                  {t("contractStatus.statuses.pending.fullName")} — {t("contractStatus.statuses.pending.desc")}
                </div>
              </Field>

              {/* Physical resource */}
              <Field label="Ressource Physique">
                <textarea
                  className="ccrp-textarea"
                  rows={2}
                  maxLength={500}
                  placeholder="Carte SIM, Box Internet, Modem…"
                  value={resPhy}
                  onChange={(e) => setResPhy(e.target.value)}
                />
              </Field>

              {/* Logical resource */}
              <Field label="Ressource Logique">
                <textarea
                  className="ccrp-textarea"
                  rows={2}
                  maxLength={500}
                  placeholder="PIN, PUK, Code d'activation…"
                  value={resLog}
                  onChange={(e) => setResLog(e.target.value)}
                />
              </Field>

              {/* Actions */}
              <div className="ccrp-actions">
                <button type="button" className="ccrp-btn ccrp-btn--ghost"
                  onClick={() => setShowCancel(true)}>
                  {t("common.cancel")}
                </button>
                <button type="button" className="ccrp-btn ccrp-btn--primary"
                  disabled={submitting} onClick={handleSubmit}>
                  {submitting ? t("common.loading") : `✓ ${t("createContract.btnCreate")}`}
                </button>
              </div>
            </div>
          </div>
        </main>
      </div>

      {showCancel && (
        <CancelDialog
          onConfirm={() => navigate("/admin/clients")}
          onCancel={() => setShowCancel(false)}
          t={t}
        />
      )}
    </div>
  );
}
