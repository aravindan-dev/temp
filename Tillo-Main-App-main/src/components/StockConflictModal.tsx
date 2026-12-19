import React from 'react';
import { AlertTriangle, Trash2, Edit2, X } from 'lucide-react';
import './StockAlert.css';

interface StockConflict {
  productId: number;
  productName: string;
  requestedQty: number;
  availableQty: number;
}

interface StockConflictModalProps {
  conflicts: StockConflict[];
  onRemoveItem: (productId: number) => void;
  onAdjustQuantity: (productId: number, newQty: number) => void;
  onClose: () => void;
}

const StockConflictModal: React.FC<StockConflictModalProps> = ({
  conflicts,
  onRemoveItem,
  onAdjustQuantity,
  onClose,
}) => {
  return (
    <div className="cart-stock-overlay" style={{
      position: 'fixed',
      inset: 0,
      zIndex: 10000,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '16px',
      pointerEvents: 'auto'
    }}>
      {/* Backdrop */}
      <div
        className="cart-stock-backdrop"
        onClick={onClose}
        style={{
          position: 'absolute',
          inset: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.5)',
          backdropFilter: 'blur(4px)'
        }}
      />

      {/* Modal Container */}
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="stock-conflict-heading"
        className="cart-stock-dialog"
        style={{
          position: 'relative',
          width: '100%',
          maxWidth: '450px',
          backgroundColor: 'var(--surface)',
          borderRadius: '24px',
          boxShadow: 'var(--shadow)',
          border: '1px solid var(--border)',
          overflow: 'hidden',
          padding: '24px'
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
          <div className="cart-stock-heading" style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#ff4d4f' }}>
            <AlertTriangle size={24} className="cart-stock-warning" />
            <h3 id="stock-conflict-heading" style={{ fontSize: '1.2rem', fontWeight: 800 }}>Stock Issues Detected</h3>
          </div>
          <button aria-label="Close and return to cart" onClick={onClose} style={{ cursor: 'pointer', border: 'none', background: 'none', color: 'var(--text-light)' }}>
            <X size={20} />
          </button>
        </div>

        <p style={{ color: 'var(--text-mid)', fontSize: '0.9rem', marginBottom: '20px' }}>
          Some items in your cart do not have enough stock available to complete the order:
        </p>

        <div className="cart-stock-list" style={{ display: 'flex', flexDirection: 'column', gap: '16px', marginBottom: '24px' }}>
          {conflicts.map((conflict) => (
            <div 
              key={conflict.productId} 
              className="cart-stock-item"
              style={{
                padding: '16px',
                borderRadius: '16px',
                backgroundColor: 'var(--input-bg)',
                border: '1px solid var(--border)'
              }}
            >
              <div style={{ fontWeight: 700, fontSize: '0.95rem', color: 'var(--text-dark)', marginBottom: '8px' }}>
                {conflict.productName}
              </div>
              <div className="cart-stock-level" style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', color: 'var(--text-light)', marginBottom: '16px' }}>
                <span>Requested: {conflict.requestedQty}</span>
                <span style={{ color: '#ff4d4f', fontWeight: 600 }}>
                  {conflict.availableQty > 0 ? (
                    <>
                      <span className="stock-wide">In Stock (Limited)</span>
                      <span className="stock-mobile">Available: {conflict.availableQty}</span>
                    </>
                  ) : 'Out of Stock'}
                </span>
              </div>

              <div className="cart-stock-actions" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                {conflict.availableQty > 0 ? (
                  <button
                    onClick={() => onAdjustQuantity(conflict.productId, conflict.availableQty)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '6px',
                      padding: '10px',
                      borderRadius: '10px',
                      backgroundColor: 'var(--primary-light)',
                      color: 'var(--primary)',
                      border: 'none',
                      fontWeight: 700,
                      fontSize: '0.85rem',
                      cursor: 'pointer'
                    }}
                  >
                    <Edit2 size={14} />
                    <span className="stock-wide">Reduce Quantity</span>
                    <span className="stock-mobile">Use {conflict.availableQty}</span>
                  </button>
                ) : (
                  <div className="stock-wide" style={{ color: '#ff4d4f', fontSize: '0.85rem', fontWeight: 700, display: 'flex', alignItems: 'center' }}>
                    Out of Stock
                  </div>
                )}
                
                <button
                  onClick={() => onRemoveItem(conflict.productId)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '6px',
                    padding: '10px',
                    borderRadius: '10px',
                    backgroundColor: '#FFF1F2',
                    color: '#FF4D4F',
                    border: 'none',
                    fontWeight: 700,
                    fontSize: '0.85rem',
                    cursor: 'pointer'
                  }}
                >
                  <Trash2 size={14} />
                  <span>Remove<span className="stock-wide"> Item</span></span>
                </button>
              </div>
            </div>
          ))}
        </div>

        <button
          onClick={onClose}
          style={{
            width: '100%',
            padding: '14px',
            borderRadius: '12px',
            backgroundColor: 'var(--primary)',
            color: '#ffffff',
            border: 'none',
            fontWeight: 800,
            fontSize: '0.95rem',
            cursor: 'pointer'
          }}
        >
          Return to Cart
        </button>
      </div>
    </div>
  );
};

export default StockConflictModal;
