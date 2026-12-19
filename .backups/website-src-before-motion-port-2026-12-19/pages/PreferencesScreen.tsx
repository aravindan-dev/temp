import React, { useState } from 'react';
import Header from '../components/Header';
import BottomNav from '../components/BottomNav';
import ritDtLogo from '../assets/rit-dt-logo.png';
import { useTheme } from '../contexts/ThemeContext';
import { Moon, Sun, Globe, ChevronRight, Check } from 'lucide-react';

const LANGUAGES = ['English', 'Tamil', 'Hindi'];

const PreferencesScreen: React.FC = () => {
  const { theme, toggleTheme } = useTheme();
  const [language, setLanguage] = useState<string>(
    () => localStorage.getItem('app_language') || 'English'
  );
  const [isLanguageOpen, setIsLanguageOpen] = useState(false);

  const handleSelectLanguage = (lang: string) => {
    setLanguage(lang);
    localStorage.setItem('app_language', lang);
    setIsLanguageOpen(false);
  };

  return (
    <div className="container preferences-page">
      <Header title="Preferences" showCart={false} />
      <main className="safe-area-bottom">
        <div style={{ padding: '20px' }}>
          <button
            type="button"
            role="switch"
            aria-checked={theme === 'dark'}
            className="preference-item"
            onClick={toggleTheme}
            style={{
              width: '100%',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              padding: '16px',
              backgroundColor: 'var(--surface)',
              border: '1px solid var(--border)',
              borderRadius: '12px',
              marginBottom: '16px',
              cursor: 'pointer',
              boxShadow: 'var(--shadow)',
              textAlign: 'left'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              {theme === 'dark' ? <Moon size={20} color="var(--primary)" /> : <Sun size={20} color="var(--primary)" />}
              <div>
                <div style={{ fontWeight: 600, color: 'var(--text-dark)' }}>Dark Mode</div>
                <div style={{ fontSize: '0.85rem', color: 'var(--text-light)' }}>
                  {theme === 'dark' ? 'Enabled' : 'Disabled'}
                </div>
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center' }}>
              <span style={{ fontSize: '0.9rem', color: 'var(--text-light)', marginRight: '8px' }}>
                {theme === 'dark' ? 'On' : 'Off'}
              </span>
              <ChevronRight size={18} color="var(--text-light)" />
            </div>
          </button>

          <button
            type="button"
            aria-expanded={isLanguageOpen}
            className="preference-item"
            onClick={() => setIsLanguageOpen((prev) => !prev)}
            style={{
              width: '100%',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              padding: '16px',
              backgroundColor: 'var(--surface)',
              border: '1px solid var(--border)',
              borderRadius: '12px',
              marginBottom: isLanguageOpen ? '8px' : '16px',
              cursor: 'pointer',
              boxShadow: 'var(--shadow)',
              textAlign: 'left'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <Globe size={20} color="var(--primary)" />
              <div>
                <div style={{ fontWeight: 600, color: 'var(--text-dark)' }}>Language</div>
                <div style={{ fontSize: '0.85rem', color: 'var(--text-light)' }}>Change application language</div>
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center' }}>
              <span style={{ fontSize: '0.9rem', color: 'var(--text-light)', marginRight: '8px' }}>{language}</span>
              <ChevronRight size={18} color="var(--text-light)" style={{ transform: isLanguageOpen ? 'rotate(90deg)' : 'none', transition: 'transform 0.2s' }} />
            </div>
          </button>

          {isLanguageOpen && (
            <div
              role="listbox"
              aria-label="Select Language"
              style={{
                backgroundColor: 'var(--surface)',
                border: '1px solid var(--border)',
                borderRadius: '12px',
                marginBottom: '16px',
                overflow: 'hidden',
                boxShadow: 'var(--shadow)'
              }}
            >
              {LANGUAGES.map((lang) => (
                <button
                  key={lang}
                  type="button"
                  role="option"
                  aria-selected={language === lang}
                  onClick={() => handleSelectLanguage(lang)}
                  style={{
                    width: '100%',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '12px 16px',
                    backgroundColor: 'transparent',
                    border: 'none',
                    borderBottom: lang !== LANGUAGES[LANGUAGES.length - 1] ? '1px solid var(--border)' : 'none',
                    color: 'var(--text-dark)',
                    cursor: 'pointer',
                    textAlign: 'left',
                    fontWeight: language === lang ? 600 : 400
                  }}
                >
                  <span>{lang}</span>
                  {language === lang && <Check size={16} color="var(--primary)" />}
                </button>
              ))}
            </div>
          )}
        </div>

        <footer
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 6,
            padding: '24px 16px 28px',
            textAlign: 'center',
          }}
        >
          <span
            style={{
              fontSize: 10.5,
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '0.08em',
              color: 'var(--text-light)',
            }}
          >
            Brought to you by
          </span>
          <img
            src={ritDtLogo}
            alt="RIT Digital Transformations"
            style={{
              height: 106,
              maxWidth: '436px',
              width: 'auto',
              objectFit: 'contain',
            }}
          />
        </footer>
      </main>
      <BottomNav />
    </div>
  );
};

export default PreferencesScreen;
