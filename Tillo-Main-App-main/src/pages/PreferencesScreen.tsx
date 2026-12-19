import CampusScene from './ProfileScreenCampus';
import React, { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import Header from '../components/Header';
import BottomNav from '../components/BottomNav';
import RitFooter from '../components/RitFooter';
import './AccountMotion.css';
import { useTheme } from '../contexts/ThemeContext';
import { Moon, Sun, Globe, ChevronRight, Check } from 'lucide-react';

const LANGUAGES = ['English', 'Tamil', 'Hindi'];

function clearWave() {
  const root = document.documentElement;
  delete root.dataset.themeRipple;
  root.style.removeProperty('--switch-center');
  root.style.removeProperty('--switch-radius');
}

const PreferencesScreen: React.FC = () => {
  const { theme, toggleTheme } = useTheme();
  const [themeChanged, setThemeChanged] = useState(false);
  const [fallbackWave, setFallbackWave] = useState(false);
  const track = useRef<HTMLSpanElement>(null);
  const active = useRef<ViewTransition | null>(null);
  const [language, setLanguage] = useState<string>(
    () => localStorage.getItem('app_language') || 'English'
  );
  const [isLanguageOpen, setIsLanguageOpen] = useState(false);

  useEffect(() => () => {
    active.current?.skipTransition();
    clearWave();
  }, []);

  const handleSelectLanguage = (lang: string) => {
    setLanguage(lang);
    localStorage.setItem('app_language', lang);
    setIsLanguageOpen(false);
  };

  function changeTheme() {
    const switchTrack = track.current;
    const animate = window.matchMedia('(prefers-reduced-motion: no-preference)').matches;
    // The reveal starts under the switch thumb, so it needs a visible switch.
    if (!animate || !switchTrack || !switchTrack.offsetWidth) {
      toggleTheme();
      return;
    }

    // Always start under the thumb, even for a keyboard press or a tap on the label.
    const rect = switchTrack.getBoundingClientRect();
    const x = theme === 'dark' ? rect.right - rect.height / 2 : rect.left + rect.height / 2;
    const y = rect.top + rect.height / 2;
    // Only capture the app surface. This keeps preview playback controls usable while paused.
    const page = switchTrack.closest('.preferences-page')!.getBoundingClientRect();
    const radius = Math.hypot(Math.max(x - page.left, page.right - x), Math.max(y - page.top, page.bottom - y));
    const root = document.documentElement;
    root.style.setProperty('--switch-center', `${x - page.left}px ${y - page.top}px`);
    root.style.setProperty('--switch-radius', `${Math.ceil(radius)}px`);
    const update = () => { setThemeChanged(true); toggleTheme(); };

    if (!document.startViewTransition) {
      setFallbackWave(true);
      update();
      return;
    }

    root.dataset.themeRipple = '';
    const transition = document.startViewTransition(() => flushSync(update));
    active.current = transition;
    // A second tap or navigating away can skip the previous capture.
    void transition.ready.catch(() => {});
    void transition.finished.finally(() => {
      if (active.current !== transition) return;
      active.current = null;
      clearWave();
    });
  }

  return (
    <div className="container preferences-page" data-wave={fallbackWave || undefined}>
      <Header title="Preferences" showCart={false} />
      <main className="safe-area-bottom">
        <div style={{ padding: '20px' }}>
          <div className="theme-landscape" aria-hidden="true">
            <CampusScene />
            <strong key={theme}>{theme === 'dark' ? 'Night on campus' : 'Day on campus'}</strong>
          </div>
          <button
            type="button"
            role="switch"
            aria-label="Dark Mode"
            aria-checked={theme === 'dark'}
            className="preference-item"
            data-changed={themeChanged}
            onClick={changeTheme}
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
              {theme === 'dark' ? <Moon className="tone-icon" size={20} color="var(--primary)" /> : <Sun className="tone-icon" size={20} color="var(--primary)" />}
              <div>
                <div style={{ fontWeight: 600, color: 'var(--text-dark)' }}>Dark Mode</div>
                <div className="preference-description" style={{ fontSize: '0.85rem', color: 'var(--text-light)' }}>
                  {theme === 'dark' ? 'Enabled' : 'Disabled'}
                </div>
              </div>
            </div>
            <span ref={track} className="theme-toggle-track" aria-hidden="true" />
            <div className="theme-desktop-state" style={{ display: 'flex', alignItems: 'center' }}>
              <span style={{ fontSize: '0.9rem', color: 'var(--text-light)', marginRight: '8px' }}>
                {theme === 'dark' ? 'On' : 'Off'}
              </span>
              <ChevronRight size={18} color="var(--text-light)" />
            </div>
          </button>
          {fallbackWave && (
            <span key={theme} aria-hidden="true" className="theme-color-wave"
              onAnimationEnd={() => { setFallbackWave(false); clearWave(); }} />
          )}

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
                <div className="preference-description" style={{ fontSize: '0.85rem', color: 'var(--text-light)' }}>Change application language</div>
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

        <RitFooter />
      </main>
      <BottomNav />
    </div>
  );
};

export default PreferencesScreen;
