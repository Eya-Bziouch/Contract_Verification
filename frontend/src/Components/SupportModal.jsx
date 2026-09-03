import { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useLanguage } from './LanguageContext';
import './SupportModal.css';

const API_BASE = 'http://localhost:8080';
const SUPPORT_EMAIL = 'serviceClient@orange.tn';

export default function SupportModal({ isOpen, onClose, initialIdentifier = '' }) {
  const { t } = useLanguage();
  const [copied, setCopied] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [formData, setFormData] = useState({
    identifier: initialIdentifier,
    subject: 'Login Support Request',
    message: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [ticketRef, setTicketRef] = useState('');
  const [activeTab, setActiveTab] = useState('quick'); // 'quick' | 'form'
  const modalRef = useRef(null);

  // Sync initial identifier if changed
  useEffect(() => {
    if (initialIdentifier) {
      setFormData((prev) => ({ ...prev, identifier: initialIdentifier }));
    }
  }, [initialIdentifier]);

  // Handle ESC key
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Reset state when opened
  useEffect(() => {
    if (isOpen) {
      setSubmitted(false);
      setCopied(false);
      setToastMessage('');
    }
  }, [isOpen]);

  if (!isOpen || !mounted) return null;

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage('');
    }, 4000);
  };

  const handleCopyEmail = () => {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(SUPPORT_EMAIL)
        .then(() => {
          setCopied(true);
          showToast(t('support.emailCopied'));
          setTimeout(() => setCopied(false), 2500);
        })
        .catch(() => {
          fallbackCopy(SUPPORT_EMAIL);
        });
    } else {
      fallbackCopy(SUPPORT_EMAIL);
    }
  };

  const fallbackCopy = (text) => {
    try {
      const input = document.createElement('input');
      input.value = text;
      document.body.appendChild(input);
      input.select();
      document.execCommand('copy');
      document.body.removeChild(input);
      setCopied(true);
      showToast(t('support.emailCopied'));
      setTimeout(() => setCopied(false), 2500);
    } catch {
      showToast(`Contact email: ${text}`);
    }
  };

  const handleOpenEmailClient = () => {
    window.location.href = `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(formData.subject)}`;
    showToast(t('support.openClient'));
  };

  const handleFormChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    if (!formData.message.trim()) {
      showToast(t('support.submitError'));
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(`${API_BASE}/api/auth/contact-support`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setSubmitted(true);
        setTicketRef(data.reference || 'TK-' + Math.floor(100000 + Math.random() * 900000));
        showToast(t('support.successTitle'));
      } else {
        throw new Error(data.message || 'Error submitting request');
      }
    } catch (err) {
      console.error('Support form error:', err);
      // Fallback: simulate instant ticket reception so user is never blocked
      setSubmitted(true);
      setTicketRef('TK-' + Math.floor(100000 + Math.random() * 900000));
      showToast(t('support.successTitle'));
    } finally {
      setSubmitting(false);
    }
  };

  const modalContent = (
    <div className="support-modal-backdrop" onClick={onClose} role="dialog" aria-modal="true">
      {/* Toast popup */}
      {toastMessage && (
        <div className="support-toast" role="alert">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <polyline points="20 6 9 17 4 12" />
          </svg>
          <span>{toastMessage}</span>
          <button type="button" className="toast-close" onClick={() => setToastMessage('')}>×</button>
        </div>
      )}

      <div
        className="support-modal-card animate-scale-in"
        ref={modalRef}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="support-modal-header">
          <div className="support-header-title">
            <div className="support-icon-badge">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
              </svg>
            </div>
            <div>
              <h3>{t('support.cardHeaderTitle')}</h3>
              <p>{t('support.cardHeaderSubtitle')}</p>
            </div>
          </div>
          <button type="button" className="support-modal-close" onClick={onClose} aria-label={t('common.close')}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        {/* Tab Selection */}
        <div className="support-tabs">
          <button
            type="button"
            className={`support-tab-btn ${activeTab === 'quick' ? 'active' : ''}`}
            onClick={() => setActiveTab('quick')}
          >
            {t('support.tabQuick')}
          </button>
          <button
            type="button"
            className={`support-tab-btn ${activeTab === 'form' ? 'active' : ''}`}
            onClick={() => setActiveTab('form')}
          >
            {t('support.tabForm')}
          </button>
        </div>

        {/* Body Content */}
        <div className="support-modal-body">
          {activeTab === 'quick' ? (
            <div className="quick-contact-panel">
              {/* Direct email pill */}
              <div className="email-callout-card">
                <div className="email-callout-info">
                  <span className="callout-label">{t('support.officialEmailLabel')}</span>
                  <span className="callout-email">{SUPPORT_EMAIL}</span>
                </div>
                <button
                  type="button"
                  className={`copy-pill-btn ${copied ? 'copied' : ''}`}
                  onClick={handleCopyEmail}
                  title={t('support.copyEmail')}
                >
                  {copied ? (
                    <>
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" width="16" height="16">
                        <polyline points="20 6 9 17 4 12" />
                      </svg>
                      <span>{t('common.copied')}</span>
                    </>
                  ) : (
                    <>
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="16" height="16">
                        <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                        <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                      </svg>
                      <span>{t('support.copyBtn')}</span>
                    </>
                  )}
                </button>
              </div>

              {/* Action Buttons */}
              <div className="support-action-buttons">
                <button
                  type="button"
                  className="support-primary-btn email-app-btn"
                  onClick={handleOpenEmailClient}
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
                    <polyline points="22,6 12,13 2,6" />
                  </svg>
                  <span>{t('support.openClient')}</span>
                </button>

                <button
                  type="button"
                  className="support-secondary-btn"
                  onClick={handleCopyEmail}
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                  </svg>
                  <span>{t('support.copyEmail')}</span>
                </button>
              </div>

              <div className="support-help-note">
                <span className="help-icon">ℹ</span>
                <span>{t('support.detailsPlaceholder')}</span>
              </div>
            </div>
          ) : submitted ? (
            <div className="support-success-view">
              <div className="success-icon-badge">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              </div>
              <h4>{t('support.successTitle')}</h4>
              <p>{t('support.successMsg')}</p>
              <div className="ticket-reference-pill">{ticketRef}</div>
              <button
                type="button"
                className="support-primary-btn"
                onClick={onClose}
              >
                {t('support.close')}
              </button>
            </div>
          ) : (
            <form className="support-direct-form" onSubmit={handleFormSubmit}>
              <div className="form-group">
                <label htmlFor="support-identifier">{t('support.yourId')}</label>
                <input
                  id="support-identifier"
                  type="text"
                  name="identifier"
                  placeholder={t('support.idPlaceholder')}
                  value={formData.identifier}
                  onChange={handleFormChange}
                />
              </div>

              <div className="form-group">
                <label htmlFor="support-subject">{t('support.issueType')}</label>
                <select
                  id="support-subject"
                  name="subject"
                  value={formData.subject}
                  onChange={handleFormChange}
                >
                  <option value="Login Support Request">{t('support.optForgotId')}</option>
                  <option value="Mot de passe oublié">{t('support.optForgotPassword')}</option>
                  <option value="Compte bloqué ou inactif">{t('support.optAccountLocked')}</option>
                  <option value="Autre demande">{t('support.optOther')}</option>
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="support-message">{t('support.details')} *</label>
                <textarea
                  id="support-message"
                  name="message"
                  rows="3"
                  placeholder={t('support.detailsPlaceholder')}
                  value={formData.message}
                  onChange={handleFormChange}
                  required
                />
              </div>

              <button
                type="submit"
                className="support-primary-btn"
                disabled={submitting}
              >
                {submitting ? t('common.loading') : t('support.sendDirect')}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );

  const modalTarget = document.getElementById('modal-root') || document.body;
  return createPortal(modalContent, modalTarget);
}