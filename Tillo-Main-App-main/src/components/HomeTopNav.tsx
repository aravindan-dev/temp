/* eslint-disable react-refresh/only-export-components */
import React, { useId, useRef, useState, useEffect } from 'react';
import { ShoppingBag } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useCart } from '../contexts/CartContext';
import { useAuth } from '../contexts/AuthContext';
import { WALLET_ENABLED } from '../config/features';
import ritOneEmblem from '../assets/rit-one-emblem.png';
import './HomeTopNav.css';

// ── Crisp Duotone Vector SVG Icons for RIT ONE Apps ──

export const FoodIcon: React.FC<{ size?: number }> = ({ size = 36 }) => {
  const uid = useId();
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" className="tab-3d-icon" aria-hidden="true">
      <path d="M10 28C10 20.268 16.268 14 24 14C31.732 14 38 20.268 38 28H10Z" fill={`url(#${uid}-dome)`} stroke="#D97706" strokeWidth="2" strokeLinejoin="round" />
      <circle cx="24" cy="11.5" r="2.2" fill="#F59E0B" />
      <path d="M7 31.5H41" stroke="#B45309" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M18 22.5C19.4 19.8 21.5 18.4 24 18" stroke="#FEF3C7" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M12 36H36" stroke="#F59E0B" strokeWidth="2" strokeLinecap="round" strokeOpacity="0.65" />
      <defs>
        <linearGradient id={`${uid}-dome`} x1="24" y1="14" x2="24" y2="28" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FCD34D" />
          <stop offset="100%" stopColor="#F59E0B" />
        </linearGradient>
      </defs>
    </svg>
  );
};

export const SmartPrintIcon: React.FC<{ size?: number }> = ({ size = 36 }) => {
  const uid = useId();
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" className="tab-3d-icon" aria-hidden="true">
      <rect x="15" y="9" width="18" height="10" rx="2" fill="#E0F2FE" stroke="#0284C7" strokeWidth="1.8" />
      <rect x="9" y="18" width="30" height="15" rx="4.5" fill={`url(#${uid}-printer)`} stroke="#0369A1" strokeWidth="1.8" />
      <rect x="15" y="27" width="18" height="12" rx="2" fill="#FFFFFF" stroke="#0284C7" strokeWidth="1.8" />
      <path d="M19 31.5H29M19 35H26" stroke="#0284C7" strokeWidth="1.7" strokeLinecap="round" />
      <circle cx="33.5" cy="23" r="1.6" fill="#BAE6FD" />
      <defs>
        <linearGradient id={`${uid}-printer`} x1="24" y1="18" x2="24" y2="33" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#38BDF8" />
          <stop offset="100%" stopColor="#0284C7" />
        </linearGradient>
      </defs>
    </svg>
  );
};

export const GatePassIcon: React.FC<{ size?: number }> = ({ size = 36 }) => {
  const uid = useId();
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" className="tab-3d-icon" aria-hidden="true">
      <path d="M21.5 7.5C21.5 9.1 22.6 10.2 24 10.2C25.4 10.2 26.5 9.1 26.5 7.5" stroke="#9333EA" strokeWidth="2" strokeLinecap="round" />
      <rect x="12" y="12" width="24" height="27" rx="4.5" fill={`url(#${uid}-badge)`} stroke="#6D28D9" strokeWidth="1.8" />
      <rect x="20" y="14.2" width="8" height="2.2" rx="1.1" fill="#F5F3FF" fillOpacity="0.85" />
      <circle cx="19" cy="23.5" r="2.6" fill="#EDE9FE" />
      <path d="M15.2 29.5C15.8 27.6 17.2 26.8 19 26.8C20.8 26.8 22.2 27.6 22.8 29.5" stroke="#EDE9FE" strokeWidth="1.7" strokeLinecap="round" />
      <path d="M25.5 22.5H32M25.5 26.5H31" stroke="#DDD6FE" strokeWidth="1.7" strokeLinecap="round" />
      <circle cx="29.5" cy="32.5" r="3.6" fill="#10B981" />
      <path d="M28 32.5L29 33.6L31.2 31.4" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      <defs>
        <linearGradient id={`${uid}-badge`} x1="12" y1="12" x2="36" y2="39" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#A855F7" />
          <stop offset="100%" stopColor="#6D28D9" />
        </linearGradient>
      </defs>
    </svg>
  );
};

export const ComplixIcon: React.FC<{ size?: number }> = ({ size = 36 }) => {
  const uid = useId();
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" className="tab-3d-icon" aria-hidden="true">
      <path d="M24 8.5L36 13V22.5C36 30.2 31 36.2 24 39C17 36.2 12 30.2 12 22.5V13L24 8.5Z" fill={`url(#${uid}-shield)`} stroke="#C2410C" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M25.2 15.5L18.5 25H23.6L22.4 33L29.8 22.5H24.6L25.2 15.5Z" fill="#FEF08A" stroke="#FDE047" strokeWidth="1" strokeLinejoin="round" />
      <defs>
        <linearGradient id={`${uid}-shield`} x1="24" y1="8.5" x2="24" y2="39" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FB923C" />
          <stop offset="100%" stopColor="#C2410C" />
        </linearGradient>
      </defs>
    </svg>
  );
};

export const BusTrackerIcon: React.FC<{ size?: number }> = ({ size = 36 }) => {
  const uid = useId();
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" className="tab-3d-icon" aria-hidden="true">
      <path d="M18 11.5C21.5 8.5 26.5 8.5 30 11.5" stroke="#10B981" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M20.8 14.5C22.7 13 25.3 13 27.2 14.5" stroke="#10B981" strokeWidth="1.8" strokeLinecap="round" />
      <rect x="13" y="17.5" width="22" height="18.5" rx="4.5" fill={`url(#${uid}-bus)`} stroke="#047857" strokeWidth="1.8" />
      <rect x="16" y="20.5" width="16" height="7" rx="2" fill="#ECFDF5" />
      <circle cx="17.5" cy="31.5" r="1.8" fill="#FDE047" />
      <circle cx="30.5" cy="31.5" r="1.8" fill="#FDE047" />
      <path d="M21.5 31.5H26.5" stroke="#A7F3D0" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M16 36.2V38.5M32 36.2V38.5" stroke="#065F46" strokeWidth="2.4" strokeLinecap="round" />
      <defs>
        <linearGradient id={`${uid}-bus`} x1="24" y1="17.5" x2="24" y2="36" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#34D399" />
          <stop offset="100%" stopColor="#059669" />
        </linearGradient>
      </defs>
    </svg>
  );
};

export const VCConnectIcon: React.FC<{ size?: number }> = ({ size = 36 }) => {
  const uid = useId();
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" className="tab-3d-icon" aria-hidden="true">
      <path d="M24 10L38 16.5L24 23L10 16.5L24 10Z" fill={`url(#${uid}-cap)`} stroke="#4338CA" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M15.5 19.5V27C15.5 30.2 19.3 32.5 24 32.5C28.7 32.5 32.5 30.2 32.5 27V19.5" stroke="#4338CA" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M36 17.5V26.5" stroke="#F59E0B" strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="36" cy="28" r="1.8" fill="#F59E0B" />
      <circle cx="24" cy="34.5" r="4" fill="#6366F1" stroke="#FFFFFF" strokeWidth="1.2" />
      <path d="M22.4 34.5L23.5 35.6L25.7 33.4" stroke="#FFFFFF" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
      <defs>
        <linearGradient id={`${uid}-cap`} x1="24" y1="10" x2="24" y2="23" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#818CF8" />
          <stop offset="100%" stopColor="#4F46E5" />
        </linearGradient>
      </defs>
    </svg>
  );
};

export const FreshersHubIcon: React.FC<{ size?: number }> = ({ size = 36 }) => {
  const uid = useId();
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" className="tab-3d-icon" aria-hidden="true">
      <path d="M24 8.5C19.5 13 18.2 19.5 18.2 26C18.2 29.2 20.6 31.2 24 31.2C27.4 31.2 29.8 29.2 29.8 26C29.8 19.5 28.5 13 24 8.5Z" fill={`url(#${uid}-rocket)`} stroke="#BE123C" strokeWidth="1.8" strokeLinejoin="round" />
      <circle cx="24" cy="19.5" r="2.8" fill="#E0F2FE" stroke="#0284C7" strokeWidth="1.5" />
      <path d="M18.2 24.5L12.5 29.2V32L18.2 29.8" fill="#FB7185" stroke="#BE123C" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M29.8 24.5L35.5 29.2V32L29.8 29.8" fill="#FB7185" stroke="#BE123C" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M21 31.5C21 35 24 38.5 24 38.5C24 38.5 27 35 27 31.5H21Z" fill="#FBBF24" />
      <defs>
        <linearGradient id={`${uid}-rocket`} x1="24" y1="8.5" x2="24" y2="31.2" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FB7185" />
          <stop offset="100%" stopColor="#E11D48" />
        </linearGradient>
      </defs>
    </svg>
  );
};

// ── Tab Definitions ──

export interface ModuleTab {
  id: string;
  name: string;
  badge?: string;
  badgeColor?: string;
  icon: React.ComponentType<{ size?: number }>;
}

export const MODULE_TABS: ModuleTab[] = [
  {
    id: 'food',
    name: 'Food',
    icon: FoodIcon,
  },
  {
    id: 'smartprint',
    name: 'Smart Print',
    badge: '15 mins',
    badgeColor: '#0070f3',
    icon: SmartPrintIcon,
  },
  {
    id: 'gatepass',
    name: 'Gate Pass',
    badge: 'e-Pass',
    badgeColor: '#7c3aed',
    icon: GatePassIcon,
  },
  {
    id: 'complix',
    name: 'Complix',
    badge: '24/7',
    badgeColor: '#ea580c',
    icon: ComplixIcon,
  },
  {
    id: 'bustracker',
    name: 'Bus Tracker',
    badge: '● Live',
    badgeColor: '#059669',
    icon: BusTrackerIcon,
  },
  {
    id: 'vcconnect',
    name: 'VC Connect',
    badge: 'Direct',
    badgeColor: '#4f46e5',
    icon: VCConnectIcon,
  },
  {
    id: 'freshershub',
    name: 'Freshers Hub',
    badge: 'Guide',
    badgeColor: '#e11d48',
    icon: FreshersHubIcon,
  },
];

interface HomeTopNavProps {
  activeModule: string;
  onSelectModule: (moduleId: string) => void;
  liveBalance?: number | null;
  scrollContainerRef?: React.RefObject<HTMLElement | null>;
}

const HomeTopNav: React.FC<HomeTopNavProps> = ({
  activeModule,
  onSelectModule,
  liveBalance = null,
  scrollContainerRef,
}) => {
  const navigate = useNavigate();
  const { totalItems } = useCart();
  const { user } = useAuth();
  const tabsScrollRef = useRef<HTMLDivElement>(null);

  // ── Progressive Blend & Reshape State as User Scrolls ──
  const [scrollProgress, setScrollProgress] = useState(0);
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const scrollEl = scrollContainerRef?.current || document.querySelector('main');
    if (!scrollEl) return;

    let ticking = false;
    const handleScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          const currentScrollTop = scrollEl.scrollTop;
          setIsScrolled(currentScrollTop > 10);
          // Smooth progressive transition over first 75px of scroll
          const progress = Math.min(1, Math.max(0, currentScrollTop / 75));
          setScrollProgress(progress);
          ticking = false;
        });
        ticking = true;
      }
    };

    scrollEl.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      scrollEl.removeEventListener('scroll', handleScroll);
    };
  }, [scrollContainerRef]);

  const displayBalance =
    liveBalance !== null
      ? liveBalance
      : user?.ritzTokenBalance !== undefined
      ? user.ritzTokenBalance
      : 0;

  const handleTabClick = (moduleId: string, e: React.MouseEvent<HTMLDivElement>) => {
    onSelectModule(moduleId);
    e.currentTarget.scrollIntoView({
      behavior: 'smooth',
      inline: 'center',
      block: 'nearest',
    });
  };

  const activeModuleObj = MODULE_TABS.find((t) => t.id === activeModule);

  return (
    <header className={`swiggy-top-container ${isScrolled ? 'is-scrolled' : ''}`}>
      {/* ── Top Brand Bar (Sticky Header Row: Logo + Actions) ── */}
      <div className={`swiggy-header-row ${isScrolled ? 'is-scrolled' : ''}`}>
        <div
          className="swiggy-logo-container"
          onClick={() => {
            const scrollEl = scrollContainerRef?.current || document.querySelector('main');
            if (scrollEl) {
              scrollEl.scrollTo({ top: 0, behavior: 'smooth' });
            }
            onSelectModule('food');
          }}
          title="Home"
        >
          <div
            style={{
              background: '#ffffff',
              borderRadius: '10px',
              padding: '3px 6px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 2px 8px rgba(0, 0, 0, 0.25)'
            }}
          >
            <img src={ritOneEmblem} alt="RIT ONE" className="swiggy-top-logo" style={{ height: '24px', width: 'auto', filter: 'none' }} />
          </div>
          <span style={{ fontWeight: 800, fontSize: '16px', letterSpacing: '-0.02em', color: '#ffffff' }}>
            RIT <span style={{ color: '#facc15' }}>ONE</span>
          </span>
          {/* Subtle badge when scrolled if on a non-food module */}
          {scrollProgress > 0.7 && activeModule !== 'food' && activeModuleObj && (
            <span className="swiggy-collapsed-pill">
              {activeModuleObj.name} ▾
            </span>
          )}
        </div>

        <div className="swiggy-header-actions">
          {/* RITZ Wallet Pill (temporarily hidden when WALLET_ENABLED is false) */}
          {WALLET_ENABLED && (
            <div
              className="swiggy-wallet-badge"
              onClick={() => navigate('/wallet')}
              title="Wallet Balance"
            >
              <span className="swiggy-wallet-coin">₹</span>
              <span className="swiggy-wallet-bal">{displayBalance}</span>
            </div>
          )}

          {/* Cart Pill with Badge */}
          <div
            className="swiggy-cart-btn"
            onClick={() => navigate('/cart')}
            title="Shopping Cart"
          >
            <ShoppingBag size={18} />
            {totalItems > 0 && (
              <span className="swiggy-cart-badge">
                {totalItems > 99 ? '99+' : totalItems}
              </span>
            )}
          </div>

          {/* User Profile Avatar */}
          <div
            className="swiggy-avatar-btn"
            onClick={() => navigate('/profile')}
            title="User Profile"
          >
            {user?.name ? user.name.charAt(0).toUpperCase() : 'S'}
          </div>
        </div>
      </div>

      {/* ── Top Tabbed Layout (Bound to Page Flow, Smoothly Blends & Reshapes on Scroll) ── */}
      <div
        className="swiggy-tabs-wrapper"
        style={{
          opacity: Math.max(0, 1 - scrollProgress * 0.9),
          transform: `scaleY(${1 - scrollProgress * 0.15})`,
          pointerEvents: scrollProgress >= 0.95 ? 'none' : 'auto',
        }}
      >
        <div className="swiggy-tabs-scroll" ref={tabsScrollRef}>
          {MODULE_TABS.map((tab, index) => {
            const isActive = activeModule === tab.id;
            const IconComponent = tab.icon;
            const isFirst = index === 0;
            const isLast = index === MODULE_TABS.length - 1;

            return (
              <div
                key={tab.id}
                className={`swiggy-tab-item ${isActive ? 'active' : 'inactive'} ${isFirst ? 'first-tab' : ''} ${isLast ? 'last-tab' : ''}`}
                data-module={tab.id}
                onClick={(e) => handleTabClick(tab.id, e)}
                role="tab"
                aria-selected={isActive}
              >
                {/* Active Tab Bell Curve Flare on Left (if not first tab) */}
                {isActive && !isFirst && (
                  <svg
                    className="active-tab-left-flare"
                    width={24}
                    height={82}
                    viewBox="0 0 24 82"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <defs>
                      <linearGradient id="activeFlareGradLeft" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#e11d2e" />
                        <stop offset="45%" stopColor="#c81424" />
                        <stop offset="100%" stopColor="#991b1b" />
                      </linearGradient>
                      <linearGradient id="activeFlareStrokeLeft" x1="1" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="rgba(250, 204, 21, 0.65)" />
                        <stop offset="60%" stopColor="rgba(250, 204, 21, 0.1)" />
                        <stop offset="100%" stopColor="rgba(250, 204, 21, 0)" />
                      </linearGradient>
                    </defs>
                    <path
                      d="M 24 34 C 24 58, 18 82, 0 82 L 24 82 Z"
                      fill="url(#activeFlareGradLeft)"
                    />
                    <path
                      d="M 24 34 C 24 58, 18 82, 0 82"
                      stroke="url(#activeFlareStrokeLeft)"
                      strokeWidth="1.2"
                      fill="none"
                    />
                  </svg>
                )}

                {/* Active Tab Bell Curve Flare on Right (if not last tab) */}
                {isActive && !isLast && (
                  <svg
                    className="active-tab-right-flare"
                    width={24}
                    height={82}
                    viewBox="0 0 24 82"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <defs>
                      <linearGradient id="activeFlareGradRight" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#e11d2e" />
                        <stop offset="45%" stopColor="#c81424" />
                        <stop offset="100%" stopColor="#991b1b" />
                      </linearGradient>
                      <linearGradient id="activeFlareStrokeRight" x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0%" stopColor="rgba(250, 204, 21, 0.65)" />
                        <stop offset="60%" stopColor="rgba(250, 204, 21, 0.1)" />
                        <stop offset="100%" stopColor="rgba(250, 204, 21, 0)" />
                      </linearGradient>
                    </defs>
                    <path
                      d="M 0 34 C 0 58, 6 82, 24 82 L 0 82 Z"
                      fill="url(#activeFlareGradRight)"
                    />
                    <path
                      d="M 0 34 C 0 58, 6 82, 24 82"
                      stroke="url(#activeFlareStrokeRight)"
                      strokeWidth="1.2"
                      fill="none"
                    />
                  </svg>
                )}

                {/* Radiant Glow behind active icon */}
                {isActive && <div className="swiggy-tab-glow" />}

                {/* Tab Icon Wrapper */}
                <div className="swiggy-tab-icon-wrap">
                  <IconComponent size={isActive ? 38 : 34} />
                  {/* Badge */}
                  {!isActive && tab.badge && (
                    <span
                      className="swiggy-tab-badge"
                      style={{ backgroundColor: tab.badgeColor || '#0070f3' }}
                    >
                      {tab.badge}
                    </span>
                  )}
                </div>

                {/* Module Label */}
                <span className="swiggy-tab-label">{tab.name}</span>
              </div>
            );
          })}
        </div>
      </div>
    </header>
  );
};

export default HomeTopNav;
