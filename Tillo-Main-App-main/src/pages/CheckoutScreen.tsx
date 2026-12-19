import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Utensils,
  ShoppingBag,
  Wallet,
  ExternalLink,
  RefreshCw,
  Smartphone,
  Pencil
} from 'lucide-react';
import tokenImage from '../assets/display_ritz.webp';
import PaymentMark, { type PaymentOutcome } from '../components/PaymentMark';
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
import './PaymentMotion.css';

// Each step of a payment gets its own button state and animation.
const phases = {
  loading: 'Preparing payment…',
  creating: 'Sending request…',
  waiting: 'Waiting for payment…',
  verifying: 'Verifying payment…',
  placing: 'Placing your order…',
};
type Phase = keyof typeof phases;
const resultTitles = {
  closed: 'Checkout closed',
  failed: 'Payment unsuccessful',
  unconfirmed: 'Payment not confirmed',
  credited: 'Wallet credited',
};

const CheckoutScreen: React.FC = () => {
  const navigate = useNavigate();
  const { cart, totalPrice, totalItems, clearCart, updateQuantity } = useCart();
  const { user, refreshUser } = useAuth();
  const { refreshData } = useFood();
  const [phase, setPhase] = useState<Phase | null>(null);
  const [outcome, setOutcome] = useState<Exclude<PaymentOutcome, 'confirmed'>>('failed');
  const isProcessing = phase !== null;
  // Identify the active checkout so late dismiss/failure events cannot reset verification.
  const attempt = useRef(0);
  useEffect(() => () => { attempt.current++; }, []);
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
  const parcels = cart.reduce((count, item) => count + (item.isParcel ? item.quantity : 0), 0);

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
        totalPrice,
        totalItems,
        status: 'PAID',
        paymentMethod
      }
    });
  };

  const handleRazorpayCheckout = async () => {
    if (!user || isProcessing) return;
    if (cart.length === 0) {
      setStatusMessage('Your cart is empty.');
      return;
    }

    const overLimitItem = cart.find(item => item.quantity > MAX_QUANTITY_PER_PRODUCT);
    if (overLimitItem) {
      setStatusMessage(`Maximum quantity limit is ${MAX_QUANTITY_PER_PRODUCT} per product. Please reduce quantity of ${overLimitItem.name}.`);
      return;
    }

    const current = ++attempt.current;
    let verifying = false;
    let failed = false;
    setOutcome('failed');
    setPhase('loading');
    setStatusMessage(null);

    try {
      const sdkLoaded = await loadRazorpayCheckout();
      if (current !== attempt.current) return;
      if (!sdkLoaded || !window.Razorpay) {
        setStatusMessage('Could not load Razorpay Checkout. Please check your internet connection.');
        setPhase(null);
        return;
      }

      const isGuestUser = user.membership?.toLowerCase().includes('guest') || false;
      setPhase('creating');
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
      if (current !== attempt.current) return;
      if (createData.errorType === 'STOCK_ERROR') {
        setStockConflicts(createData.conflicts || []);
        setShowConflictModal(true);
        await refreshData(true);
        setPhase(null);
        return;
      }

      if (!createRes.ok || !createData.success) {
        setStatusMessage(createData.message || 'Failed to initiate payment.');
        setPhase(null);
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
          if (current !== attempt.current || verifying) return;
          verifying = true;
          setStatusMessage(null);
          setPhase('verifying');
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
            if (current !== attempt.current) return;
            if (verifyRes.ok && verifyData.success && verifyData.type === 'WALLET_CREDIT_FALLBACK') {
              // The backend could not place the order and credited the payment to the Ritz wallet instead.
              setOutcome('credited');
              setStatusMessage(verifyData.message || 'Your payment went to your Ritz wallet. No order was placed.');
              setPhase(null);
              void refreshData(true);
              if (WALLET_ENABLED) void fetchBalance(true);
            } else if (verifyRes.ok && verifyData.success && verifyData.orderNumber) {
              await refreshData();
              goToSuccess(verifyData.orderNumber, verifyData.displayOrderId, 'RAZORPAY');
            } else if (verifyRes.ok && verifyData.success) {
              setOutcome('unconfirmed');
              setStatusMessage(verifyData.message || 'Payment received. Check My Orders before paying again.');
              setPhase(null);
            } else {
              setOutcome('unconfirmed');
              setStatusMessage(verifyData.message || 'Payment verification failed. Please contact support.');
              setPhase(null);
            }
          } catch (err) {
            if (current !== attempt.current) return;
            console.error('Payment verify error:', err);
            setOutcome('unconfirmed');
            setStatusMessage('Error verifying payment. Please check My Orders.');
            setPhase(null);
          }
        },
        modal: {
          ondismiss: () => {
            if (current !== attempt.current || verifying) return;
            if (!failed) {
              setOutcome('closed');
              setStatusMessage('Your items are still in the cart.');
            }
            setPhase(null);
          }
        }
      });

      rzp.on('payment.failed', (resp) => {
        if (current !== attempt.current || verifying) return;
        failed = true;
        setOutcome('failed');
        setPhase(null);
        setStatusMessage(resp.error?.description || 'Payment failed. Please try again.');
      });

      setPhase('waiting');
      rzp.open();
    } catch (error) {
      if (current !== attempt.current || verifying) return;
      console.error('Razorpay checkout error:', error);
      setStatusMessage('Error connecting to payment server. Please try again.');
      setPhase(null);
    }
  };

  const handlePlaceOrder = async () => {
    if (!user || isProcessing) return;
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

    setOutcome('failed');
    setPhase('placing');
    setStatusMessage(null);

    try {
      // 1. Client-side pre-validation against Ritz proxy when available
      if (user.mobileNumber) {
        const validation = await validateRitzBalance(user.mobileNumber, totalPrice);
        if (validation && !validation.skipped && validation.valid === false) {
          setPhase(null);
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
      setPhase(null);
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

  const usingUpi = !WALLET_ENABLED || paymentMethod === 'RAZORPAY';
  const checkOrders = Boolean(statusMessage && (outcome === 'unconfirmed' || outcome === 'credited'));
  const payLabel = () => {
    if (checkOrders) return 'Check My Orders';
    if (usingUpi) return `Pay ₹${totalPrice.toLocaleString('en-IN')} via UPI`;
    if (isInsufficient) return 'Insufficient Balance — Recharge on RITZ';
    return `Pay ₹${totalPrice.toLocaleString('en-IN')} & Place Order`;
  };

  const selectMethod = (method: 'RITZ_TOKEN' | 'RAZORPAY') => {
    if (isProcessing) return;
    setPaymentMethod(method);
    setStatusMessage(null);
  };

  return (
    <div className="container checkout-page">
      <DesktopNav liveBalance={currentBalance} />
      <Header title="Checkout" showCart={false} />

      <main className="safe-area-bottom">
        {cart.length === 0 && !isProcessing && !statusMessage && (
          <div className="checkout-empty mobile-print">
            <ShoppingBag size={46} />
            <h2>Your cart is empty</h2>
            <button onClick={() => navigate('/')}>Explore Menu <ArrowRight size={17} /></button>
          </div>
        )}
        <section className="checkout-section checkout-order-summary paper-ticket" hidden={!cart.length}>
          <div className="section-header" style={{ paddingBottom: 10 }}>
            <h2 className="section-title">Order summary</h2>
            <button className="mobile-print edit-cart" disabled={isProcessing} onClick={() => navigate('/cart')}>
              <Pencil size={13} /> Edit
            </button>
          </div>

          <div className="checkout-items-list">
            {cart.map((item) => (
              <div key={item.id} className="checkout-item-card">
                <div className="checkout-item-thumb">
                  {item.image ? (
                    <img src={item.image} alt={item.name} />
                  ) : (
                    <Utensils size={21} aria-hidden="true" />
                  )}
                </div>
                <div className="checkout-item-meta">
                  <span className="checkout-item-name">{item.name}</span>
                  <span className="checkout-item-sub">
                    {item.stallName || 'Canteen'}{item.isParcel && ' · Packed (+₹5)'}
                  </span>
                </div>
                <div className="checkout-item-right">
                  <span className="checkout-item-price">
                    ₹{((item.price + (item.isParcel ? 5 : 0)) * item.quantity).toFixed(2)}
                  </span>
                  <span className="checkout-item-qty">Qty {item.quantity}</span>
                </div>
              </div>
            ))}
          </div>

          <div className="checkout-bill-rows">
            {parcels > 0 && (
              <div className="checkout-bill-row">
                <span>Packaging included</span>
                <span>{parcels} × ₹5</span>
              </div>
            )}
            <div className="checkout-bill-row">
              <span>Service &amp; platform fees</span>
              <span className="fee-waived">Free</span>
            </div>
            <div className="checkout-bill-row total paper-tear">
              <span>Total · {totalItems} {totalItems === 1 ? 'item' : 'items'}</span>
              <span key={totalPrice} className="summary-price ritz-text">₹{totalPrice.toFixed(2)}</span>
            </div>
          </div>
        </section>

        {WALLET_ENABLED ? (
          <section className="checkout-section checkout-payment-section" hidden={!cart.length}>
            <div className="section-header" style={{ paddingBottom: 10 }}>
              <h2 className="section-title">Payment method</h2>
              <p className="section-subtitle">Pay with your RITZ Digital Wallet or UPI</p>
            </div>

            <div className="payment-options" role="radiogroup" aria-label="Payment method">
              <div
                role="radio"
                aria-checked={paymentMethod === 'RITZ_TOKEN'}
                tabIndex={0}
                className={`payment-card ritz-payment-card ${paymentMethod === 'RITZ_TOKEN' ? 'selected' : ''} ${isInsufficient ? 'insufficient-state' : ''}`}
                onClick={() => selectMethod('RITZ_TOKEN')}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); selectMethod('RITZ_TOKEN'); } }}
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
                      <span key={currentBalance} className={`balance-val ${isInsufficient ? 'insufficient-val' : ''}`}>
                        ₹{currentBalance.toLocaleString('en-IN')}
                      </span>
                    </div>
                    <button
                      type="button"
                      className="balance-refresh-btn"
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
                      aria-label="Refresh wallet balance"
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
                      Need ₹{shortfallAmount.toLocaleString('en-IN')} more to complete order
                    </span>
                    <span style={{ fontSize: '0.76rem', opacity: 0.85 }}>
                      Tap to recharge on RITZ Wallet Portal
                    </span>
                  </div>
                  <ExternalLink size={18} />
                </button>
              )}

              {rechargeNotice && (
                <div className="checkout-recharge-notice" role="status">
                  {rechargeNotice}
                </div>
              )}

              <div
                role="radio"
                aria-checked={paymentMethod === 'RAZORPAY'}
                tabIndex={0}
                className={`payment-card ${paymentMethod === 'RAZORPAY' ? 'selected' : ''}`}
                onClick={() => selectMethod('RAZORPAY')}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); selectMethod('RAZORPAY'); } }}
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
        ) : (
          <div className="mobile-print payment-method-row" hidden={!cart.length}>
            <Smartphone size={20} />
            <div>
              <span>Payment method</span>
              <strong>UPI</strong>
            </div>
          </div>
        )}

        <div className="checkout-summary-container-desktop">
          <div className="order-summary-mini">
            <div className="summary-row">
              <span>{WALLET_ENABLED && paymentMethod === 'RITZ_TOKEN' ? 'Amount to be deducted' : 'Total Amount'}</span>
              <span className="summary-price ritz-text">
                ₹{totalPrice.toLocaleString('en-IN')}
              </span>
            </div>
            <p className="tax-info">Inclusive of item prices · No extra platform fee</p>
          </div>

          {statusMessage && (
            <div
              className="checkout-error-notice checkout-desktop-notice"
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
        {statusMessage && (
          <div className="payment-notice" role="alert" key={`${outcome}-${statusMessage}`}>
            <PaymentMark outcome={outcome} />
            <div>
              <strong>{resultTitles[outcome]}</strong>
              <p>{statusMessage}</p>
            </div>
          </div>
        )}
        <span className="payment-announcement" role="status" aria-live="polite">
          {phase && phases[phase]}
        </span>
        <button
          className="place-order-button ritz-order-btn"
          aria-busy={isProcessing}
          data-phase={phase ?? undefined}
          onClick={
            checkOrders
              ? () => navigate('/orders')
              : usingUpi
                ? handleRazorpayCheckout
                : isInsufficient
                  ? () => handleOpenRechargePortal(shortfallAmount)
                  : handlePlaceOrder
          }
          disabled={isProcessing || cart.length === 0}
        >
          {phase ? (
            <>
              <span className="loading-spinner-small checkout-desktop-spinner" />
              <span className="payment-progress">
                {phase === 'verifying' ? (
                  <svg className="payment-scan" viewBox="0 0 32 28" aria-hidden="true"
                    fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M8 24V4a1 1 0 0 1 1-1h14a1 1 0 0 1 1 1v20l-4-2-4 2-4-2z" />
                    <path d="M12 8h8m-8 4h5m-5 4h8" opacity=".65" />
                    <path className="scan-line" d="M4 14h24" stroke="white" strokeWidth="2.4" />
                  </svg>
                ) : (
                  <span className="payment-send" aria-hidden="true">
                    <svg viewBox="0 0 40 28" fill="none" strokeLinecap="round" strokeLinejoin="round">
                      <g className="plane-trail" stroke="currentColor" strokeWidth="1.6">
                        <path d="M5 10h6" /><path d="M1 15h12" /><path d="M6 20h5" />
                      </g>
                      <path d="M13 10 38 3 29 25l-7-7-2 4-1-8z" fill="currentColor" stroke="currentColor" />
                      <path d="m19 14 16-9-13 12-2 5z" fill="#94580c" />
                      <path d="m22 17 13-12" stroke="white" />
                    </svg>
                  </span>
                )}
                <span className="payment-caption">
                  <span className="payment-step" key={phase}>{phases[phase]}</span>
                </span>
              </span>
            </>
          ) : (
            <span className="payment-label">
              {payLabel()}
              <ArrowRight size={18} aria-hidden="true" />
            </span>
          )}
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
