import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Home, UtensilsCrossed, ShoppingBag, Wallet } from 'lucide-react';
import { useCart } from '../contexts/CartContext';
import { useAuth } from '../contexts/AuthContext';
import { WALLET_ENABLED } from '../config/features';
import ritOneLogo from '../assets/rit-one-emblem.png';
import CutFrame from './CutFrame';
import LiquidTabs from './LiquidTabs';
import { useConstruction } from './motionTimeline';
import './DesktopNav.css';

interface DesktopNavProps {
  liveBalance?: number | null;
}

const DesktopNav: React.FC<DesktopNavProps> = ({ liveBalance }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { totalItems, totalPrice } = useCart();
  const { user } = useAuth();

  const navLinks = [
    { id: 'home', label: 'Home', path: '/', icon: Home },
    { id: 'menu', label: 'All Menu', path: '/category/All', icon: UtensilsCrossed },
    { id: 'orders', label: 'My Orders', path: '/orders', icon: ShoppingBag },
  ];

  const isLinkActive = (path: string) =>
    path === '/'
      ? location.pathname === '/' || location.pathname.startsWith('/apps/')
      : location.pathname.startsWith(path);

  const activeIndex = navLinks.findIndex(link => isLinkActive(link.path));
  const navigateWithPhysics = (targetPath: string) => {
    const targetIdx = navLinks.findIndex(l => l.path === targetPath);
    const routeDir = activeIndex >= 0 && targetIdx >= 0 && targetIdx < activeIndex ? 'backward' : 'forward';
    navigate(targetPath, { state: { routeDir } });
  };
  // The floating bar draws itself in once per session; the active tab is a spring-driven liquid blob.
  const barRef = useConstruction<HTMLDivElement>('desk-nav');

  const userInitial = user?.name ? user.name.charAt(0).toUpperCase() : 'U';
  const displayBalance = liveBalance !== null && liveBalance !== undefined
    ? liveBalance
    : (user?.ritzTokenBalance ?? 0);

  return (
    <header className="desktop-nav-bar">
      {/* Landing layer for the add-to-cart flight on the website layout. */}
      <div className="desk-flight-layer" aria-hidden="true" />
      <div ref={barRef} className="desktop-nav-inner float-bar">
        <CutFrame cut={28} />
        <div className="desktop-brand" onClick={() => navigateWithPhysics('/')}>
          <img src={ritOneLogo} alt="RIT ONE" className="desktop-brand-logo" />
          <span className="desktop-brand-title">
            RIT <span className="desktop-brand-accent">ONE</span>
          </span>
        </div>

        <nav className="desktop-nav-links" aria-label="Primary Navigation">
          <LiquidTabs selector=".desktop-nav-link" activeIndex={activeIndex} variant="desk" />
          {navLinks.map((link) => {
            const Icon = link.icon;
            const isActive = isLinkActive(link.path);

            return (
              <button
                key={link.id}
                type="button"
                aria-current={isActive ? 'page' : undefined}
                className={`desktop-nav-link ${isActive ? 'active' : ''}`}
                onClick={() => navigateWithPhysics(link.path)}
              >
                <Icon size={17} />
                <span className="desk-link-label">{link.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="desktop-nav-actions">
          {WALLET_ENABLED && user && (
            <button
              type="button"
              className="desktop-wallet-pill"
              onClick={() => navigate('/wallet')}
              title="Wallet Balance"
            >
              <Wallet size={15} />
              <span key={displayBalance} className="desk-pop">₹{displayBalance}</span>
            </button>
          )}

          <button
            type="button"
            className={`desktop-cart-btn ${totalItems > 0 ? 'has-items' : ''}`}
            onClick={() => navigate('/cart')}
            aria-label={totalItems > 0 ? `View cart, ${totalItems} ${totalItems === 1 ? 'item' : 'items'}, ₹${totalPrice.toFixed(2)}` : 'View cart'}
          >
            <ShoppingBag size={16} className="desk-cart-icon" />
            {totalItems > 0 ? (
              <span key={totalItems} className="desk-pop">
                {totalItems} {totalItems === 1 ? 'item' : 'items'} · ₹{Number(totalPrice.toFixed(2))}
              </span>
            ) : (
              <span>Cart</span>
            )}
          </button>

          {user && (
            <button
              type="button"
              className="desktop-user-chip"
              onClick={() => navigate('/profile')}
              title={user.name || 'Profile'}
            >
              <span className="desktop-user-avatar">{userInitial}</span>
              <span className="desktop-user-name">{user.name?.split(' ')[0] || 'Account'}</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
};

export default DesktopNav;
