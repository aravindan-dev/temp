import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  Wallet,
  ExternalLink,
  RefreshCw,
  Smartphone
} from 'lucide-react';
import tokenImage from '../assets/display_ritz.webp';
import Header from '../components/Header';
import DesktopNav from '../components/DesktopNav';
import StockConflictModal from '../components/StockConflictModal';
import { useCart, MAX_QUANTITY_PER_PRODUCT } from '../contexts/CartContext';
import { useAuth } from '../contexts/AuthContext';
import { useFood } from '../contexts/FoodContext';
import {
  fetchRitzBalance,
  validateRitzBalance,
  openRitzRechargePortal,
  authHeaders
} from '../utils/ritz';
import { loadRazorpayCheckout } from '../utils/razorpay';
import { WALLET_ENABLED, RAZORPAY_KEY_ID } from '../config/features';
import { getApiBaseUrl } from '../utils/api';
import './CheckoutScreen.css';

const CheckoutScreen: React.FC = () => {
  const navigate = useNavigate();
  const { cart, totalPrice, clearCart, updateQuantity } = useCart();
  const { user, refreshUser } = useAuth();
  const { refreshData } = useFood();
  const [isProcessing, setIsProcessing] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<'RITZ_TOKEN' | 'RAZORPAY'>(
    WALLET_ENABLED ? 'RITZ_TOKEN' : 'RAZORPAY'
  );
  const [currentBalance, setCurrentBalance] = useState<number>(0);
  const [isRefreshingBalance, setIsRefreshingBalance] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [rechargeNotice, setRechargeNotice] = useState<string | null>(null);
  
  // Conflict state
  const [stockConflicts, setStockConflicts] = useState<React.ComponentProps<typeof StockConflictModal>['conflicts']>([]);
  const [showConflictModal, setShowConflictModal] = useState(false);

  useEffect(() => {
    if (WALLET_ENABLED) {
      fetchBalance();
    }
  }, [user]);

  // When user returns after recharging on the RITZ portal, refresh balance
  useEffect(() => {
    if (!WALLET_ENABLED) return;
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        fetchBalance(true);
      }
    };
    const onFocus = () => fetchBalance(true);
    window.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('focus', onFocus);
    return () => {
      window.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('focus', onFocus);
    };
  }, [user]);

  const fetchBalance = async (silent = false) => {
    if (!user) return;
    if (!silent) setIsRefreshingBalance(true);
    try {
      const liveBalance = await fetchRitzBalance(user.mobileNumber || '', user.id);
      setCurrentBalance(liveBalance);
    } catch (error) {
      console.error('Error fetching balance:', error);
    } finally {
      if (!silent) setIsRefreshingBalance(false);
    }
  };

  const isInsufficient = currentBalance < totalPrice;

  const buildOrderItems = () =>
    cart.map(item => ({
      productId: Number(item.id),
      productName: item.isParcel ? `${item.name} (Parcel)` : item.name,
      quantity: item.quantity,
      stallId: item.stallId ? Number(item.stallId) : null,
      stallName: item.stallName || null
    }));

  const goToSuccess = (orderNumber: string, displayOrderId: string, paymentMethod = 'RAZORPAY') => {
    clearCart();
    navigate('/success', {
      state: {
        orderNumber,
        displayOrderId,
        status: 'PAID',
        paymentMethod
      }
    });
  };

  const handleRazorpayCheckout = async () => {
    if (!user) return;
    if (cart.length === 0) {
      setStatusMessage('Your cart is empty.');
      return;
    }

    const overLimitItem = cart.find(item => item.quantity > MAX_QUANTITY_PER_PRODUCT);
    if (overLimitItem) {
      setStatusMessage(`Maximum quantity limit is ${MAX_QUANTITY_PER_PRODUCT} per product. Please reduce quantity of ${overLimitItem.name}.`);
      return;
    }

    setIsProcessing(true);
    setStatusMessage(null);

    try {
      const sdkLoaded = await loadRazorpayCheckout();
      if (!sdkLoaded || !window.Razorpay) {
        setStatusMessage('Could not load Razorpay Checkout. Please check your internet connection.');
        setIsProcessing(false);
        return;
      }

      const isGuestUser = user.membership?.toLowerCase().includes('guest') || false;
      const createRes = await fetch(`${getApiBaseUrl()}/api/payments/create`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({
          purpose: 'ORDER',
          order: {
            orderType: isGuestUser ? 'GUEST_ORDER' : 'MY_ORDER',
            items: buildOrderItems()
          }
        })
      });

      const createData = await createRes.json();
      if (createData.errorType === 'STOCK_ERROR') {
        setStockConflicts(createData.conflicts || []);
        setShowConflictModal(true);
        await refreshData(true);
        setIsProcessing(false);
        return;
      }

      if (!createRes.ok || !createData.success) {
        setStatusMessage(createData.message || 'Failed to initiate payment.');
        setIsProcessing(false);
        return;
      }

      const rzp = new window.Razorpay({
        key: createData.keyId || RAZORPAY_KEY_ID,
        amount: createData.amount,
        currency: createData.currency || 'INR',
        name: createData.name || 'RIT Spot',
        description: createData.description || 'Food Order Payment',
        order_id: createData.razorpayOrderId,
        prefill: createData.prefill || {
          name: user.name || '',
          contact: user.mobileNumber || ''
        },
        notes: createData.notes,
        theme: { color: '#e11d2e' },
        config: {
          display: {
            blocks: {
              upi: {
                name: 'Pay via UPI',
                instruments: [{ method: 'upi' }]
              }
            },
            sequence: ['block.upi'],
            preferences: { show_default_blocks: true }
          }
        },
        handler: async (response) => {
          try {
            const verifyRes = await fetch(`${getApiBaseUrl()}/api/payments/verify`, {
              method: 'POST',
              headers: authHeaders(),
              body: JSON.stringify({
                razorpayOrderId: response.razorpay_order_id,
                razorpayPaymentId: response.razorpay_payment_id,
                razorpaySignature: response.razorpay_signature
              })
            });
            const verifyData = await verifyRes.json();
            if (verifyRes.ok && verifyData.success) {
              await refreshData();
              goToSuccess(verifyData.orderNumber, verifyData.displayOrderId, 'RAZORPAY');
            } else {
              setStatusMessage(verifyData.message || 'Payment verification failed. Please contact support.');
              setIsProcessing(false);
            }
          } catch (err) {
            console.error('Payment verify error:', err);
            setStatusMessage('Error verifying payment. Please check My Orders.');
            setIsProcessing(false);
          }
        },
        modal: {
          ondismiss: () => {
            setIsProcessing(false);
          }
        }
      });

      rzp.on('payment.failed', (resp) => {
        setIsProcessing(false);
        setStatusMessage(resp.error?.description || 'Payment failed. Please try again.');
      });

      rzp.open();
    } catch (error) {
      console.error('Razorpay checkout error:', error);
      setStatusMessage('Error connecting to payment server. Please try again.');
      setIsProcessing(false);
    }
  };

  const handlePlaceOrder = async () => {
    if (!user) return;
    if (cart.length === 0) {
      setStatusMessage('Your cart is empty.');
      return;
    }

    const overLimitItem = cart.find(item => item.quantity > MAX_QUANTITY_PER_PRODUCT);
    if (overLimitItem) {
      setStatusMessage(`Maximum quantity limit is ${MAX_QUANTITY_PER_PRODUCT} per product. Please reduce quantity of ${overLimitItem.name}.`);
      return;
    }

    if (isInsufficient) {
      setStatusMessage('Insufficient Ritz Tokens. Please recharge your wallet on RITZ.');
      return;
    }

    setIsProcessing(true);
    setStatusMessage(null);

    try {
      // 1. Client-side pre-validation against Ritz proxy when available
      if (user.mobileNumber) {
        const validation = await validateRitzBalance(user.mobileNumber, totalPrice);
        if (validation && !validation.skipped && validation.valid === false) {
          setIsProcessing(false);
          setStatusMessage(
            validation.error ||
              `Insufficient balance. Available: ₹${validation.available_balance ?? currentBalance}`
          );
          if (typeof validation.available_balance === 'number') {
            setCurrentBalance(validation.available_balance);
          }
          return;
        }
      }

      // 2. Submit order to backend (backend uses Ritz Token remote client with atomic spend & row locking)
      const isGuestUser = user.membership?.toLowerCase().includes('guest') || false;
      const orderData = {
        paymentMethod: 'RITZ_TOKEN',
        orderType: isGuestUser ? 'GUEST_ORDER' : 'MY_ORDER',
        items: buildOrderItems()
      };

      const response = await fetch(`${getApiBaseUrl()}/api/orders`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify(orderData),
      });

      const data = await response.json();
      if (data.success) {
        await Promise.all([refreshData(), refreshUser()]);
        goToSuccess(data.orderNumber, data.displayOrderId, 'RITZ_TOKEN');
      } else if (data.errorType === 'STOCK_ERROR') {
        setStockConflicts(data.conflicts || []);
        setShowConflictModal(true);
        await refreshData(true);
      } else if (data.errorType === 'TOKEN_ERROR' || data.message?.includes('Insufficient')) {
        setStatusMessage(data.message || 'Insufficient Tokens');
        fetchBalance();
      } else {
        setStatusMessage(data.message || 'Failed to place order');
      }
    } catch (error) {
      console.error('Order error:', error);
      setStatusMessage('Error connecting to server. Please try again.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleRemoveConflictItem = (productId: number) => {
    updateQuantity(productId.toString(), -999);
    const remaining = stockConflicts.filter(c => c.productId !== productId);
    setStockConflicts(remaining);
    if (remaining.length === 0) setShowConflictModal(false);
  };

  const handleAdjustConflictQuantity = (productId: number, newQty: number) => {
    const item = cart.find(i => i.id === productId.toString());
    if (item) {
      const delta = newQty - item.quantity;
      updateQuantity(productId.toString(), delta);
    }
    const remaining = stockConflicts.filter(c => c.productId !== productId);
    setStockConflicts(remaining);
    if (remaining.length === 0) setShowConflictModal(false);
  };

  const shortfallAmount = Math.max(0, Math.ceil(totalPrice - currentBalance));

  const handleOpenRechargePortal = (suggestedAmount?: number) => {
    const amountToPass = suggestedAmount && suggestedAmount > 0 ? suggestedAmount : shortfallAmount || undefined;
    const result = openRitzRechargePortal(
      user?.mobileNumber || '',
      user?.name,
      user ? (user.collegeId || String(user.id)) : undefined,
      amountToPass
    );
    if (result.openedInNewTab) {
      setRechargeNotice('RITZ Recharge Portal opened in a new tab. Your balance will refresh automatically when you return.');
    }
  };

  const payLabel = () => {
    if (isProcessing) return <div className="loading-spinner-small" />;
    if (!WALLET_ENABLED || paymentMethod === 'RAZORPAY') {
      return `Pay ₹${totalPrice.toLocaleString()} via UPI`;
    }
    if (isInsufficient) return 'Insufficient Balance — Recharge on RITZ';
    return `Pay ₹${totalPrice.toLocaleString()} & Place Order`;
  };

  return (
    <div className="container checkout-page">
      <DesktopNav liveBalance={currentBalance} />
      <Header title="Checkout" showCart={false} />
      
      <main className="safe-area-bottom">
        {/* Order Summary (Matches Reference Right Screen) */}
        <section className="checkout-section checkout-order-summary">
          <div className="section-header" style={{ paddingBottom: 10 }}>
            <h2 className="section-title">Order Summary</h2>
          </div>

          <div className="checkout-items-list">
            {cart.map((item) => (
              <div key={item.id} className="checkout-item-card">
                <div className="checkout-item-thumb">
                  {item.image ? (
                    <img src={item.image} alt={item.name} />
                  ) : (
                    <span>🍔</span>
                  )}
                </div>
                <div className="checkout-item-meta">
                  <span className="checkout-item-name">{item.name}</span>
                  <span className="checkout-item-sub">
                    {item.isParcel ? 'Parcel (+₹5)' : (item.stallName || 'Regular')}
                  </span>
                </div>
                <div className="checkout-item-right">
                  <span className="checkout-item-price">
                    ₹{((item.price + (item.isParcel ? 5 : 0)) * item.quantity).toFixed(2)}
                  </span>
                  <span className="checkout-item-qty">×{item.quantity}</span>
                </div>
              </div>
            ))}
          </div>

          <div className="checkout-bill-rows">
            <div className="checkout-bill-row">
              <span>Subtotal</span>
              <span>₹{totalPrice.toFixed(2)}</span>
            </div>
            <div className="checkout-bill-row">
              <span>Service Fee</span>
              <span style={{ color: 'var(--green)', fontWeight: 700 }}>FREE</span>
            </div>
            <div className="checkout-bill-row total">
              <span>Total</span>
              <span className="summary-price ritz-text">₹{totalPrice.toFixed(2)}</span>
            </div>
          </div>
        </section>

        {WALLET_ENABLED && (
          <section className="checkout-section">
            <div className="section-header" style={{ paddingBottom: 10 }}>
              <h2 className="section-title">Payment Method</h2>
              <p className="section-subtitle">Pay with your RITZ Digital Wallet or UPI</p>
            </div>

            <div className="payment-options">
              <div
                className={`payment-card ritz-payment-card ${paymentMethod === 'RITZ_TOKEN' ? 'selected' : ''} ${isInsufficient ? 'insufficient-state' : ''}`}
                onClick={() => {
                  setPaymentMethod('RITZ_TOKEN');
                  setStatusMessage(null);
                }}
                style={{ cursor: 'pointer' }}
              >
                <div className="payment-icon ritz-token-avatar">
                  <img src={tokenImage} alt="Ritz Token" className="token-image-main" />
                </div>
                <div className="payment-info" style={{ flex: 1 }}>
                  <div className="payment-name-row">
                    <span className="payment-name">Ritz Digital Wallet</span>
                    {isInsufficient ? (
                      <span className="status-badge-premium error">Insufficient</span>
                    ) : (
                      <span className="status-badge-premium active">Active</span>
                    )}
                  </div>
                  <div className="wallet-balance-info" style={{ justifyContent: 'space-between' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <Wallet size={14} />
                      <span>Balance:</span>
                      <span className={`balance-val ${isInsufficient ? 'insufficient-val' : ''}`}>
                        ₹{currentBalance.toLocaleString()}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        fetchBalance(false);
                      }}
                      disabled={isRefreshingBalance}
                      style={{
                        background: 'none',
                        border: 'none',
                        color: 'var(--primary)',
                        cursor: 'pointer',
                        padding: 4,
                        display: 'inline-flex',
                        alignItems: 'center'
                      }}
                      title="Refresh Wallet Balance"
                    >
                      <RefreshCw size={14} className={isRefreshingBalance ? 'spin-animation' : ''} />
                    </button>
                  </div>
                </div>
                <div className="selection-radio">
                  <div className="radio-inner" />
                </div>
              </div>

              {paymentMethod === 'RITZ_TOKEN' && isInsufficient && (
                <button
                  type="button"
                  onClick={() => handleOpenRechargePortal(shortfallAmount)}
                  className="add-tokens-checkout-btn"
                >
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 2 }}>
                    <span style={{ fontWeight: 700, fontSize: '0.88rem' }}>
                      Need ₹{shortfallAmount.toLocaleString()} more to complete order
                    </span>
                    <span style={{ fontSize: '0.76rem', opacity: 0.85 }}>
                      Tap to recharge on RITZ Wallet Portal
                    </span>
                  </div>
                  <ExternalLink size={18} />
                </button>
              )}

              {rechargeNotice && (
                <div
                  style={{
                    padding: '10px 12px',
                    borderRadius: '12px',
                    background: 'var(--accent-soft)',
                    border: '1px solid var(--accent-border)',
                    color: 'var(--text-dark)',
                    fontSize: '0.78rem',
                    lineHeight: 1.4
                  }}
                >
                  {rechargeNotice}
                </div>
              )}

              <div
                className={`payment-card ${paymentMethod === 'RAZORPAY' ? 'selected' : ''}`}
                onClick={() => {
                  setPaymentMethod('RAZORPAY');
                  setStatusMessage(null);
                }}
              >
                <div className="payment-icon">
                  <Smartphone size={20} />
                </div>
                <div className="payment-info" style={{ flex: 1 }}>
                  <div className="payment-name-row">
                    <span className="payment-name">UPI / Card (Razorpay)</span>
                  </div>
                  <div className="wallet-balance-info">
                    <span>GPay, PhonePe, Paytm, or Cards</span>
                  </div>
                </div>
                <div className="selection-radio">
                  <div className="radio-inner" />
                </div>
              </div>
            </div>
          </section>
        )}

        <div className="checkout-summary-container-desktop">
          <div className="order-summary-mini">
            <div className="summary-row">
              <span>{WALLET_ENABLED && paymentMethod === 'RITZ_TOKEN' ? 'Amount to be deducted' : 'Total Amount'}</span>
              <span className="summary-price ritz-text">
                ₹{totalPrice.toLocaleString()}
              </span>
            </div>
            <p className="tax-info">Inclusive of item prices · No extra platform fee</p>
          </div>

          {statusMessage && (
            <div
              className="checkout-error-notice"
              style={{ margin: '0 16px 12px' }}
            >
              <AlertCircle size={16} />
              <span>{statusMessage}</span>
            </div>
          )}

          {/* Bottom spacer so scroll content is never cut off by fixed footer */}
          <div className="checkout-bottom-spacer" />
        </div>
      </main>

      <div className="checkout-footer">
        <button 
          className="place-order-button ritz-order-btn"
          onClick={
            !WALLET_ENABLED || paymentMethod === 'RAZORPAY'
              ? handleRazorpayCheckout
              : isInsufficient
                ? () => handleOpenRechargePortal(shortfallAmount)
                : handlePlaceOrder
          }
          disabled={isProcessing || cart.length === 0}
        >
          {payLabel()}
        </button>
      </div>

      {showConflictModal && (
        <StockConflictModal 
          conflicts={stockConflicts}
          onRemoveItem={handleRemoveConflictItem}
          onAdjustQuantity={handleAdjustConflictQuantity}
          onClose={() => navigate('/cart')}
        />
      )}
    </div>
  );
};

export default CheckoutScreen;
