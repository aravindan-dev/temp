import React, { useEffect } from 'react';
import { AlertCircle, X } from 'lucide-react';
import { useCart } from '../contexts/CartContext';
import './StockAlert.css';

const StockAlert: React.FC = () => {
  const { stockError, clearStockError } = useCart();

  useEffect(() => {
    if (stockError) {
      const timer = setTimeout(() => {
        clearStockError();
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [stockError, clearStockError]);

  if (!stockError) return null;

  return (
    <div
      key={stockError}
      className="cart-stock-alert"
      role="alert"
      style={{
        position: 'fixed',
        top: '16px',
        left: '50%',
        transform: 'translateX(-50%)',
        zIndex: 9999,
        width: 'calc(100% - 32px)',
        maxWidth: '400px',
        backgroundColor: '#FF4D4F',
        color: '#ffffff',
        padding: '12px 16px',
        borderRadius: '12px',
        boxShadow: '0 8px 24px rgba(255, 77, 79, 0.25)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '12px'
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
        <AlertCircle size={20} style={{ flexShrink: 0 }} />
        <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>{stockError}</span>
      </div>
      <button 
        aria-label="Dismiss stock alert"
        onClick={clearStockError} 
        style={{ 
          border: 'none', 
          color: '#ffffff', 
          cursor: 'pointer',
          display: 'flex',
          padding: '4px',
          borderRadius: '50%',
          backgroundColor: 'rgba(255, 255, 255, 0.15)'
        }}
      >
        <X size={14} />
      </button>
    </div>
  );
};

export default StockAlert;
