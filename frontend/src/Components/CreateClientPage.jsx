import { useState, useEffect } from "react";
import { DashboardHeader, DashboardSidebar } from "./AdminDashboard";
import { navigate } from "../utils/navigate";
import { useToast } from "./ToastContext";
import { useLanguage } from "./LanguageContext";
import "./CreateClientPage.css";

const API_BASE = "http://localhost:8080";

function getAuthHeaders() {
  return {
    "Content-Type": "application/json",
  };
}

// ── Stepper ──────────────────────────────────────────────────────────────────
function Stepper({ step, t }) {
  const steps = [t("createClient.step1"), t("createClient.step2")];
  return (
    <div className="ccp-stepper">
      {steps.map((label, i) => (
        <div key={i} className={`ccp-step${step === i + 1 ? " active" : step > i + 1 ? " done" : ""}`}>
          <div className="ccp-step-circle">
            {step > i + 1 ? "✓" : i + 1}
          </div>
          <span className="ccp-step-label">{label}</span>
          {i < steps.length - 1 && <div className="ccp-step-line" />}
        </div>
      ))}
    </div>
  );
}

// ── Confirm cancel dialog ─────────────────────────────────────────────────────
function CancelDialog({ onConfirm, onCancel, t }) {
  return (
    <div className="ccp-overlay" role="dialog" aria-modal="true">
      <div className="ccp-dialog">
        <div className="ccp-dialog-icon">⚠️</div>
        <h3>{t("createClient.cancelDialogTitle")}</h3>
        <p>{t("createClient.cancelDialogMsg")}</p>
        <div className="ccp-dialog-actions">
          <button className="ccp-btn ccp-btn--ghost" onClick={onCancel}>{t("common.continue")}</button>
          <button className="ccp-btn ccp-btn--danger" onClick={onConfirm}>{t("common.quit")}</button>
        </div>
      </div>
    </div>
  );
}

// ── Copy ID button ────────────────────────────────────────────────────────────
function CopyButton({ text, t }) {
  const [copied, setCopied] = useState(false);
  const handleCopy = () => {
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    });
  };
  return (
    <button type="button" className="ccp-copy-btn" onClick={handleCopy} title={t("common.copy")}>
      {copied ? "✓" : "⧉"}
    </button>
  );
}

// ── Field component ───────────────────────────────────────────────────────────
function Field({ label, required, error, children }) {
  return (
    <div className={`ccp-field${error ? " has-error" : ""}`}>
      <label className="ccp-label">{label}{required && <span className="ccp-req">*</span>}</label>
      {children}
      {error && <span className="ccp-error">{error}</span>}
    </div>
  );
}

// ── Step 1 ────────────────────────────────────────────────────────────────────
function Step1({ clientId, loadingId, clientType, setClientType, onNext, onCancel, t }) {
  return (
    <div className="ccp-step-body">
      <h2 className="ccp-step-title">{t("createClient.step1")}</h2>
      <p className="ccp-step-desc">{t("createClient.typeTitle")}</p>

      <div className="ccp-id-field">
        <label className="ccp-label">
          {t("createClient.idPreview")} <span className="ccp-req">*</span>
        </label>
        <div className="ccp-id-input-wrap">
          <input
            className="ccp-input ccp-input--readonly"
            value={loadingId ? t("common.loading") : clientId}
            readOnly
            disabled
          />
          {clientId && <CopyButton text={clientId} t={t} />}
        </div>
      </div>

      <div className="ccp-type-cards">
        <label className={`ccp-type-card${clientType === "grand_public" ? " selected" : ""}`}>
          <input type="radio" name="type" value="grand_public"
            checked={clientType === "grand_public"}
            onChange={() => setClientType("grand_public")} />
          <span className="ccp-type-card-icon">👤</span>
          <span className="ccp-type-card-title">{t("createClient.grandPublicTitle")}</span>
          <span className="ccp-type-card-desc">{t("createClient.grandPublicDesc")}</span>
        </label>
        <label className={`ccp-type-card${clientType === "entreprise" ? " selected" : ""}`}>
          <input type="radio" name="type" value="entreprise"
            checked={clientType === "entreprise"}
            onChange={() => setClientType("entreprise")} />
          <span className="ccp-type-card-icon">🏢</span>
          <span className="ccp-type-card-title">{t("createClient.entrepriseTitle")}</span>
          <span className="ccp-type-card-desc">{t("createClient.entrepriseDesc")}</span>
        </label>
      </div>

      <div className="ccp-nav-actions">
        <button type="button" className="ccp-btn ccp-btn--ghost" onClick={onCancel}>{t("common.cancel")}</button>
        <button
          type="button"
          className="ccp-btn ccp-btn--primary"
          disabled={!clientType || loadingId}
          onClick={onNext}
        >
          {t("common.next")} →
        </button>
      </div>
    </div>
  );
}

function generateRandomPassword(length = 12) {
  const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const lower = 'abcdefghijkmnpqrstuvwxyz';
  const digits = '23456789';
  const specials = '!@#$%&*?+-=';
  const all = upper + lower + digits + specials;

  let pwd = [
    upper[Math.floor(Math.random() * upper.length)],
    lower[Math.floor(Math.random() * lower.length)],
    digits[Math.floor(Math.random() * digits.length)],
    specials[Math.floor(Math.random() * specials.length)],
  ];

  for (let i = 4; i < length; i++) {
    pwd.push(all[Math.floor(Math.random() * all.length)]);
  }

  for (let i = pwd.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pwd[i], pwd[j]] = [pwd[j], pwd[i]];
  }

  return pwd.join('');
}

function calculatePasswordStrength(pwd) {
  if (!pwd) return 0;
  let score = 0;
  if (pwd.length >= 6) score += 1;
  if (pwd.length >= 10) score += 1;
  if (/[A-Z]/.test(pwd) && /[a-z]/.test(pwd)) score += 1;
  if (/[0-9]/.test(pwd) && /[^A-Za-z0-9]/.test(pwd)) score += 1;
  return score;
}

function PasswordFields({ form, setForm, errors, t }) {
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleGenerate = () => {
    const generated = generateRandomPassword(12);
    setForm((prev) => ({
      ...prev,
      password: generated,
      confirmPassword: generated,
    }));
    navigator.clipboard.writeText(generated).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  const handleCopy = () => {
    if (!form.password) return;
    navigator.clipboard.writeText(form.password).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  const strength = calculatePasswordStrength(form.password || "");
  const strengthLabels = [
    t("createClient.passwordStrength.veryWeak"),
    t("createClient.passwordStrength.weak"),
    t("createClient.passwordStrength.medium"),
    t("createClient.passwordStrength.strong"),
    t("createClient.passwordStrength.veryStrong"),
  ];

  return (
    <div className="ccp-password-section">
      <div className="ccp-password-section-header">
        <span className="ccp-password-title">
          <span>🔑</span> {t("createClient.passwordSectionTitle")}
        </span>
        <button
          type="button"
          className="ccp-gen-btn"
          onClick={handleGenerate}
          title={t("createClient.btnGeneratePassword")}
        >
          🎲 {t("createClient.btnGeneratePassword")}
        </button>
      </div>

      <div className="ccp-row">
        <Field label={t("createClient.passwordLabel")} required error={errors.password}>
          <div className="ccp-password-input-wrap">
            <input
              type={showPassword ? "text" : "password"}
              className="ccp-input"
              value={form.password || ""}
              placeholder={t("createClient.passwordPlaceholder")}
              onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))}
              autoComplete="new-password"
            />
            <div className="ccp-password-actions">
              <button
                type="button"
                className="ccp-icon-btn"
                onClick={() => setShowPassword(!showPassword)}
                title={showPassword ? t("createClient.hidePassword") : t("createClient.showPassword")}
              >
                {showPassword ? "🙈" : "👁️"}
              </button>
              {form.password && (
                <button
                  type="button"
                  className="ccp-icon-btn"
                  onClick={handleCopy}
                  title={copied ? t("createClient.copiedPassword") : t("createClient.btnCopy")}
                >
                  {copied ? "✓" : "📋"}
                </button>
              )}
            </div>
          </div>
        </Field>

        <Field label={t("createClient.confirmPasswordLabel")} required error={errors.confirmPassword}>
          <div className="ccp-password-input-wrap">
            <input
              type={showConfirm ? "text" : "password"}
              className="ccp-input"
              value={form.confirmPassword || ""}
              placeholder={t("createClient.confirmPasswordPlaceholder")}
              onChange={(e) => setForm((p) => ({ ...p, confirmPassword: e.target.value }))}
              autoComplete="new-password"
            />
            <div className="ccp-password-actions">
              <button
                type="button"
                className="ccp-icon-btn"
                onClick={() => setShowConfirm(!showConfirm)}
                title={showConfirm ? t("createClient.hidePassword") : t("createClient.showPassword")}
              >
                {showConfirm ? "🙈" : "👁️"}
              </button>
            </div>
          </div>
        </Field>
      </div>

      {form.password && (
        <div className="ccp-strength-box">
          <div className="ccp-strength-header">
            <span>{t("createClient.passwordStrength.label")}</span>
            <span className={`ccp-strength-badge strength-${strength}`}>
              {strengthLabels[strength]}
            </span>
          </div>
          <div className="ccp-strength-bars">
            {[1, 2, 3, 4].map((idx) => (
              <div
                key={idx}
                className={`ccp-strength-bar-segment ${strength >= idx ? `active-${strength}` : ""}`}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ── Step 2 Grand Public ───────────────────────────────────────────────────────
function GrandPublicForm({ form, setForm, errors, t }) {
  return (
    <>
      <div className="ccp-row">
        <Field label={t("clientManagement.fields.lastname")} required error={errors.lastname}>
          <input className="ccp-input" maxLength={50} value={form.lastname || ""}
            onChange={(e) => setForm((p) => ({ ...p, lastname: e.target.value }))} />
        </Field>
        <Field label={t("clientManagement.fields.firstname")} required error={errors.firstname}>
          <input className="ccp-input" maxLength={50} value={form.firstname || ""}
            onChange={(e) => setForm((p) => ({ ...p, firstname: e.target.value }))} />
        </Field>
      </div>

      <Field label={t("clientManagement.fields.dob")} required error={errors.dateOfBirth}>
        <input type="date" className="ccp-input" value={form.dateOfBirth || ""}
          onChange={(e) => setForm((p) => ({ ...p, dateOfBirth: e.target.value }))} />
      </Field>

      <Field label={t("clientManagement.fields.idType")} required error={errors.idType}>
        <div className="ccp-inline-radio">
          <label className={`ccp-radio-pill${form.idType === "cin" ? " active" : ""}`}>
            <input type="radio" name="idType" value="cin"
              checked={form.idType === "cin"}
              onChange={() => setForm((p) => ({ ...p, idType: "cin", passport: "" }))} />
            {t("clientManagement.fields.cin")}
          </label>
          <label className={`ccp-radio-pill${form.idType === "passport" ? " active" : ""}`}>
            <input type="radio" name="idType" value="passport"
              checked={form.idType === "passport"}
              onChange={() => setForm((p) => ({ ...p, idType: "passport", cin: "" }))} />
            {t("clientManagement.fields.passport")}
          </label>
        </div>
      </Field>

      {form.idType === "cin" && (
        <Field label={t("clientManagement.fields.cin")} required error={errors.cin}>
          <input className="ccp-input" maxLength={8} value={form.cin || ""}
            onChange={(e) => setForm((p) => ({ ...p, cin: e.target.value }))} />
        </Field>
      )}
      {form.idType === "passport" && (
        <Field label={t("clientManagement.fields.passport")} required error={errors.passport}>
          <input className="ccp-input" maxLength={20} value={form.passport || ""}
            onChange={(e) => setForm((p) => ({ ...p, passport: e.target.value }))} />
        </Field>
      )}

      <Field label={t("clientManagement.fields.phone")} required error={errors.phone}>
        <input className="ccp-input" placeholder="+216 XXXXXXXX" value={form.phone || ""}
          onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))} />
      </Field>

      <Field label={t("clientManagement.fields.email")} required error={errors.email}>
        <input type="email" className="ccp-input" value={form.email || ""}
          onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))} />
      </Field>

      <Field label={t("clientManagement.fields.address")} required error={errors.address}>
        <textarea className="ccp-textarea" maxLength={200} rows={3} value={form.address || ""}
          onChange={(e) => setForm((p) => ({ ...p, address: e.target.value }))} />
      </Field>

      <Field label={t("clientManagement.fields.info")} error={errors.info}>
        <textarea className="ccp-textarea" maxLength={500} rows={3} value={form.info || ""}
          placeholder={t("clientManagement.fields.info")}
          onChange={(e) => setForm((p) => ({ ...p, info: e.target.value }))} />
      </Field>

      <PasswordFields form={form} setForm={setForm} errors={errors} t={t} />
    </>
  );
}

// ── Step 2 Entreprise ─────────────────────────────────────────────────────────
function EntrepriseForm({ form, setForm, errors, t }) {
  return (
    <>
      <Field label={t("clientManagement.fields.companyName")} required error={errors.companyName}>
        <input className="ccp-input" maxLength={100} value={form.companyName || ""}
          onChange={(e) => setForm((p) => ({ ...p, companyName: e.target.value }))} />
      </Field>

      <Field label={t("clientManagement.fields.taxNumber")} required error={errors.taxNumber}>
        <input className="ccp-input" value={form.taxNumber || ""}
          onChange={(e) => setForm((p) => ({ ...p, taxNumber: e.target.value }))} />
      </Field>

      <Field label={t("clientManagement.fields.email")} required error={errors.email}>
        <input type="email" className="ccp-input" value={form.email || ""}
          onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))} />
      </Field>

      <Field label={t("clientManagement.fields.phoneEnterprise")} required error={errors.phone}>
        <input className="ccp-input" placeholder="+216 XXXXXXXX" value={form.phone || ""}
          onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))} />
      </Field>

      <Field label={t("clientManagement.fields.address")} required error={errors.address}>
        <textarea className="ccp-textarea" maxLength={200} rows={3} value={form.address || ""}
          onChange={(e) => setForm((p) => ({ ...p, address: e.target.value }))} />
      </Field>

      <Field label={t("clientManagement.fields.website")} error={errors.website}>
        <input type="url" className="ccp-input" placeholder="https://exemple.com" value={form.website || ""}
          onChange={(e) => setForm((p) => ({ ...p, website: e.target.value }))} />
      </Field>

      <Field label={t("clientManagement.fields.contactPerson")} required error={errors.contactPerson}>
        <input className="ccp-input" value={form.contactPerson || ""}
          placeholder={t("clientManagement.fields.contactPerson")}
          onChange={(e) => setForm((p) => ({ ...p, contactPerson: e.target.value }))} />
      </Field>

      <PasswordFields form={form} setForm={setForm} errors={errors} t={t} />
    </>
  );
}

// ── Validation ────────────────────────────────────────────────────────────────
function validate(form, type, t) {
  const errs = {};
  const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  if (!form.email?.trim()) errs.email = t("createClient.validation.emailRequired");
  else if (!emailRe.test(form.email)) errs.email = t("createClient.validation.emailInvalid");

  if (!form.phone?.trim()) errs.phone = t("createClient.validation.phoneRequired");
  if (!form.address?.trim()) errs.address = t("createClient.validation.addressRequired");

  if (type === "grand_public") {
    if (!form.lastname?.trim())    errs.lastname    = t("createClient.validation.lastnameRequired");
    if (!form.firstname?.trim())   errs.firstname   = t("createClient.validation.firstnameRequired");
    if (!form.dateOfBirth)         errs.dateOfBirth = t("createClient.validation.dobRequired");
    if (!form.idType)              errs.idType      = t("createClient.validation.idNumberRequired");
    if (form.idType === "cin"      && !form.cin?.trim())      errs.cin      = t("createClient.validation.idNumberRequired");
    if (form.idType === "passport" && !form.passport?.trim()) errs.passport = t("createClient.validation.idNumberRequired");
  }

  if (type === "entreprise") {
    if (!form.companyName?.trim())   errs.companyName   = t("createClient.validation.companyNameRequired");
    if (!form.taxNumber?.trim())     errs.taxNumber     = t("createClient.validation.taxNumberRequired");
    if (!form.contactPerson?.trim()) errs.contactPerson = t("clientManagement.fields.contactPerson");
  }

  // Password validation
  if (!form.password?.trim()) {
    errs.password = t("createClient.validation.passwordRequired");
  } else if (form.password.trim().length < 6) {
    errs.password = t("createClient.validation.passwordMinLength");
  }

  if (!form.confirmPassword?.trim()) {
    errs.confirmPassword = t("createClient.validation.passwordRequired");
  } else if (form.password && form.confirmPassword && form.password !== form.confirmPassword) {
    errs.confirmPassword = t("createClient.validation.passwordMismatch");
  }

  return errs;
}

// ── Main Page ─────────────────────────────────────────────────────────────────
export default function CreateClientPage() {
  const loginId = sessionStorage.getItem("loginId");
  const { addToast } = useToast();
  const { t } = useLanguage();

  const [step,        setStep]        = useState(1);
  const [clientId,    setClientId]    = useState("");
  const [loadingId,   setLoadingId]   = useState(true);
  const [clientType,  setClientType]  = useState("grand_public");
  const [form,        setForm]        = useState({});
  const [errors,      setErrors]      = useState({});
  const [submitting,  setSubmitting]  = useState(false);
  const [showCancel,  setShowCancel]  = useState(false);

  // ── Generate ID on mount ────────────────────────────────────────────────
  useEffect(() => {
    (async () => {
      try {
        const res = await fetch(`${API_BASE}/api/clients/generate-id`, {
          headers: getAuthHeaders(),
        });
        if (res.ok) {
          const data = await res.json();
          setClientId(data.id);
        }
      } finally {
        setLoadingId(false);
      }
    })();
  }, []);

  const handleStep1Next = () => {
    if (!clientType) return;
    setStep(2);
  };

  const handleSubmit = async () => {
    const errs = validate(form, clientType, t);
    if (Object.keys(errs).length > 0) { setErrors(errs); return; }
    setErrors({});
    setSubmitting(true);

    let finalId = clientId;
    if (!finalId) {
      try {
        const idRes = await fetch(`${API_BASE}/api/clients/generate-id`);
        if (idRes.ok) {
          const idData = await idRes.json();
          finalId = idData.id;
        }
      } catch (e) {}
    }

    const payload = {
      ...form,
      id:   finalId || ("CUST" + Math.floor(10000000 + Math.random() * 90000000)),
      type: clientType,
      password: form.password?.trim(),
    };
    delete payload.confirmPassword;

    try {
      const res = await fetch(`${API_BASE}/api/clients/create`, {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        addToast(t("createClient.toastSuccess"), "success");
        navigate("/admin/clients");
      } else {
        addToast(data.message || t("createClient.toastError"), "error");
      }
    } catch (err) {
      console.error("Create client error:", err);
      addToast(t("createClient.toastError"), "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="dashboard-root">
      <DashboardHeader loginId={loginId} />
      <div className="dashboard-body">
        <DashboardSidebar activeItem="clients" />

        <main className="dashboard-main ccp-main">
          <div className="ccp-card">
            {/* Page title */}
            <div className="ccp-card-header">
              <h1 className="ccp-title">
                <span className="ccp-title-icon">👤</span>
                {t("createClient.title")}
              </h1>
              <Stepper step={step} t={t} />
            </div>

            <div className="ccp-card-body">
              {step === 1 && (
                <Step1
                  clientId={clientId}
                  loadingId={loadingId}
                  clientType={clientType}
                  setClientType={setClientType}
                  onNext={handleStep1Next}
                  onCancel={() => setShowCancel(true)}
                  t={t}
                />
              )}

              {step === 2 && (
                <div className="ccp-step-body">
                  <h2 className="ccp-step-title">
                    {t("createClient.infoTitle")} ({clientType === "entreprise" ? t("createClient.entrepriseTitle") : t("createClient.grandPublicTitle")})
                  </h2>
                  <p className="ccp-step-desc">
                    {t("createClient.subtitle")}
                  </p>

                  <div className="ccp-form-scroll">
                    {clientType === "grand_public"
                      ? <GrandPublicForm form={form} setForm={setForm} errors={errors} t={t} />
                      : <EntrepriseForm  form={form} setForm={setForm} errors={errors} t={t} />
                    }
                  </div>

                  <div className="ccp-nav-actions">
                    <button type="button" className="ccp-btn ccp-btn--ghost"
                      onClick={() => setStep(1)}>← {t("common.back")}</button>
                    <button type="button" className="ccp-btn ccp-btn--ghost"
                      onClick={() => setShowCancel(true)}>{t("common.cancel")}</button>
                    <button type="button" className="ccp-btn ccp-btn--primary"
                      disabled={submitting} onClick={handleSubmit}>
                      {submitting ? t("common.loading") : `✓ ${t("createClient.btnSave")}`}
                    </button>
                  </div>
                </div>
              )}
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
