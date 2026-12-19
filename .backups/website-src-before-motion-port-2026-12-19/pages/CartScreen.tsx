import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Trash2, ShoppingBag, Plus, Minus, ArrowRight } from 'lucide-react';
import Header from '../components/Header';
import DesktopNav from '../components/DesktopNav';
import { useCart, MAX_QUANTITY_PER_PRODUCT } from '../contexts/CartContext';
import './CartScreen.css';

const CartScreen: React.FC = () => {
  const navigate = useNavigate();
  const { cart, updateQuantity, removeFromCart, toggleParcel, totalPrice } = useCart();

  if (cart.length === 0) {
    return (
      <div className="container empty-cart-container">
        <DesktopNav />
        <Header title="My Cart" />
        <div className="empty-cart-content">
          <ShoppingBag size={72} className="empty-cart-icon" />
          <h2 className="empty-title">Your cart is empty</h2>
          <p className="empty-subtitle">Explore the delicious menu and add your favorite bites!</p>
          <button className="primary-button" onClick={() => navigate('/')}>
            Explore Menu
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="container cart-page">
      <DesktopNav />
      <Header title="My Cart" showCart={false} />
      
      <main className="safe-area-bottom">

        {/* Cart Item Rows */}
        <div className="cart-items-section">
          {cart.map((item) => (
            <div key={item.id} className="cart-item-row">
              <div className="cart-item-image-box">
                {item.image ? (
                  <img src={item.image} alt={item.name} className="cart-item-image" />
                ) : (
                  <span style={{ fontSize: 24 }}>🍲</span>
                )}
              </div>
              
              <div className="cart-item-info">
                <div className="cart-item-header">
                  <div>
                    <h3 className="cart-item-name">{item.name}</h3>
                    <span className="cart-item-sub">{item.stallName || 'Canteen Item'}</span>
                  </div>
                  <span className="cart-item-price">
                    ₹{((item.price + (item.isParcel ? 5 : 0)) * item.quantity).toFixed(2)}
                  </span>
                </div>
                
                {item.parcellable && (
                  <div style={{ margin: '4px 0' }}>
                    <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, cursor: 'pointer', fontSize: 11, fontWeight: 700, color: 'var(--text-mid)' }}>
                      <input 
                        type="checkbox" 
                        checked={!!item.isParcel} 
                        onChange={() => toggleParcel(item.id)} 
                        style={{ accentColor: 'var(--primary)', cursor: 'pointer' }}
                      />
                      <span>Parcel packaging (+₹5.00)</span>
                    </label>
                  </div>
                )}
                
                <div className="cart-item-actions">
                  <div className="cart-stepper">
                    <button onClick={() => updateQuantity(item.id, -1)} title="Decrease">
                      <Minus size={12} />
                    </button>
                    <span className="cart-stepper-val">{item.quantity}</span>
                    <button 
                      onClick={() => updateQuantity(item.id, 1)} 
                      title={item.quantity >= MAX_QUANTITY_PER_PRODUCT ? `Maximum ${MAX_QUANTITY_PER_PRODUCT} per product` : "Increase"}
                      disabled={item.quantity >= MAX_QUANTITY_PER_PRODUCT || (item.stock !== undefined && item.quantity >= item.stock)}
                    >
                      <Plus size={12} />
                    </button>
                  </div>
                  {item.quantity >= MAX_QUANTITY_PER_PRODUCT && (
                    <span style={{ fontSize: '11px', color: '#dc2626', fontWeight: 700, whiteSpace: 'nowrap' }}>
                      Max (7)
                    </span>
                  )}

                  <button 
                    onClick={() => removeFromCart(item.id)} 
                    className="remove-item-btn"
                    title="Remove item"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Bill Breakdown (From Mockup) */}
        <div className="bill-breakdown">
          <div className="bill-breakdown-row">
            <span>Subtotal</span>
            <span>₹{totalPrice.toFixed(2)}</span>
          </div>
          <div className="bill-breakdown-row">
            <span>Packaging &amp; Service Fee</span>
            <span style={{ color: 'var(--primary)', fontWeight: 750 }}>FREE</span>
          </div>
          <div className="bill-breakdown-row">
            <span>Platform Fee</span>
            <span>₹0.00</span>
          </div>
          <div className="bill-breakdown-row total-row">
            <span className="total-label">Total</span>
            <span className="total-val">₹{totalPrice.toFixed(2)}</span>
          </div>
        </div>
      </main>

      {/* Fixed Checkout Bar (From Mockup Right Screen) */}
      <div className="cart-footer-bar">
        <button 
          className="cart-checkout-btn"
          onClick={() => navigate('/checkout')}
        >
          <span>Checkout</span>
          <ArrowRight size={18} />
        </button>
      </div>
    </div>
  );
};

export default CartScreen;
