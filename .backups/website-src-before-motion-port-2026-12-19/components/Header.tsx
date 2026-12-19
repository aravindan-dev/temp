import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, User, ShoppingBag, LogOut } from 'lucide-react';
import { useCart } from '../contexts/CartContext';
import { useAuth } from '../contexts/AuthContext';
import ritSpotLogo from '../assets/rit-spot-logo.png';
import './Header.css';

interface HeaderProps {
  title?: string;
  onBack?: () => void;
  showCart?: boolean;
}

const Header: React.FC<HeaderProps> = ({ title, onBack, showCart = true }) => {
  const navigate = useNavigate();
  const { totalItems, totalPrice } = useCart();
  const { user, logout } = useAuth();

  const handleBack = onBack || (() => navigate(-1));

  return (
    <header className="app-header">
      <div className="header-left">
        {onBack || (title && title !== "RIT Canteen") ? (
          <button onClick={handleBack} className="back-button">
            <ArrowLeft size={20} />
          </button>
        ) : null}

        {title && title !== "RIT Canteen" ? (
          <h1 className="header-title">{title}</h1>
        ) : (
          <div className="header-logo-container">
            <img 
              src={ritSpotLogo} 
              alt="RIT Canteen Logo" 
              className="header-logo" 
              onClick={() => navigate('/')} 
              style={{ borderRadius: '6px' }}
            />
            <span className="header-tagline">Campus Canteen</span>
          </div>
        )}
      </div>

      <div className="header-right">
        {user ? (
          <div className="user-profile-section">
            <button className="icon-button logout" onClick={() => {
              if (window.confirm('Are you sure you want to logout?')) {
                logout();
              }
            }}>
              <LogOut size={18} />
            </button>
          </div>
        ) : (
          <button className="icon-button profile" onClick={() => navigate('/login')}>
            <User size={20} />
          </button>
        )}
        
        {showCart && (
          <button 
            className={`cart-pill ${totalItems > 0 ? 'active' : ''}`}
            onClick={() => navigate('/cart')}
            aria-label="Shopping Cart"
          >
            <div className="cart-pill-icon-wrap">
              <ShoppingBag size={16} />
            </div>
            {totalItems > 0 ? (
              <div className="cart-pill-details">
                <span className="cart-count">{totalItems}</span>
                <span className="cart-divider">•</span>
                <span className="cart-price">₹{totalPrice.toFixed(0)}</span>
              </div>
            ) : (
              <span className="cart-text">Cart</span>
            )}
          </button>
        )}
      </div>
    </header>
  );
};

export default Header;
