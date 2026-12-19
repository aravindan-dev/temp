import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Trash2, ShoppingBag, Plus, Minus, ArrowRight, Utensils, ReceiptText } from 'lucide-react';
import Header from '../components/Header';
import DesktopNav from '../components/DesktopNav';
import { useCart, MAX_QUANTITY_PER_PRODUCT } from '../contexts/CartContext';
import './CartScreen.css';
import './PaymentMotion.css';

// Update the cart immediately, then let the following rows settle into the gap.
function settleAfterRemoval(button: HTMLButtonElement, remove: () => void) {
  const main = button.closest('main');
  if (!main || !matchMedia('(prefers-reduced-motion: no-preference)').matches) {
    remove();
    return;
  }

  const rows = [...main.querySelectorAll<HTMLElement>('.cart-item-row, .bill-breakdown')];
  const before = rows.map(row => row.getBoundingClientRect().top);
  const easing = getComputedStyle(main).getPropertyValue('--ease-out').trim() || 'ease-out';
  remove();
  requestAnimationFrame(() => {
    if (!main.isConnected) return;
    const offsets = rows.map((row, i) => before[i] - row.getBoundingClientRect().top);
    rows.forEach((row, i) => {
      if (!row.isConnected || Math.abs(offsets[i]) < 1) return;
      // Bound the travel for long rows and for scroll anchoring near the end.
      const dy = Math.max(-20, Math.min(20, offsets[i]));
      row.animate?.([{ translate: `0 ${dy}px` }, { translate: '0 0' }], { duration: 200, easing });
    });
  });
}

const CartScreen: React.FC = () => {
  const navigate = useNavigate();
  const { cart, updateQuantity, removeFromCart, toggleParcel, totalPrice, totalItems } = useCart();
  const parcels = cart.reduce((count, item) => count + (item.isParcel ? item.quantity : 0), 0);

  if (cart.length === 0) {
    return (
      <div className="container empty-cart-container">
        <DesktopNav />
        <Header title="My Cart" />
        <div className="empty-cart-content">
          <div className="empty-cart-mark" aria-hidden="true">
            <ShoppingBag size={72} className="empty-cart-icon" />
          </div>
          <h2 className="empty-title">Your cart is empty</h2>
          <p className="empty-subtitle">Choose something from the menu to start your order.</p>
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

        <div className="cart-items-section">
          <div className="paper-heading mobile-print">
            <h2 key={totalItems}>{totalItems} {totalItems === 1 ? 'item' : 'items'}</h2>
            <button onClick={() => navigate('/')}><Plus size={15} /> Add more</button>
          </div>
          {cart.map((item) => (
            <div key={item.id} className="cart-item-row">
              <div className="cart-item-image-box">
                {item.image ? (
                  <img src={item.image} alt={item.name} className="cart-item-image" />
                ) : (
                  <Utensils size={24} aria-hidden="true" />
                )}
              </div>
              
              <div className="cart-item-info">
                <div className="cart-item-header">
                  <div>
                    <h3 className="cart-item-name">{item.name}</h3>
                    <span className="cart-item-sub">{item.stallName || 'Canteen Item'}</span>
                  </div>
                  <span key={`${item.quantity}-${item.isParcel}`} className="cart-item-price">
                    ₹{((item.price + (item.isParcel ? 5 : 0)) * item.quantity).toFixed(2)}
                  </span>
                </div>
                
                {item.parcellable && (
                  <div style={{ margin: '4px 0' }}>
                    <label className="cart-parcel" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, cursor: 'pointer', fontSize: 11, fontWeight: 700, color: 'var(--text-mid)' }}>
                      <input 
                        type="checkbox" 
                        checked={!!item.isParcel} 
                        onChange={() => toggleParcel(item.id)} 
                        style={{ accentColor: 'var(--primary)', cursor: 'pointer' }}
                      />
                      <span>Pack to go (+₹5 each)</span>
                    </label>
                  </div>
                )}
                
                <div className="cart-item-actions">
                  <div className="cart-stepper">
                    <button
                      onClick={event => item.quantity === 1
                        ? settleAfterRemoval(event.currentTarget, () => updateQuantity(item.id, -1))
                        : updateQuantity(item.id, -1)}
                      title="Decrease"
                      aria-label={`Decrease ${item.name} quantity`}
                    >
                      <Minus size={12} />
                    </button>
                    <span className="cart-stepper-val" key={item.quantity}>{item.quantity}</span>
                    <button 
                      onClick={() => updateQuantity(item.id, 1)} 
                      aria-label={`Increase ${item.name} quantity`}
                      title={item.quantity >= MAX_QUANTITY_PER_PRODUCT ? `Maximum ${MAX_QUANTITY_PER_PRODUCT} per product` : "Increase"}
                      disabled={item.quantity >= MAX_QUANTITY_PER_PRODUCT || (item.stock !== undefined && item.quantity >= item.stock)}
                    >
                      <Plus size={12} />
                    </button>
                  </div>
                  {item.quantity >= MAX_QUANTITY_PER_PRODUCT && (
                    <span className="cart-limit" role="status" style={{ fontSize: '11px', color: '#dc2626', fontWeight: 700, whiteSpace: 'nowrap' }}>
                      Max ({MAX_QUANTITY_PER_PRODUCT})
                    </span>
                  )}

                  <button 
                    onClick={event => settleAfterRemoval(event.currentTarget, () => removeFromCart(item.id))}
                    className="remove-item-btn"
                    title="Remove item"
                    aria-label={`Remove ${item.name}`}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="bill-breakdown paper-ticket">
          <h2 className="mobile-print bill-heading"><ReceiptText size={18} /> Bill details</h2>
          <div className="bill-breakdown-row">
            <span>Items</span>
            <span className="cart-subtotal" key={totalPrice}>₹{(totalPrice - parcels * 5).toFixed(2)}</span>
          </div>
          {parcels > 0 && (
            <div className="bill-breakdown-row parcel-line-item" key={parcels}>
              <span>Packaging · {parcels} × ₹5</span>
              <span>₹{(parcels * 5).toFixed(2)}</span>
            </div>
          )}
          <div className="bill-breakdown-row">
            <span>Service &amp; platform fees</span>
            <span className="fee-waived">Free</span>
          </div>
          <div className="bill-breakdown-row total-row paper-tear" aria-live="polite" aria-atomic="true">
            <span className="total-label">Total</span>
            <span className="total-val" key={totalPrice}>₹{totalPrice.toFixed(2)}</span>
          </div>
        </div>
      </main>

      <div className="cart-footer-bar">
        <button 
          className="cart-checkout-btn"
          onClick={() => navigate('/checkout')}
        >
          <span className="mobile-print cart-cta-value" key={totalPrice}>₹{totalPrice.toFixed(2)}</span>
          <span>Checkout</span>
          <ArrowRight size={18} />
        </button>
      </div>
    </div>
  );
};

export default CartScreen;
