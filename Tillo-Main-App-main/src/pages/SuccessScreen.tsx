import QrShutters from '../components/QrShutters';
import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { CheckCircle, Home, ShoppingBag } from 'lucide-react';
import { QRCodeCanvas } from 'qrcode.react';
import PaymentMark from '../components/PaymentMark';
import billBotLogo from '../assets/bill_bot_main_right_logo.png';
import './SuccessScreen.css';

const SuccessScreen: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const state = (location.state || {}) as {
    orderNumber?: string;
    pickupToken?: string;
    displayOrderId?: string;
    archived?: boolean;
    status?: string;
    paymentMethod?: string;
  };

  // QR is only shown when we have a real order from a successful placement
  const orderNumber = state.orderNumber;
  const pickupToken = state.pickupToken;
  const displayOrderId = state.displayOrderId;
  const hasValidOrder = Boolean(orderNumber && displayOrderId);
  const archived = state.archived || false;
  const status = (state.status || 'PAID').toUpperCase();

  if (!hasValidOrder) {
    return (
      <div className="container success-page">
        <div className="success-content">
          <h1 className="success-title">No order to show</h1>
          <p className="qr-hint">
            Order QR codes appear only after a successful payment and order confirmation.
          </p>
          <div className="success-actions">
            <button className="primary-button" onClick={() => navigate('/')}>
              <Home size={18} /> Back to Home
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container success-page">
      <div className="success-content">
        <div className="success-icon-wrapper">
          {status === 'PAID' && !archived && <PaymentMark outcome="confirmed" />}
          <CheckCircle size={80} className="success-icon" />
        </div>
        
        <h1 className="success-title" role="status">{archived ? 'Order expired' : status === 'CANCELLED' ? 'Order cancelled' : status === 'COMPLETED' ? 'Order collected' : 'Order Placed!'}</h1>
        <p className="success-order-id">Order ID #{displayOrderId}</p>
        
        <div className={`qr-container ${status === 'COMPLETED' ? 'qr-completed' : ''} ${status === 'CANCELLED' ? 'qr-cancelled' : ''} ${archived ? 'qr-expired' : ''}`}>
          <div className="qr-wrapper-inner">
            <QrShutters><QRCodeCanvas 
              value={pickupToken || orderNumber!} 
              size={200}
              level={"H"}
              includeMargin={true}
              className="qr-code"
            /></QrShutters>
            {status === 'COMPLETED' && (
              <div className="qr-overlay">
                <span className="overlay-text">COMPLETED</span>
              </div>
            )}
            {status === 'CANCELLED' && (
              <div className="qr-overlay">
                <span className="overlay-text cancelled">CANCELLED</span>
              </div>
            )}
            {archived && (
              <div className="qr-overlay">
                <span className="overlay-text expired">EXPIRED</span>
              </div>
            )}
          </div>
          <p className="qr-hint">
            {archived 
              ? 'This order has expired' 
              : status === 'COMPLETED'
                ? 'Order has been fulfilled'
                : status === 'CANCELLED'
                  ? 'Order has been cancelled'
                  : 'Scan this QR at the counter to collect your food'}
          </p>
          <div className="branding-section">
            <span className="branding-label">Billing Partner</span>
            <div className="branding-partner-row">
              <span className="branding-partner-text">Generate Bills using Bill Bot</span>
              <img src={billBotLogo} alt="Bill Bot" className="branding-partner-logo" />
            </div>
          </div>
        </div>
        
        <div className="success-actions">
          <button 
            className="secondary-button"
            onClick={() => navigate('/orders')}
            style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}
          >
            <ShoppingBag size={18} /> My Orders
          </button>
          <button 
            className="primary-button"
            onClick={() => navigate('/')}
            style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}
          >
            <Home size={18} /> Back to Home
          </button>
        </div>
      </div>
    </div>
  );
};

export default SuccessScreen;
