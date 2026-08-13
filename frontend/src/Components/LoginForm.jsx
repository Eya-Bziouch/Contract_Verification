import { useState } from 'react';
import Input from './Input';
import Button from './Button';

import './LoginForm.css';

import logo from '../assets/logo.png';

export default function LoginForm() {
  const [formData, setFormData] = useState({
    email: '',
    password: '',
  });

  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const validateForm = () => {
    const newErrors = {};

    if (!formData.email) {
      newErrors.email = 'Email is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = 'Please enter a valid email';
    }

    if (!formData.password) {
      newErrors.password = 'Password is required';
    } else if (formData.password.length < 6) {
      newErrors.password = 'Password must be at least 6 characters';
    }

    return newErrors;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));

    if (errors[name]) {
      setErrors((prev) => ({
        ...prev,
        [name]: '',
      }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const newErrors = validateForm();

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setLoading(true);

    // Simulate API call
    setTimeout(() => {
      setSuccess(true);
      setLoading(false);

      console.log('Form submitted:', formData);

      // Reset after success
      setTimeout(() => {
        setFormData({
          email: '',
          password: '',
        });

        setSuccess(false);
      }, 2000);
    }, 1500);
  };

  return (
      <div className="login-form-container">
        <form onSubmit={handleSubmit} className="login-form">

          {/* Header */}
          <div className="form-header">
            <img
                src={logo}
                alt="Orange logo"
                className="form-logo"
            />

            <h1 className="form-title">
              Bienvenue
            </h1>
          </div>

          {/* Success message */}
          {success && (
              <div className="success-message">
                <svg
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                >
                  <path
                      d="M20 6L9 17l-5-5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2"
                  />
                </svg>

                <span>Login successful!</span>
              </div>
          )}

          {/* Form fields */}
          <div className="form-fields">
            <Input
                label="ID"
                type="email"
                name="email"
                placeholder="admin@example.com"
                value={formData.email}
                onChange={handleChange}
                error={errors.email}
                required
                autoComplete="email"
            />

            <Input
                label="Mot de passe"
                type="password"
                name="password"
                placeholder="••••••••"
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
            Connecter
          </Button>

          {/* Footer */}
          <div className="form-footer">
            <p className="footer-text">
              Don't have an account?{' '}
              <a
                  href="#"
                  onClick={(e) => e.preventDefault()}
              >
                Contact Admin
              </a>
            </p>
          </div>

        </form>
      </div>
  );
}