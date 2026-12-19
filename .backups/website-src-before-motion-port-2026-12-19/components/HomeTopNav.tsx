/* eslint-disable react-refresh/only-export-components */
import React, { useRef, useState, useEffect } from 'react';
import { ShoppingBag } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useCart } from '../contexts/CartContext';
import { useAuth } from '../contexts/AuthContext';
import { WALLET_ENABLED } from '../config/features';
import ritSpotLogo from '../assets/rit-spot-logo.png';
import './HomeTopNav.css';

// ── 3D Visual Icons matching Swiggy Aesthetic ──

export const FoodIcon: React.FC<{ size?: number }> = ({ size = 36 }) => (
  <svg width={size} height={size} viewBox="0 0 48 48" fill="none" className="tab-3d-icon">
    <ellipse cx="24" cy="40" rx="16" ry="3" fill="rgba(0,0,0,0.3)" filter="blur(2px)" />
    {/* Bun Top */}
    <path
      d="M10 23C10 14 16 9 24 9C32 9 38 14 38 23C38 24 37 25 35 25H13C11 25 10 24 10 23Z"
      fill="url(#bunTopGrad)"
    />
    {/* Sesame seeds */}
    <ellipse cx="20" cy="14" rx="1.2" ry="0.8" fill="#FFF1C2" transform="rotate(-15 20 14)" />
    <ellipse cx="28" cy="15" rx="1.2" ry="0.8" fill="#FFF1C2" transform="rotate(20 28 15)" />
    <ellipse cx="24" cy="18" rx="1.2" ry="0.8" fill="#FFF1C2" />
    <ellipse cx="16" cy="19" rx="1.2" ry="0.8" fill="#FFF1C2" transform="rotate(-10 16 19)" />
    <ellipse cx="32" cy="19" rx="1.2" ry="0.8" fill="#FFF1C2" transform="rotate(15 32 19)" />
    {/* Cheese Slice */}
    <path d="M12 24.5L24 27L36 24.5L25 28.5L12 24.5Z" fill="#FBBF24" />
    {/* Patty */}
    <rect x="11" y="27" width="26" height="5" rx="2.5" fill="url(#pattyGrad)" />
    {/* Lettuce */}
    <path
      d="M10 25.5C12 26.5 14 24.5 16 26C18 27.5 20 25 22 26.5C24 28 26 25.5 28 27C30 28.5 32 26 34 27C36 28 37 26 38 25.5"
      stroke="#2563eb"
      strokeWidth="2.5"
      strokeLinecap="round"
    />
    {/* Tomato */}
    <rect x="13" y="25" width="22" height="2" rx="1" fill="#EF4444" />
    {/* Bun Bottom */}
    <path d="M12 32H36C36 34.5 33 37 24 37C15 37 12 34.5 12 32Z" fill="url(#bunBotGrad)" />
    <defs>
      <linearGradient id="bunTopGrad" x1="24" y1="9" x2="24" y2="25" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#FBBF24" />
        <stop offset="60%" stopColor="#D97706" />
        <stop offset="100%" stopColor="#92400E" />
      </linearGradient>
      <linearGradient id="pattyGrad" x1="11" y1="27" x2="37" y2="32" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#78350F" />
        <stop offset="100%" stopColor="#451A03" />
      </linearGradient>
      <linearGradient id="bunBotGrad" x1="24" y1="32" x2="24" y2="37" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#F59E0B" />
        <stop offset="100%" stopColor="#B45309" />
      </linearGradient>
    </defs>
  </svg>
);

export const SmartPrintIcon: React.FC<{ size?: number }> = ({ size = 36 }) => (
  <svg width={size} height={size} viewBox="0 0 48 48" fill="none" className="tab-3d-icon">
    <ellipse cx="24" cy="40" rx="15" ry="3" fill="rgba(0,0,0,0.3)" filter="blur(2px)" />
    {/* Paper Sheet entering printer */}
    <rect x="16" y="8" width="16" height="14" rx="2" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="1" />
    <line x1="19" y1="12" x2="29" y2="12" stroke="#94A3B8" strokeWidth="1.5" strokeLinecap="round" />
    <line x1="19" y1="15" x2="26" y2="15" stroke="#94A3B8" strokeWidth="1.5" strokeLinecap="round" />
    {/* Printer Body */}
    <rect x="10" y="18" width="28" height="15" rx="4" fill="url(#printerBodyGrad)" />
    <rect x="13" y="27" width="22" height="4" rx="1.5" fill="#1E293B" />
    {/* Printed Document sliding out */}
    <rect x="15" y="28" width="18" height="10" rx="1.5" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="0.8" />
    <line x1="18" y1="31" x2="27" y2="31" stroke="#38BDF8" strokeWidth="1.2" strokeLinecap="round" />
    <line x1="18" y1="34" x2="30" y2="34" stroke="#0284C7" strokeWidth="1.2" strokeLinecap="round" />
    {/* Status LED */}
    <circle cx="33" cy="22" r="1.5" fill="#2563eb" />
    <defs>
      <linearGradient id="printerBodyGrad" x1="24" y1="18" x2="24" y2="33" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#38BDF8" />
        <stop offset="50%" stopColor="#0284C7" />
        <stop offset="100%" stopColor="#0369A1" />
      </linearGradient>
    </defs>
  </svg>
);

export const GatePassIcon: React.FC<{ size?: number }> = ({ size = 36 }) => (
  <svg width={size} height={size} viewBox="0 0 48 48" fill="none" className="tab-3d-icon">
    <ellipse cx="24" cy="40" rx="14" ry="3" fill="rgba(0,0,0,0.3)" filter="blur(2px)" />
    {/* Lanyard Top Loop */}
    <path d="M22 6C22 7.5 23 8.5 24 8.5C25 8.5 26 7.5 26 6" stroke="#9333EA" strokeWidth="2" strokeLinecap="round" />
    <rect x="22.5" y="8" width="3" height="3" rx="1" fill="#C084FC" />
    {/* Card Badge Body */}
    <rect x="12" y="11" width="24" height="27" rx="3.5" fill="url(#gatePassGrad)" />
    {/* Badge Clip Slot */}
    <rect x="21" y="12.5" width="6" height="1.8" rx="0.9" fill="#581C87" />
    {/* Photo Placeholder */}
    <rect x="15" y="16.5" width="8" height="9" rx="1.5" fill="#EDE9FE" />
    <circle cx="19" cy="19.5" r="2" fill="#7C3AED" />
    <path d="M16 24.5C16 23 17.5 22.5 19 22.5C20.5 22.5 22 23 22 24.5" fill="#7C3AED" />
    {/* Text Lines */}
    <line x1="25" y1="18" x2="32" y2="18" stroke="#DDD6FE" strokeWidth="1.5" strokeLinecap="round" />
    <line x1="25" y1="21" x2="30" y2="21" stroke="#DDD6FE" strokeWidth="1.5" strokeLinecap="round" />
    <line x1="25" y1="24" x2="33" y2="24" stroke="#DDD6FE" strokeWidth="1.5" strokeLinecap="round" />
    {/* Verified Green Shield / Check */}
    <circle cx="24" cy="32" r="3.5" fill="#2563eb" />
    <path d="M22.5 32L23.5 33L25.5 31" stroke="#FFFFFF" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
    <defs>
      <linearGradient id="gatePassGrad" x1="24" y1="11" x2="24" y2="38" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#A855F7" />
        <stop offset="50%" stopColor="#7E22CE" />
        <stop offset="100%" stopColor="#581C87" />
      </linearGradient>
    </defs>
  </svg>
);

export const ComplixIcon: React.FC<{ size?: number }> = ({ size = 36 }) => (
  <svg width={size} height={size} viewBox="0 0 48 48" fill="none" className="tab-3d-icon">
    <ellipse cx="24" cy="40" rx="14" ry="3" fill="rgba(0,0,0,0.3)" filter="blur(2px)" />
    {/* Outer Crest / Shield */}
    <path
      d="M24 8L35 12V22C35 29.5 30.5 35.5 24 38C17.5 35.5 13 29.5 13 22V12L24 8Z"
      fill="url(#complixGrad)"
    />
    <path
      d="M24 10.5L33 13.8V22C33 28.2 29.2 33.2 24 35.5C18.8 33.2 15 28.2 15 22V13.8L24 10.5Z"
      fill="#C2410C"
      opacity="0.4"
    />
    {/* High Voltage Lightning Bolt */}
    <path
      d="M25 14L18 24H23.5L22.5 32L30.5 21.5H24.5L25 14Z"
      fill="#FEF08A"
      stroke="#F59E0B"
      strokeWidth="0.8"
      strokeLinejoin="round"
    />
    <defs>
      <linearGradient id="complixGrad" x1="24" y1="8" x2="24" y2="38" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#FB923C" />
        <stop offset="50%" stopColor="#EA580C" />
        <stop offset="100%" stopColor="#9A3412" />
      </linearGradient>
    </defs>
  </svg>
);

export const BusTrackerIcon: React.FC<{ size?: number }> = ({ size = 36 }) => (
  <svg width={size} height={size} viewBox="0 0 48 48" fill="none" className="tab-3d-icon">
    <ellipse cx="24" cy="40" rx="15" ry="3" fill="rgba(0,0,0,0.3)" filter="blur(2px)" />
    {/* Wi-Fi / Radar Signal Waves on Top */}
    <path d="M19 10C22 7.5 26 7.5 29 10" stroke="#34D399" strokeWidth="1.5" strokeLinecap="round" />
    <path d="M21 13C22.8 11.5 25.2 11.5 27 13" stroke="#34D399" strokeWidth="1.5" strokeLinecap="round" />
    <circle cx="24" cy="15.5" r="1" fill="#34D399" />
    {/* Bus Body */}
    <rect x="13" y="16" width="22" height="20" rx="4" fill="url(#busGrad)" />
    {/* Front Windshield */}
    <rect x="15.5" y="19" width="17" height="7.5" rx="2" fill="#E2E8F0" />
    {/* Wiper Line */}
    <line x1="24" y1="20" x2="22" y2="25" stroke="#94A3B8" strokeWidth="1" strokeLinecap="round" />
    {/* Headlights */}
    <circle cx="17.5" cy="30" r="2" fill="#FEF08A" />
    <circle cx="30.5" cy="30" r="2" fill="#FEF08A" />
    {/* Grill */}
    <line x1="21.5" y1="30" x2="26.5" y2="30" stroke="#064E3B" strokeWidth="1.5" strokeLinecap="round" />
    {/* Wheels */}
    <rect x="14" y="34.5" width="4" height="3" rx="1.5" fill="#1E293B" />
    <rect x="30" y="34.5" width="4" height="3" rx="1.5" fill="#1E293B" />
    <defs>
      <linearGradient id="busGrad" x1="24" y1="16" x2="24" y2="36" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#34D399" />
        <stop offset="50%" stopColor="#059669" />
        <stop offset="100%" stopColor="#064E3B" />
      </linearGradient>
    </defs>
  </svg>
);

export const VCConnectIcon: React.FC<{ size?: number }> = ({ size = 36 }) => (
  <svg width={size} height={size} viewBox="0 0 48 48" fill="none" className="tab-3d-icon">
    <ellipse cx="24" cy="40" rx="14" ry="3" fill="rgba(0,0,0,0.3)" filter="blur(2px)" />
    {/* Graduation Cap / Academic Authority */}
    <polygon points="24,10 37,16 24,22 11,16" fill="url(#capGrad)" />
    <polygon points="24,12 34,16 24,20 14,16" fill="#818CF8" opacity="0.3" />
    {/* Cap Underneath Skull Cap */}
    <path d="M16 19V25C16 29 20 31 24 31C28 31 32 29 32 25V19" fill="#312E81" />
    {/* Gold Tassel */}
    <path d="M34 17.5L36 25L37.5 26" stroke="#FBBF24" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    <circle cx="37.5" cy="27" r="1.5" fill="#F59E0B" />
    {/* Connect Chat Beacon */}
    <circle cx="24" cy="33.5" r="4" fill="#6366F1" />
    <path d="M22 33.5L23.5 35L26 32" stroke="#FFFFFF" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
    <defs>
      <linearGradient id="capGrad" x1="24" y1="10" x2="24" y2="22" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#818CF8" />
        <stop offset="60%" stopColor="#4F46E5" />
        <stop offset="100%" stopColor="#3730A3" />
      </linearGradient>
    </defs>
  </svg>
);

export const FreshersHubIcon: React.FC<{ size?: number }> = ({ size = 36 }) => (
  <svg width={size} height={size} viewBox="0 0 48 48" fill="none" className="tab-3d-icon">
    <ellipse cx="24" cy="40" rx="14" ry="3" fill="rgba(0,0,0,0.3)" filter="blur(2px)" />
    {/* Rocket Body */}
    <path
      d="M24 7C19 12 18 19 18 25C18 29 21 31 24 31C27 31 30 29 30 25C30 19 29 12 24 7Z"
      fill="url(#rocketBodyGrad)"
    />
    {/* Porpoise Window */}
    <circle cx="24" cy="18" r="3" fill="#0284C7" stroke="#BAE6FD" strokeWidth="1.2" />
    <circle cx="23" cy="17" r="1" fill="#FFFFFF" />
    {/* Left & Right Fins */}
    <path d="M18 23L12 28V31L18 29V23Z" fill="#BE123C" />
    <path d="M30 23L36 28V31L30 29V23Z" fill="#BE123C" />
    {/* Center Fin */}
    <rect x="23" y="24" width="2" height="7" rx="1" fill="#E11D48" />
    {/* Flame Thrust */}
    <path d="M20 31C20 36 24 39 24 39C24 39 28 36 28 31H20Z" fill="#FB923C" />
    <path d="M22 31C22 34 24 36 24 36C24 34 26 34 26 31H22Z" fill="#FEF08A" />
    <defs>
      <linearGradient id="rocketBodyGrad" x1="24" y1="7" x2="24" y2="31" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#FDA4AF" />
        <stop offset="40%" stopColor="#F43F5E" />
        <stop offset="100%" stopColor="#BE123C" />
      </linearGradient>
    </defs>
  </svg>
);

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
            <img src={ritSpotLogo} alt="RIT Spot" className="swiggy-top-logo" style={{ height: '28px', width: 'auto', filter: 'none' }} />
          </div>
          <span style={{ fontWeight: 800, fontSize: '16px', letterSpacing: '-0.02em', color: '#ffffff' }}>
            RIT <span style={{ color: '#facc15' }}>Spot</span>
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
