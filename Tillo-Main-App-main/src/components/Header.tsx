import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, User, ShoppingBag } from 'lucide-react';
import { useCart } from '../contexts/CartContext';
import { useAuth } from '../contexts/AuthContext';
import ritOneLogo from '../assets/rit-one-emblem.png';
import CutFrame from './CutFrame';
import { useConstruction } from './motionTimeline';
import './Header.css';

interface HeaderProps {
  title?: string;
  onBack?: () => void;
  showCart?: boolean;
}

const Header: React.FC<HeaderProps> = ({ title, onBack, showCart = true }) => {
  const navigate = useNavigate();
  const { totalItems, totalPrice } = useCart();
  const { user } = useAuth();

  const handleBack = onBack || (() => navigate(-1));
  // Floating cut-corner header; it draws itself in the first time it is shown in a session.
  const ref = useConstruction<HTMLElement>('header');

  return (
    <header ref={ref} className="app-header float-bar">
      <CutFrame cut={14} />
      <div className="header-left">
        {onBack || (title && title !== "RIT ONE") ? (
          <button onClick={handleBack} className="back-button" aria-label="Go back">
            <ArrowLeft size={20} />
          </button>
        ) : null}

        {title && title !== "RIT ONE" ? (
          <h1 className="header-title">{title}</h1>
        ) : (
          <div className="header-logo-container">
            <img 
              src={ritOneLogo} 
              alt="RIT ONE Logo" 
              className="header-logo" 
              onClick={() => navigate('/')} 
              style={{ borderRadius: '0' }}
            />
            <span className="header-tagline">Your Campus. One Platform.</span>
          </div>
        )}
      </div>

      {(!user || showCart) && (
        <div className="header-right">
          {!user && (
            <button className="icon-button profile" aria-label="Sign in" onClick={() => navigate('/login')}>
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
                  <span key={totalItems} className="cart-count">{totalItems}</span>
                  <span className="cart-divider">•</span>
                  <span key={totalPrice} className="cart-price">₹{Number(totalPrice.toFixed(2))}</span>
                </div>
              ) : (
                <span className="cart-text">Cart</span>
              )}
            </button>
          )}
        </div>
      )}
    </header>
  );
};

export default Header;
