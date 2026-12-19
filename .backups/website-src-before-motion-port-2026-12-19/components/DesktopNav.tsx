import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Home, UtensilsCrossed, ShoppingBag, User, Wallet } from 'lucide-react';
import { useCart } from '../contexts/CartContext';
import { useAuth } from '../contexts/AuthContext';
import { WALLET_ENABLED } from '../config/features';
import ritSpotLogo from '../assets/rit-spot-logo.png';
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
    { id: 'profile', label: 'Profile', path: '/profile', icon: User },
  ];

  const userInitial = user?.name ? user.name.charAt(0).toUpperCase() : 'U';
  const displayBalance = liveBalance !== null && liveBalance !== undefined
    ? liveBalance
    : (user?.ritzTokenBalance ?? 0);

  return (
    <header className="desktop-nav-bar">
      <div className="desktop-nav-inner">
        <div className="desktop-brand" onClick={() => navigate('/')}>
          <img src={ritSpotLogo} alt="RIT Canteen" className="desktop-brand-logo" />
          <span className="desktop-brand-title">
            RIT <span className="desktop-brand-accent">Canteen</span>
          </span>
        </div>

        <nav className="desktop-nav-links" aria-label="Primary Navigation">
          {navLinks.map((link) => {
            const Icon = link.icon;
            const isActive =
              link.path === '/'
                ? location.pathname === '/'
                : location.pathname.startsWith(link.path);

            return (
              <button
                key={link.id}
                type="button"
                className={`desktop-nav-link ${isActive ? 'active' : ''}`}
                onClick={() => navigate(link.path)}
              >
                <Icon size={17} />
                <span>{link.label}</span>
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
              <span>₹{displayBalance}</span>
            </button>
          )}

          <button
            type="button"
            className={`desktop-cart-btn ${totalItems > 0 ? 'has-items' : ''}`}
            onClick={() => navigate('/cart')}
          >
            <ShoppingBag size={16} />
            {totalItems > 0 ? (
              <span>
                {totalItems} {totalItems === 1 ? 'item' : 'items'} · ₹{totalPrice.toFixed(0)}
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
