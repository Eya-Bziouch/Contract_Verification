import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { useCart } from "./CartContext";
import { useToast } from "./ToastContext";
import { useLanguage } from "./LanguageContext";
import "./CartPanel.css";

// ── Helpers ──────────────────────────────────────────────────────────────────
function clientDisplayName(client) {
  if (!client) return "—";
  if (client.type === "entreprise") return client.companyName || "Entreprise";
  return [client.firstname, client.lastname].filter(Boolean).join(" ") || "Client";
}

// ── Dialog Icons ─────────────────────────────────────────────────────────────
function CheckIcon() {
  return (
    <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}

function TrashIcon() {
  return (
    <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="3 6 5 6 21 6" />
      <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
      <line x1="10" y1="11" x2="10" y2="17" />
      <line x1="14" y1="11" x2="14" y2="17" />
    </svg>
  );
}

// ── Centered Modal Dialog with blurred backdrop (rendered via Portal) ─────────
function ConfirmDialog({ title, message, contractId, onYes, onNo, yesLabel, noLabel, type = "confirm", processing = false }) {
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape" && !processing) {
        onNo();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onNo, processing]);

  const isRemove = type === "remove";

  return createPortal(
    <div
      className="cart-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cart-dialog-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !processing) onNo();
      }}
    >
      <div className="cart-dialog" onClick={(e) => e.stopPropagation()}>
        {/* Glow Icon */}
        <div className={`cart-dialog-icon-wrapper ${isRemove ? "cart-dialog-icon-wrapper--remove" : "cart-dialog-icon-wrapper--confirm"}`}>
          {isRemove ? <TrashIcon /> : <CheckIcon />}
        </div>

        {/* Title */}
        {title && <h3 id="cart-dialog-title" className="cart-dialog-title">{title}</h3>}

        {/* Highlighted Contract Code if present */}
        {contractId && (
          <div className="cart-dialog-code-pill">
            <span className="cart-dialog-code-label">Contrat</span>
            <span className="cart-dialog-code-val">{contractId}</span>
          </div>
        )}

        {/* Message */}
        <p className="cart-dialog-msg">{message}</p>

        {/* Actions */}
        <div className="cart-dialog-actions">
          <button
            type="button"
            className="cart-dialog-btn cart-dialog-btn--cancel"
            onClick={onNo}
            disabled={processing}
          >
            {noLabel || "Non"}
          </button>
          <button
            type="button"
            className={`cart-dialog-btn ${isRemove ? "cart-dialog-btn--danger" : "cart-dialog-btn--confirm"}`}
            onClick={onYes}
            disabled={processing}
          >
            {processing ? (
              <span className="cart-dialog-spinner" />
            ) : (
              yesLabel || "Oui"
            )}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}

// ── CartPanel Component ───────────────────────────────────────────────────────
export default function CartPanel({ onClose }) {
  const { cartItems, removeFromCart, confirmContract } = useCart();
  const { addToast } = useToast();
  const { t } = useLanguage();

  const [confirmItem, setConfirmItem] = useState(null); // item to confirm
  const [removeItem, setRemoveItem]   = useState(null); // item to remove
  const [processing, setProcessing]   = useState(false);

  // Close on Escape key
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape" && !confirmItem && !removeItem) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose, confirmItem, removeItem]);

  // ── Confirm action ────────────────────────────────────────────────────────
  const handleConfirmYes = async () => {
    if (!confirmItem || processing) return;
    setProcessing(true);
    try {
      await confirmContract(confirmItem.contract.id);
      addToast(t("cart.toastConfirmed"), "success");
    } catch (e) {
      addToast(e.message || t("cart.toastError"), "error");
    } finally {
      setProcessing(false);
      setConfirmItem(null);
    }
  };

  // ── Remove action (async — calls backend dismiss endpoint) ───────────────
  const handleRemoveYes = async () => {
    if (!removeItem || processing) return;
    setProcessing(true);
    try {
      await removeFromCart(removeItem.contract.id);
      addToast(t("cart.toastRemoved"), "info");
    } catch (e) {
      addToast(e.message || t("cart.toastError"), "error");
    } finally {
      setProcessing(false);
      setRemoveItem(null);
    }
  };

  return createPortal(
    <>
      {/* Backdrop */}
      <div className="cart-backdrop" onClick={onClose} aria-hidden="true" />

      {/* Panel */}
      <aside className="cart-panel" aria-label={t("cart.panelAria")}>
        {/* Header */}
        <div className="cart-panel-header">
          <div className="cart-panel-title">
            <span className="cart-panel-icon">🛒</span>
            <h2>{t("cart.title")}</h2>
            {cartItems.length > 0 && (
              <span className="cart-count-badge">{cartItems.length}</span>
            )}
          </div>
          <button className="cart-close-btn" onClick={onClose} aria-label={t("cart.closeAria")}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"
                 strokeLinecap="round" strokeLinejoin="round" width="20" height="20">
              <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>
        </div>

        {/* Body */}
        <div className="cart-panel-body">
          {cartItems.length === 0 ? (
            <div className="cart-empty">
              <span className="cart-empty-icon">🛒</span>
              <p>{t("cart.emptyDesc")}</p>
            </div>
          ) : (
            <ul className="cart-list">
              {cartItems.map(({ contract, offer, client }) => (
                <li key={contract.id} className="cart-item">
                  <div className="cart-item-header">
                    <span className="cart-item-code">{contract.id}</span>
                    <span className="cart-status-badge">{t("contractStatus.statuses.pending.label")}</span>
                  </div>
                  <div className="cart-item-details">
                    <div className="cart-item-row">
                      <span className="cart-item-label">{t("cart.client")}</span>
                      <span className="cart-item-val">
                        {clientDisplayName(client)}
                        <small> ({contract.clientId})</small>
                      </span>
                    </div>
                    <div className="cart-item-row">
                      <span className="cart-item-label">{t("cart.offer")}</span>
                      <span className="cart-item-val">{offer?.name || contract.offerId}</span>
                    </div>
                    {offer?.monthlyPrice && (
                      <div className="cart-item-row">
                        <span className="cart-item-label">{t("cart.monthlyPrice")}</span>
                        <span className="cart-item-val cart-item-price">
                          {Number(offer.monthlyPrice).toFixed(2)} TND{t("common.perMonth")}
                        </span>
                      </div>
                    )}
                  </div>
                  <div className="cart-item-actions">
                    <button
                      className="cart-btn cart-btn--confirm"
                      onClick={() => setConfirmItem({ contract, offer, client })}
                      disabled={processing}
                    >
                      ✓ {t("cart.btnConfirm")}
                    </button>
                    <button
                      className="cart-btn cart-btn--remove"
                      onClick={() => setRemoveItem({ contract, offer, client })}
                      disabled={processing}
                    >
                      🗑 {t("cart.btnRemove")}
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </aside>

      {/* Confirmation Dialogs */}
      {confirmItem && (
        <ConfirmDialog
          title={t("cart.confirmDialogTitle") || "Confirmer le contrat"}
          message={t("cart.confirmDialogMsg", { id: confirmItem.contract.id })}
          contractId={confirmItem.contract.id}
          type="confirm"
          processing={processing}
          onYes={handleConfirmYes}
          onNo={() => !processing && setConfirmItem(null)}
          yesLabel={t("common.yes")}
          noLabel={t("common.no")}
        />
      )}
      {removeItem && (
        <ConfirmDialog
          title={t("cart.removeDialogTitle") || "Retirer du panier"}
          message={t("cart.removeDialogMsg", { id: removeItem.contract.id })}
          contractId={removeItem.contract.id}
          type="remove"
          processing={processing}
          onYes={handleRemoveYes}
          onNo={() => !processing && setRemoveItem(null)}
          yesLabel={t("common.yes")}
          noLabel={t("common.no")}
        />
      )}
    </>,
    document.body
  );
}
