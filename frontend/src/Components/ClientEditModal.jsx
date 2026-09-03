import { useState, useEffect, useCallback } from "react";
import { useToast } from "./ToastContext";
import { useLanguage } from "./LanguageContext";
import "./ClientEditModal.css";

const API_BASE = "http://localhost:8080";

function getAuthHeaders() {
  return {
    "Content-Type": "application/json",
  };
}

function normalizeVal(v) {
  if (v === null || v === undefined) return "";
  return String(v).trim();
}

function clientDisplayName(c) {
  if (!c) return "—";
  if (c.type === "entreprise") return c.companyName || "—";
  return [c.firstname, c.lastname].filter(Boolean).join(" ") || "—";
}

export default function ClientEditModal({ client, isOpen, onClose, onSave }) {
  const { addToast } = useToast();
  const { t } = useLanguage();

  const [formData, setFormData] = useState({});
  const [originalData, setOriginalData] = useState({});
  const [changedFields, setChangedFields] = useState(new Set());
  const [hasChanges, setHasChanges] = useState(false);
  const [errors, setErrors] = useState({});
  const [savingAction, setSavingAction] = useState(null); // 'apply' | 'confirm' | null
  const [showDiscardConfirm, setShowDiscardConfirm] = useState(false);
  const [copiedId, setCopiedId] = useState(false);
  const [justSaved, setJustSaved] = useState(false);

  // ── Initialize form data from client prop ─────────────────────────────────
  useEffect(() => {
    if (client && isOpen) {
      const initial = {
        id: client.id || "",
        type: client.type || "grand_public",
        email: client.email || "",
        phone: client.phone || client.phoneEnterprise || "",
        address: client.address || "",
        // Grand Public
        firstname: client.firstname || "",
        lastname: client.lastname || "",
        dateOfBirth: client.dateOfBirth || "",
        idType: client.idType || (client.passport ? "passport" : "cin"),
        cin: client.cin || "",
        passport: client.passport || "",
        info: client.info || "",
        // Entreprise
        companyName: client.companyName || "",
        taxNumber: client.taxNumber || "",
        website: client.website || "",
        contactPerson: client.contactPerson || "",
        phoneEnterprise: client.phoneEnterprise || client.phone || "",
      };

      setFormData(initial);
      setOriginalData(initial);
      setChangedFields(new Set());
      setHasChanges(false);
      setErrors({});
      setShowDiscardConfirm(false);
      setSavingAction(null);
      setJustSaved(false);
    }
  }, [client, isOpen]);

  // ── Detect changed fields against originalData ────────────────────────────
  useEffect(() => {
    if (!originalData.id) return;
    const diffs = new Set();

    const keys = [
      "type", "email", "phone", "address",
      "firstname", "lastname", "dateOfBirth", "idType", "cin", "passport", "info",
      "companyName", "taxNumber", "website", "contactPerson", "phoneEnterprise"
    ];

    keys.forEach((k) => {
      if (normalizeVal(formData[k]) !== normalizeVal(originalData[k])) {
        diffs.add(k);
      }
    });

    setChangedFields(diffs);
    setHasChanges(diffs.size > 0);
  }, [formData, originalData]);

  // ── Input Change Handler ──────────────────────────────────────────────────
  const handleChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    setJustSaved(false);
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  // ── Type Switcher ─────────────────────────────────────────────────────────
  const handleTypeChange = (type) => {
    setFormData((prev) => ({
      ...prev,
      type,
      idType: type === "grand_public" ? (prev.idType || "cin") : prev.idType,
    }));
    setJustSaved(false);
    setErrors({});
  };

  // ── Validation ────────────────────────────────────────────────────────────
  const validate = () => {
    const errs = {};
    const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    // Email
    if (!formData.email || !formData.email.trim()) {
      errs.email = t("createClient.validation.emailRequired") || "L'adresse email est obligatoire";
    } else if (!emailRe.test(formData.email.trim())) {
      errs.email = t("createClient.validation.emailInvalid") || "Format d'adresse email invalide";
    }

    // Phone
    if (!formData.phone || !formData.phone.trim()) {
      errs.phone = t("createClient.validation.phoneRequired") || "Le numéro de téléphone est obligatoire";
    }

    // Address
    if (!formData.address || !formData.address.trim()) {
      errs.address = t("createClient.validation.addressRequired") || "L'adresse est obligatoire";
    }

    // Grand Public specific
    if (formData.type === "grand_public") {
      if (!formData.firstname || !formData.firstname.trim()) {
        errs.firstname = t("createClient.validation.firstnameRequired") || "Le prénom est obligatoire";
      }
      if (!formData.lastname || !formData.lastname.trim()) {
        errs.lastname = t("createClient.validation.lastnameRequired") || "Le nom est obligatoire";
      }
      if (!formData.dateOfBirth) {
        errs.dateOfBirth = t("createClient.validation.dobRequired") || "La date de naissance est obligatoire";
      }

      if (formData.idType === "cin") {
        if (!formData.cin || !formData.cin.trim()) {
          errs.cin = t("createClient.validation.idNumberRequired") || "Le numéro CIN est obligatoire";
        } else if (!/^\d{8}$/.test(formData.cin.trim())) {
          errs.cin = t("createClient.validation.cinInvalid") || "Le CIN doit comporter exactement 8 chiffres";
        }
      } else if (formData.idType === "passport") {
        if (!formData.passport || !formData.passport.trim()) {
          errs.passport = t("createClient.validation.idNumberRequired") || "Le numéro de passeport est obligatoire";
        }
      }
    }

    // Entreprise specific
    if (formData.type === "entreprise") {
      if (!formData.companyName || !formData.companyName.trim()) {
        errs.companyName = t("createClient.validation.companyNameRequired") || "La raison sociale est obligatoire";
      }
      if (!formData.taxNumber || !formData.taxNumber.trim()) {
        errs.taxNumber = t("createClient.validation.taxNumberRequired") || "Le matricule fiscal est obligatoire";
      }
      if (!formData.contactPerson || !formData.contactPerson.trim()) {
        errs.contactPerson = t("clientManagement.fields.contactPerson") || "La personne de contact est obligatoire";
      }
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  // ── Save Handler ──────────────────────────────────────────────────────────
  const handleSave = async (closeOnSuccess = false) => {
    if (!validate()) {
      return;
    }

    const action = closeOnSuccess ? "confirm" : "apply";
    setSavingAction(action);
    setErrors({});

    const payload = {
      type: formData.type,
      email: formData.email.trim(),
      phone: formData.phone.trim(),
      address: formData.address.trim(),
    };

    if (formData.type === "grand_public") {
      payload.firstname = formData.firstname.trim();
      payload.lastname = formData.lastname.trim();
      payload.dateOfBirth = formData.dateOfBirth;
      payload.idType = formData.idType;
      payload.cin = formData.idType === "cin" ? formData.cin.trim() : "";
      payload.passport = formData.idType === "passport" ? formData.passport.trim() : "";
      payload.info = formData.info || "";
    } else {
      payload.companyName = formData.companyName.trim();
      payload.taxNumber = formData.taxNumber.trim();
      payload.website = formData.website ? formData.website.trim() : "";
      payload.contactPerson = formData.contactPerson.trim();
      payload.phoneEnterprise = (formData.phoneEnterprise || formData.phone).trim();
    }

    try {
      const res = await fetch(`${API_BASE}/api/clients/${formData.id}`, {
        method: "PATCH",
        headers: getAuthHeaders(),
        body: JSON.stringify(payload),
      });

      const data = await res.json().catch(() => ({}));

      if (res.ok && data.client) {
        addToast(t("clientManagement.toastSaved") || "Client mis à jour avec succès", "success");
        onSave(data.client);

        if (closeOnSuccess) {
          onClose();
        } else {
          // Reset baseline to newly saved data
          const updated = {
            ...formData,
            ...data.client,
          };
          setFormData(updated);
          setOriginalData(updated);
          setChangedFields(new Set());
          setHasChanges(false);
          setJustSaved(true);
        }
      } else {
        if (data.field && data.message) {
          setErrors({ [data.field]: data.message, general: data.message });
        } else {
          setErrors({ general: data.message || t("clientManagement.toastSaveError") || "Erreur lors de la mise à jour" });
        }
        addToast(data.message || t("clientManagement.toastSaveError") || "Erreur lors de la mise à jour", "error");
      }
    } catch (err) {
      console.error("Client update error:", err);
      setErrors({ general: t("clientManagement.toastSaveError") || "Erreur de communication avec le serveur" });
      addToast(t("clientManagement.toastSaveError") || "Erreur lors de la mise à jour", "error");
    } finally {
      setSavingAction(null);
    }
  };

  // ── Discard / Close Handling ──────────────────────────────────────────────
  const handleRequestClose = useCallback(() => {
    if (hasChanges) {
      setShowDiscardConfirm(true);
    } else {
      onClose();
    }
  }, [hasChanges, onClose]);

  // ── Keyboard Escape support ───────────────────────────────────────────────
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        if (showDiscardConfirm) {
          setShowDiscardConfirm(false);
        } else {
          handleRequestClose();
        }
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, showDiscardConfirm, handleRequestClose]);

  // ── Copy Client ID ────────────────────────────────────────────────────────
  const handleCopyId = () => {
    if (!formData.id) return;
    navigator.clipboard.writeText(formData.id).then(() => {
      setCopiedId(true);
      setTimeout(() => setCopiedId(false), 1500);
    });
  };

  if (!isOpen || !client) return null;

  const isGrandPublic = formData.type === "grand_public";
  const displayName = clientDisplayName(formData);

  return (
    <div
      className="cem-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cem-modal-title"
      onClick={handleRequestClose}
    >
      <div className="cem-card" onClick={(e) => e.stopPropagation()}>

        {/* ── Discard confirmation modal ─────────────────────────────────── */}
        {showDiscardConfirm && (
          <div className="cem-confirm-overlay" onClick={() => setShowDiscardConfirm(false)}>
            <div className="cem-confirm-box" onClick={(e) => e.stopPropagation()}>
              <div className="cem-confirm-icon">⚠️</div>
              <h4 className="cem-confirm-title">
                {t("createClient.cancelDialogTitle") || "Modifications non enregistrées"}
              </h4>
              <p className="cem-confirm-text">
                {t("clientManagement.unsavedChangesConfirm") || "Êtes-vous sûr ? Les modifications non enregistrées seront perdues."}
              </p>
              <div className="cem-confirm-actions">
                <button
                  type="button"
                  className="cem-btn cem-btn--cancel"
                  onClick={() => setShowDiscardConfirm(false)}
                >
                  {t("clientManagement.continueEditing") || "Continuer l'édition"}
                </button>
                <button
                  type="button"
                  className="cem-btn cem-btn--confirm"
                  style={{ background: "#dc2626" }}
                  onClick={() => {
                    setShowDiscardConfirm(false);
                    onClose();
                  }}
                >
                  {t("clientManagement.discardChanges") || "Fermer sans sauvegarder"}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ── Header ────────────────────────────────────────────────────── */}
        <div className="cem-header">
          <div className="cem-header-left">
            <div className="cem-header-icon">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
                   strokeLinecap="round" strokeLinejoin="round">
                <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
              </svg>
            </div>
            <div className="cem-header-info">
              <h3 id="cem-modal-title" className="cem-title">
                {t("clientManagement.editModalTitle", { name: displayName })}
              </h3>
              <p className="cem-subtitle">
                <span className="cem-badge-id">{formData.id}</span>
                <span>•</span>
                <span>{isGrandPublic ? t("clientManagement.grandPublic") : t("clientManagement.entreprise")}</span>
              </p>
            </div>
          </div>
          <button
            type="button"
            className="cem-btn-close"
            onClick={handleRequestClose}
            aria-label={t("common.close") || "Fermer"}
            title={t("common.close") || "Fermer"}
          >
            ✕
          </button>
        </div>

        {/* ── Notification Banners ──────────────────────────────────────── */}
        {(hasChanges || errors.general) && (
          <div className="cem-banner-wrap">
            {errors.general && (
              <div className="cem-banner cem-banner--error">
                <span className="cem-banner-icon">⚠️</span>
                <span>{errors.general}</span>
              </div>
            )}
            {hasChanges && !errors.general && (
              <div className="cem-banner cem-banner--changes">
                <span className="cem-banner-icon">✏️</span>
                <span>{t("clientManagement.unsavedChanges") || "Modifications non sauvegardées"}</span>
              </div>
            )}
          </div>
        )}

        {/* ── Body ──────────────────────────────────────────────────────── */}
        <form
          className="cem-body"
          onSubmit={(e) => {
            e.preventDefault();
            handleSave(true);
          }}
        >
          {/* Readonly ID preview */}
          <div className="cem-readonly-field">
            <span className="cem-readonly-label">{t("clientManagement.fields.id") || "ID Client"}</span>
            <div className="cem-readonly-val-wrap">
              <span className="cem-readonly-val">{formData.id}</span>
              <button
                type="button"
                className="cem-btn-copy"
                onClick={handleCopyId}
                title={t("common.copy") || "Copier"}
              >
                {copiedId ? "✓" : "⧉"}
              </button>
            </div>
          </div>

          {/* Type Selector (Radio pills) */}
          <div className="cem-type-group">
            <label className="cem-label">
              <span>{t("clientManagement.fields.type") || "Type de Client"} <span className="cem-req">*</span></span>
              {changedFields.has("type") && <span className="cem-changed-tag">● {t("clientManagement.unsavedChanges") ? "Modifié" : "Modified"}</span>}
            </label>
            <div className="cem-type-pills">
              <label className={`cem-type-pill${isGrandPublic ? " active" : ""}`}>
                <input
                  type="radio"
                  name="type"
                  value="grand_public"
                  checked={isGrandPublic}
                  onChange={() => handleTypeChange("grand_public")}
                />
                <span>👤</span>
                <span>{t("clientManagement.grandPublic")}</span>
              </label>
              <label className={`cem-type-pill${!isGrandPublic ? " active" : ""}`}>
                <input
                  type="radio"
                  name="type"
                  value="entreprise"
                  checked={!isGrandPublic}
                  onChange={() => handleTypeChange("entreprise")}
                />
                <span>🏢</span>
                <span>{t("clientManagement.entreprise")}</span>
              </label>
            </div>
          </div>

          {/* ── Grand Public Fields ──────────────────────────────────────── */}
          {isGrandPublic ? (
            <>
              <div className="cem-row">
                <div className="cem-field">
                  <label className="cem-label">
                    <span>{t("clientManagement.fields.firstname") || "Prénom"} <span className="cem-req">*</span></span>
                    {changedFields.has("firstname") && <span className="cem-changed-tag">●</span>}
                  </label>
                  <input
                    type="text"
                    className={`cem-input${changedFields.has("firstname") ? " is-changed" : ""}${errors.firstname ? " has-error" : ""}`}
                    value={formData.firstname || ""}
                    onChange={(e) => handleChange("firstname", e.target.value)}
                    maxLength={50}
                  />
                  {errors.firstname && <span className="cem-error">⚠️ {errors.firstname}</span>}
                </div>

                <div className="cem-field">
                  <label className="cem-label">
                    <span>{t("clientManagement.fields.lastname") || "Nom"} <span className="cem-req">*</span></span>
                    {changedFields.has("lastname") && <span className="cem-changed-tag">●</span>}
                  </label>
                  <input
                    type="text"
                    className={`cem-input${changedFields.has("lastname") ? " is-changed" : ""}${errors.lastname ? " has-error" : ""}`}
                    value={formData.lastname || ""}
                    onChange={(e) => handleChange("lastname", e.target.value)}
                    maxLength={50}
                  />
                  {errors.lastname && <span className="cem-error">⚠️ {errors.lastname}</span>}
                </div>
              </div>

              <div className="cem-row">
                <div className="cem-field">
                  <label className="cem-label">
                    <span>{t("clientManagement.fields.dob") || "Date de naissance"} <span className="cem-req">*</span></span>
                    {changedFields.has("dateOfBirth") && <span className="cem-changed-tag">●</span>}
                  </label>
                  <input
                    type="date"
                    className={`cem-input${changedFields.has("dateOfBirth") ? " is-changed" : ""}${errors.dateOfBirth ? " has-error" : ""}`}
                    value={formData.dateOfBirth || ""}
                    onChange={(e) => handleChange("dateOfBirth", e.target.value)}
                  />
                  {errors.dateOfBirth && <span className="cem-error">⚠️ {errors.dateOfBirth}</span>}
                </div>

                <div className="cem-field">
                  <label className="cem-label">
                    <span>{t("clientManagement.fields.idType") || "Type de pièce"} <span className="cem-req">*</span></span>
                    {changedFields.has("idType") && <span className="cem-changed-tag">●</span>}
                  </label>
                  <div className="cem-inline-radio">
                    <label className={`cem-radio-chip${formData.idType === "cin" ? " active" : ""}`}>
                      <input
                        type="radio"
                        name="idType"
                        value="cin"
                        checked={formData.idType === "cin"}
                        onChange={() => handleChange("idType", "cin")}
                      />
                      {t("clientManagement.fields.cin") || "CIN"}
                    </label>
                    <label className={`cem-radio-chip${formData.idType === "passport" ? " active" : ""}`}>
                      <input
                        type="radio"
                        name="idType"
                        value="passport"
                        checked={formData.idType === "passport"}
                        onChange={() => handleChange("idType", "passport")}
                      />
                      {t("clientManagement.fields.passport") || "Passeport"}
                    </label>
                  </div>
                </div>
              </div>

              {formData.idType === "cin" ? (
                <div className="cem-field">
                  <label className="cem-label">
                    <span>{t("clientManagement.fields.cin") || "Numéro CIN (8 chiffres)"} <span className="cem-req">*</span></span>
                    {changedFields.has("cin") && <span className="cem-changed-tag">●</span>}
                  </label>
                  <input
                    type="text"
                    className={`cem-input${changedFields.has("cin") ? " is-changed" : ""}${errors.cin ? " has-error" : ""}`}
                    value={formData.cin || ""}
                    onChange={(e) => handleChange("cin", e.target.value)}
                    maxLength={8}
                    placeholder="12345678"
                  />
                  {errors.cin && <span className="cem-error">⚠️ {errors.cin}</span>}
                </div>
              ) : (
                <div className="cem-field">
                  <label className="cem-label">
                    <span>{t("clientManagement.fields.passport") || "Numéro Passeport"} <span className="cem-req">*</span></span>
                    {changedFields.has("passport") && <span className="cem-changed-tag">●</span>}
                  </label>
                  <input
                    type="text"
                    className={`cem-input${changedFields.has("passport") ? " is-changed" : ""}${errors.passport ? " has-error" : ""}`}
                    value={formData.passport || ""}
                    onChange={(e) => handleChange("passport", e.target.value)}
                    maxLength={20}
                  />
                  {errors.passport && <span className="cem-error">⚠️ {errors.passport}</span>}
                </div>
              )}

              <div className="cem-field">
                <label className="cem-label">
                  <span>{t("clientManagement.fields.info") || "Informations complémentaires (optionnel)"}</span>
                  {changedFields.has("info") && <span className="cem-changed-tag">●</span>}
                </label>
                <textarea
                  className={`cem-textarea${changedFields.has("info") ? " is-changed" : ""}`}
                  value={formData.info || ""}
                  onChange={(e) => handleChange("info", e.target.value)}
                  maxLength={500}
                  rows={2}
                />
              </div>
            </>
          ) : (
            /* ── Entreprise Fields ────────────────────────────────────────── */
            <>
              <div className="cem-field">
                <label className="cem-label">
                  <span>{t("clientManagement.fields.companyName") || "Raison sociale / Nom Entreprise"} <span className="cem-req">*</span></span>
                  {changedFields.has("companyName") && <span className="cem-changed-tag">●</span>}
                </label>
                <input
                  type="text"
                  className={`cem-input${changedFields.has("companyName") ? " is-changed" : ""}${errors.companyName ? " has-error" : ""}`}
                  value={formData.companyName || ""}
                  onChange={(e) => handleChange("companyName", e.target.value)}
                  maxLength={100}
                />
                {errors.companyName && <span className="cem-error">⚠️ {errors.companyName}</span>}
              </div>

              <div className="cem-row">
                <div className="cem-field">
                  <label className="cem-label">
                    <span>{t("clientManagement.fields.taxNumber") || "Matricule fiscal"} <span className="cem-req">*</span></span>
                    {changedFields.has("taxNumber") && <span className="cem-changed-tag">●</span>}
                  </label>
                  <input
                    type="text"
                    className={`cem-input${changedFields.has("taxNumber") ? " is-changed" : ""}${errors.taxNumber ? " has-error" : ""}`}
                    value={formData.taxNumber || ""}
                    onChange={(e) => handleChange("taxNumber", e.target.value)}
                  />
                  {errors.taxNumber && <span className="cem-error">⚠️ {errors.taxNumber}</span>}
                </div>

                <div className="cem-field">
                  <label className="cem-label">
                    <span>{t("clientManagement.fields.contactPerson") || "Personne de contact"} <span className="cem-req">*</span></span>
                    {changedFields.has("contactPerson") && <span className="cem-changed-tag">●</span>}
                  </label>
                  <input
                    type="text"
                    className={`cem-input${changedFields.has("contactPerson") ? " is-changed" : ""}${errors.contactPerson ? " has-error" : ""}`}
                    value={formData.contactPerson || ""}
                    onChange={(e) => handleChange("contactPerson", e.target.value)}
                  />
                  {errors.contactPerson && <span className="cem-error">⚠️ {errors.contactPerson}</span>}
                </div>
              </div>

              <div className="cem-field">
                <label className="cem-label">
                  <span>{t("clientManagement.fields.website") || "Site web (optionnel)"}</span>
                  {changedFields.has("website") && <span className="cem-changed-tag">●</span>}
                </label>
                <input
                  type="url"
                  className={`cem-input${changedFields.has("website") ? " is-changed" : ""}`}
                  value={formData.website || ""}
                  onChange={(e) => handleChange("website", e.target.value)}
                  placeholder="https://exemple.com"
                />
              </div>
            </>
          )}

          {/* ── Common Fields (Phone, Email, Address) ────────────────────── */}
          <div className="cem-row">
            <div className="cem-field">
              <label className="cem-label">
                <span>{t("clientManagement.fields.phone") || "Téléphone"} <span className="cem-req">*</span></span>
                {changedFields.has("phone") && <span className="cem-changed-tag">●</span>}
              </label>
              <input
                type="tel"
                className={`cem-input${changedFields.has("phone") ? " is-changed" : ""}${errors.phone ? " has-error" : ""}`}
                value={formData.phone || ""}
                onChange={(e) => handleChange("phone", e.target.value)}
                placeholder="+216 XXXXXXXX"
              />
              {errors.phone && <span className="cem-error">⚠️ {errors.phone}</span>}
            </div>

            <div className="cem-field">
              <label className="cem-label">
                <span>{t("clientManagement.fields.email") || "Email"} <span className="cem-req">*</span></span>
                {changedFields.has("email") && <span className="cem-changed-tag">●</span>}
              </label>
              <input
                type="email"
                className={`cem-input${changedFields.has("email") ? " is-changed" : ""}${errors.email ? " has-error" : ""}`}
                value={formData.email || ""}
                onChange={(e) => handleChange("email", e.target.value)}
                placeholder="client@domaine.com"
              />
              {errors.email && <span className="cem-error">⚠️ {errors.email}</span>}
            </div>
          </div>

          <div className="cem-field">
            <label className="cem-label">
              <span>{t("clientManagement.fields.address") || "Adresse"} <span className="cem-req">*</span></span>
              {changedFields.has("address") && <span className="cem-changed-tag">●</span>}
            </label>
            <textarea
              className={`cem-textarea${changedFields.has("address") ? " is-changed" : ""}${errors.address ? " has-error" : ""}`}
              value={formData.address || ""}
              onChange={(e) => handleChange("address", e.target.value)}
              rows={2}
              maxLength={200}
            />
            {errors.address && <span className="cem-error">⚠️ {errors.address}</span>}
          </div>
        </form>

        {/* ── Footer ────────────────────────────────────────────────────── */}
        <div className="cem-footer">
          <div className="cem-footer-status">
            {savingAction ? (
              <span className="cem-footer-status modified">
                <span className="cem-btn-spinner" /> {t("clientManagement.saving") || "Sauvegarde..."}
              </span>
            ) : hasChanges ? (
              <span className="cem-footer-status modified">
                ● {changedFields.size} {changedFields.size === 1 ? "champ modifié" : "champs modifiés"}
              </span>
            ) : justSaved ? (
              <span className="cem-footer-status saved">
                ✓ {t("clientManagement.saved") || "Sauvegardé"}
              </span>
            ) : (
              <span>✓ Aucune modification</span>
            )}
          </div>

          <div className="cem-footer-actions">
            <button
              type="button"
              className="cem-btn cem-btn--cancel"
              onClick={handleRequestClose}
              disabled={!!savingAction}
            >
              {t("clientManagement.btnCancel") || "Annuler"}
            </button>

            <button
              type="button"
              className="cem-btn cem-btn--apply"
              onClick={() => handleSave(false)}
              disabled={!hasChanges || !!savingAction}
            >
              {savingAction === "apply" ? (
                <>
                  <span className="cem-btn-spinner" />
                  {t("clientManagement.saving") || "Sauvegarde..."}
                </>
              ) : (
                t("clientManagement.btnApply") || "Appliquer"
              )}
            </button>

            <button
              type="button"
              className="cem-btn cem-btn--confirm"
              onClick={() => handleSave(true)}
              disabled={!hasChanges || !!savingAction}
            >
              {savingAction === "confirm" ? (
                <>
                  <span className="cem-btn-spinner" />
                  {t("clientManagement.confirming") || "Confirmation..."}
                </>
              ) : (
                `✓ ${t("clientManagement.btnConfirm") || "Confirmer"}`
              )}
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}
