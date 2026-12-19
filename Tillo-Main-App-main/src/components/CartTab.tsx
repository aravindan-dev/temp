import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { ChevronRight, ShoppingBag } from 'lucide-react';
import { useCart } from '../contexts/CartContext';
import './CartTab.css';

const CartTab: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { totalItems, totalPrice } = useCart();

  if (totalItems === 0) return null;

  const isItemPage = location.pathname.startsWith('/item/');

  return (
    <div className={`cart-tab-container ${isItemPage ? 'has-footer' : ''}`}>
      <div className="cart-flight-layer" aria-hidden="true" />
      <div className="cart-tab">
        <button
          className="cart-left-info"
          aria-label={`View cart, ${totalItems} ${totalItems === 1 ? 'item' : 'items'}, ₹${totalPrice.toFixed(2)}`}
          onClick={() => navigate('/cart')}
        >
          <span className="cart-stats" key={totalItems}>
            <ShoppingBag size={16} className="cart-icon" />
            <span className="cart-tab-count">
              {totalItems} {totalItems === 1 ? 'item' : 'items'}
            </span>
          </span>
          <span className="cart-total" key={`amount-${totalPrice}`}>₹{Number(totalPrice.toFixed(2))}</span>
        </button>
        
        <button className="place-order-btn" onClick={() => navigate('/checkout')}>
          Checkout
          <ChevronRight size={18} className="chevron-icon" />
        </button>
      </div>
    </div>
  );
};

export default CartTab;
