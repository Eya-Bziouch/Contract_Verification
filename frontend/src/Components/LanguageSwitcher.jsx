import { useState, useRef, useEffect } from 'react';
import { useLanguage } from './LanguageContext';
import './LanguageSwitcher.css';

// SVG Flag Icons for crisp display across all OS and browsers
export function FlagFR({ className }) {
  return (
    <svg
      viewBox="0 0 640 480"
      className={className || "lang-flag-svg"}
      aria-hidden="true"
    >
      <g fillRule="evenodd" strokeWidth="1pt">
        <rect width="213.3" height="480" fill="#00267f" />
        <rect x="213.3" width="213.3" height="480" fill="#ffffff" />
        <rect x="426.6" width="213.4" height="480" fill="#f31830" />
      </g>
    </svg>
  );
}

export function FlagGB({ className }) {
  return (
    <svg
      viewBox="0 0 640 480"
      className={className || "lang-flag-svg"}
      aria-hidden="true"
    >
      <path fill="#012169" d="M0 0h640v480H0z" />
      <path
        fill="#FFF"
        d="m75 0 244 181L562 0h78v62L400 241l240 178v61h-80L320 301 81 480H0v-60l239-179L0 64V0h75z"
      />
      <path
        fill="#C8102E"
        d="m424 288 216 159v33h-44L368 318v-30h56zm-208 0-216 161v31h45l227-162v-30h-56zM0 32l216 160h56v-30L45 0H0v32zm640 0L424 192h-56v-30L595 0h45v32z"
      />
      <path fill="#FFF" d="M240 0h160v480H240zM0 160h640v160H0z" />
      <path fill="#C8102E" d="M270 0h100v480H270zM0 190h640v100H0z" />
    </svg>
  );
}

export default function LanguageSwitcher() {
  const { language, setLanguage, toggleLanguage, t } = useLanguage();
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);

  // Close on outside click
  useEffect(() => {
    if (!isOpen) return;
    const handleOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [isOpen]);

  // Close on Escape
  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [isOpen]);

  const isFrench = language === 'fr';

  return (
    <div
      ref={dropdownRef}
      className="language-switcher-wrapper"
      onMouseEnter={() => setIsOpen(true)}
      onMouseLeave={() => setIsOpen(false)}
    >
      {/* Trigger Button */}
      <button
        type="button"
        className={`header-lang-btn${isOpen ? ' lang-btn-active' : ''}`}
        onClick={toggleLanguage}
        title={t('header.langSwitcher')}
        aria-label={t('header.langSwitcher')}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
      >
        <span className="lang-flag-wrapper">
          {isFrench ? <FlagFR /> : <FlagGB />}
        </span>
        <span className="lang-code-text">{isFrench ? 'FR' : 'EN'}</span>
      </button>

      {/* Dropdown Menu */}
      <div
        className={`lang-dropdown-menu${isOpen ? ' dropdown-open' : ''}`}
        role="listbox"
        aria-label="Select Language"
      >
        <button
          type="button"
          className={`lang-menu-item${language === 'en' ? ' lang-item-active' : ''}`}
          role="option"
          aria-selected={language === 'en'}
          onClick={() => {
            setLanguage('en');
            setIsOpen(false);
          }}
        >
          <span className="lang-item-flag">
            <FlagGB />
          </span>
          <span className="lang-item-name">English</span>
          <span className="lang-item-code">EN</span>
          {language === 'en' && <span className="lang-item-check" aria-hidden="true">✓</span>}
        </button>

        <button
          type="button"
          className={`lang-menu-item${language === 'fr' ? ' lang-item-active' : ''}`}
          role="option"
          aria-selected={language === 'fr'}
          onClick={() => {
            setLanguage('fr');
            setIsOpen(false);
          }}
        >
          <span className="lang-item-flag">
            <FlagFR />
          </span>
          <span className="lang-item-name">Français</span>
          <span className="lang-item-code">FR</span>
          {language === 'fr' && <span className="lang-item-check" aria-hidden="true">✓</span>}
        </button>
      </div>
    </div>
  );
}
