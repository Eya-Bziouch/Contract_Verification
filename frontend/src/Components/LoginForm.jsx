import { useState } from 'react';
import Input from './Input';
import Button from './Button';
import SupportModal from './SupportModal';
import { useLanguage } from './LanguageContext';

import './LoginForm.css';

import logo from '../assets/logo.png';

const API_BASE = 'http://localhost:8080';

export default function LoginForm() {
  const { t } = useLanguage();
  const [formData, setFormData] = useState({
    loginId: '',      // renamed from 'username' to match backend LoginRequest.loginId
    password: '',
  });

  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState('');
  const [loading, setLoading] = useState(false);
  const [supportModalOpen, setSupportModalOpen] = useState(false);

  // ─── Validation ─────────────────────────────────────────────────────────────

  const validateForm = () => {
    const newErrors = {};

    if (!formData.loginId.trim()) {
      newErrors.loginId = t('login.loginIdRequired');
    }

    if (!formData.password) {
      newErrors.password = t('login.passwordRequired');
    } else if (formData.password.length < 6) {
      newErrors.password = t('login.passwordMinLength');
    }

    return newErrors;
  };

  // ─── Handle input changes ───────────────────────────────────────────────────

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));

    setApiError('');

    if (errors[name]) {
      setErrors((prev) => ({
        ...prev,
        [name]: '',
      }));
    }
  };

  // ─── Handle login ───────────────────────────────────────────────────────────

  const handleSubmit = async (e) => {
    e.preventDefault();

    const newErrors = validateForm();

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setLoading(true);
    setApiError('');

    try {
      const response = await fetch(`${API_BASE}/api/auth/login`, {
        method: 'POST',

        headers: {
          'Content-Type': 'application/json',
        },

        // 'credentials: include' removed — not needed for stateless/JWT auth
        // and incompatible with CORS wildcard origin

        body: JSON.stringify({
          loginId: formData.loginId.trim(),   // matches backend LoginRequest.loginId
          password: formData.password,
        }),
      });

      const data = await response.json();

      // ─── Login failed ───────────────────────────────────────────────────────

      if (!response.ok) {
        setApiError(
            data.message || 'Login failed. Please check your credentials.'
        );

        return;
      }

      // ─── Login successful ──────────────────────────────────────────────────

      console.log('Login successful!');

      // Save user information — use 'loginId' to match LoginResponse.loginId
      sessionStorage.setItem('loginId', data.loginId);
      sessionStorage.setItem('password', formData.password);
      sessionStorage.setItem('role', data.role);
      if (data.name) {
        sessionStorage.setItem('userName', data.name);
      }
      if (data.email) {
        sessionStorage.setItem('email', data.email);
      }
      if (data.linkedClientId) {
        sessionStorage.setItem('linkedClientId', data.linkedClientId);
      }

      if (data.mustResetPassword !== undefined) {
        sessionStorage.setItem('mustResetPassword', String(data.mustResetPassword));
      }

      // Save success message for Dashboard
      sessionStorage.setItem('loginSuccess', 'Login successful!');

      // Redirect according to role
      if (data.role === 'CUSTOMER' || data.role === 'CLIENT') {
        window.location.href = '/customer/dashboard';
      } else {
        window.location.href = '/admin';
      }

    } catch (error) {
      // This catch block only fires for true network errors (server completely
      // unreachable, DNS failure, CORS preflight blocked).
      // HTTP 4xx/5xx responses resolve normally above — they do NOT throw.
      console.error('Network error during login:', error);

      setApiError(
          'Unable to reach the server. Please check your connection and try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  // ─── Render ─────────────────────────────────────────────────────────────────

  return (
      <div className="login-form-container">

        <form
            onSubmit={handleSubmit}
            className="login-form"
        >

          {/* Header */}

          <div className="form-header">

            <img
                src={logo}
                alt="Orange logo"
                className="form-logo"
            />

            <h1 className="form-title">
              {t('login.welcome')}
            </h1>

          </div>


          {/* API error */}

          {apiError && (
              <div
                  className="api-error-message"
                  role="alert"
              >

                <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                >
                  <circle
                      cx="12"
                      cy="12"
                      r="10"
                      strokeWidth="2"
                  />

                  <line
                      x1="12"
                      y1="8"
                      x2="12"
                      y2="12"
                      strokeWidth="2"
                      strokeLinecap="round"
                  />

                  <line
                      x1="12"
                      y1="16"
                      x2="12.01"
                      y2="16"
                      strokeWidth="2"
                      strokeLinecap="round"
                  />
                </svg>

                <span>
              {apiError}
            </span>

              </div>
          )}


          {/* Form fields */}

          <div className="form-fields">

            <Input
                label={t('login.loginIdLabel')}
                type="text"
                name="loginId"
                placeholder={t('login.loginIdPlaceholder')}
                value={formData.loginId}
                onChange={handleChange}
                error={errors.loginId}
                required
                autoComplete="username"
            />

            <Input
                label={t('login.passwordLabel')}
                type="password"
                name="password"
                placeholder={t('login.passwordPlaceholder')}
                value={formData.password}
                onChange={handleChange}
                error={errors.password}
                required
                autoComplete="current-password"
            />

          </div>


          {/* Submit button */}

          <Button
              type="submit"
              variant="primary"
              size="base"
              loading={loading}
              disabled={loading}
              className="submit-button"
          >
            {t('login.connectBtn')}
          </Button>


          {/* Footer */}

          <div className="form-footer">

            <p className="footer-text">

              {t('login.troubleLogin')}{' '}

              <a
                  href="mailto:serviceClient@orange.tn?subject=Login%20Support%20Request"
                  onClick={(e) => {
                    e.preventDefault();
                    setSupportModalOpen(true);
                  }}
                  title={t('login.contactClientService')}
                  aria-label={t('login.contactClientService')}
              >
                {t('login.contactClientService')}
              </a>

            </p>

          </div>

        </form>

        {/* Support Modal Fallback Dialog */}
        <SupportModal
            isOpen={supportModalOpen}
            onClose={() => setSupportModalOpen(false)}
            initialIdentifier={formData.loginId}
        />

      </div>
  );
}