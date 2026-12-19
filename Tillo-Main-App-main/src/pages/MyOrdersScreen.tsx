import QrShutters from '../components/QrShutters';
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Clock, ShoppingBag as ShoppingBagIcon, ChevronRight as ChevronRightIcon, X, RefreshCcw, AlertCircle } from 'lucide-react';
import { QRCodeCanvas } from 'qrcode.react';
import Header from '../components/Header';
import DesktopNav from '../components/DesktopNav';
import BottomNav from '../components/BottomNav';
import { useAuth } from '../contexts/AuthContext';
import { useFood } from '../contexts/FoodContext';
import { useCart, MAX_QUANTITY_PER_PRODUCT } from '../contexts/CartContext';
import type { FoodItem } from '../types';
import './MyOrdersScreen.css';
import { getApiBaseUrl } from '../utils/api';
import billBotLogo from '../assets/bill_bot_main_right_logo.png';

interface Order {
  id: number;
  orderNumber: string;
  pickupToken?: string;
  displayOrderId: string;
  totalAmount: number;
  status: string;
  paymentMethod: string;
  createdAt: string;
  isArchived: boolean;
  items: Array<{
    productName: string;
    quantity: number;
    price: number;
  }>;
}

// Exit only when the mobile motion stylesheet supplies an animation.
// Reduced motion, unsupported browsers and interrupted transitions close immediately.
function dismissSheet(trigger: HTMLElement, close: () => void) {
  const overlay = trigger.closest<HTMLElement>('.order-detail-overlay, .stock-alert-overlay');
  if (!overlay?.getAnimations) return close();
  if (overlay.dataset.exiting) return;
  overlay.dataset.exiting = 'true';
  const exit = overlay.getAnimations({ subtree: true }).find(animation =>
    'animationName' in animation && animation.animationName === 'ticket-out'
  );
  if (!exit) return close();
  void exit.finished.then(close, close);
}

const MyOrdersScreen: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { foodItems } = useFood();
  const { addToCart, clearCart } = useCart();
  
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  // Read the open ticket from the latest poll so status and regenerated QR stay in sync.
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const selectedOrder = orders.find(order => order.id === selectedId);

  const openOnKey = (event: React.KeyboardEvent, id: number) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      setSelectedId(id);
    }
  };
  
  // State for stock alert
  const [showStockAlert, setShowStockAlert] = useState(false);
  const [unavailableItems, setUnavailableItems] = useState<string[]>([]);
  const [pendingItems, setPendingItems] = useState<FoodItem[]>([]);
  const prevOrdersState = React.useRef<Record<number, string>>({});

  const isOrderExpired = (order: Order) => {
    if (order.isArchived) return true;
    const orderDate = new Date(order.createdAt).toDateString();
    const today = new Date().toDateString();
    return orderDate !== today;
  };

  useEffect(() => {
    if (!user?.id) {
      setOrders([]);
      setLoading(false);
      return;
    }
    fetchOrders();
  }, [user]);

  // Polling for live updates (Sync when Dashboard regenerates QR or changes status)
  const hasActiveOrders = orders.some(o => 
    o.status.toUpperCase() !== 'COMPLETED' && 
    o.status.toUpperCase() !== 'CANCELLED'
  );

  useEffect(() => {
    let interval: ReturnType<typeof setInterval>;

    if (user?.id && hasActiveOrders) {
      interval = setInterval(() => {
        fetchOrders();
      }, 10000); // Poll every 10 seconds
    }

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [user?.id, hasActiveOrders]);

  const fetchOrders = async () => {
    const token = localStorage.getItem('token');
    if (!token) {
      setOrders([]);
      setFetchError(null);
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 5000);

    try {
      setFetchError(null);
      const response = await fetch(`${getApiBaseUrl()}/api/orders/me`, {
        signal: controller.signal,
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      if (!response.ok) {
        throw new Error(`Failed to fetch orders (${response.status})`);
      }
      const data = await response.json();
      const newOrdersState: Record<number, string> = {};
      data.forEach((o: Order) => {
        newOrdersState[o.id] = o.status;
        if (prevOrdersState.current[o.id] === 'CANCEL_PENDING' && (o.status === 'COMPLETED' || o.status === 'DELIVERED')) {
          alert('Order #' + (o.displayOrderId || o.id) + ' has been delivered/completed, so cannot cancel order.');
        }
      });
      prevOrdersState.current = newOrdersState;
      setOrders(data);
    } catch (error) {
      console.error('Error fetching orders:', error);
      setFetchError('Could not load your orders right now. Please check your connection and try again.');
    } finally {
      window.clearTimeout(timeoutId);
      setLoading(false);
    }
  };

  const handleRepeatOrder = (order: Order) => {
    const missing: string[] = [];
    const available: FoodItem[] = [];

    order.items.forEach(orderItem => {
      const baseName = orderItem.productName.replace(/\s*\(Parcel\)$/, '');
      const currentItem = foodItems.find(
        fi => fi.name === orderItem.productName || fi.name === baseName
      );
      
      if (currentItem && currentItem.stock !== undefined && currentItem.stock > 0) {
        // Only add up to available stock and per-product limit
        const canAdd = Math.min(orderItem.quantity, currentItem.stock, MAX_QUANTITY_PER_PRODUCT);
        
        for (let i = 0; i < canAdd; i++) {
          available.push(currentItem);
        }

        if (canAdd < orderItem.quantity) {
          if (canAdd === MAX_QUANTITY_PER_PRODUCT && orderItem.quantity > MAX_QUANTITY_PER_PRODUCT) {
            missing.push(`${orderItem.productName} (capped at limit of ${MAX_QUANTITY_PER_PRODUCT})`);
          } else {
            missing.push(`${orderItem.productName} (only ${canAdd} of ${orderItem.quantity} available)`);
          }
        }
      } else {
        missing.push(orderItem.productName); // Item no longer exists or out of stock
      }
    });

    if (missing.length > 0) {
      setUnavailableItems(missing);
      setPendingItems(available);
      setShowStockAlert(true);
    } else {
      // All items available
      performRepeat(available);
    }
  };

  const performRepeat = (items: FoodItem[]) => {
    clearCart();
    items.forEach(item => addToCart(item));
    navigate('/cart');
  };

  const handleProceedPartial = () => {
    performRepeat(pendingItems);
    setShowStockAlert(false);
  };

  const latestOrder = orders.length > 0 ? orders[0] : null;
  const previousOrders = orders.length > 1 ? orders.slice(1) : [];

  if (loading) {
    return <div className="container orders-loading" role="status">Loading your orders...</div>;
  }

  return (
    <div className="container orders-page">
      <DesktopNav />
      <Header title="My Orders" showCart={false} />
      
      <main className="orders-content safe-area-bottom">
        {fetchError && orders.length === 0 ? (
          <div className="empty-orders">
            <ShoppingBagIcon size={64} className="empty-icon" />
            <h3>Failed to load orders</h3>
            <p>{fetchError}</p>
            <button
              type="button"
              onClick={() => {
                setLoading(true);
                fetchOrders();
              }}
              style={{
                marginTop: '12px',
                padding: '10px 20px',
                borderRadius: '10px',
                border: 'none',
                backgroundColor: 'var(--primary)',
                color: '#fff',
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              Retry
            </button>
          </div>
        ) : orders.length === 0 ? (
          <div className="empty-orders">
            <ShoppingBagIcon size={64} className="empty-icon" />
            <h3>No orders yet</h3>
            <p>Hungry? Place your first order now!</p>
          </div>
        ) : (
          <>
            {/* Latest Order Section */}
            {latestOrder && (
              <section className="latest-order-section">
                <div className="section-label">Latest order</div>
                <div className="latest-order-card" key={latestOrder.id} onClick={() => setSelectedId(latestOrder.id)}>
                  <div className="latest-order-info">
                    <div className="order-main-info">
                      <span className="order-number">Order #{latestOrder.displayOrderId || latestOrder.id}</span>
                      <span className="order-date">{new Date(latestOrder.createdAt).toLocaleDateString()}</span>
                    </div>
                    <div className="order-status-badge" data-status={latestOrder.status.toUpperCase()} role="status">
                      <span key={latestOrder.status}>{latestOrder.status}</span>
                    </div>
                  </div>
                  
                  <div className={`latest-qr-wrapper ${latestOrder.status.toUpperCase() === 'COMPLETED' ? 'qr-completed' : ''} ${latestOrder.status.toUpperCase() === 'CANCELLED' ? 'qr-cancelled' : ''} ${isOrderExpired(latestOrder) ? 'qr-expired' : ''}`}>
                    <div className="qr-container" key={latestOrder.pickupToken || latestOrder.orderNumber}
                      role="button" tabIndex={0} aria-label="View order details and enlarge QR"
                      onKeyDown={event => openOnKey(event, latestOrder.id)}
                    >
                      <QrShutters><QRCodeCanvas value={latestOrder.pickupToken || latestOrder.orderNumber} size={120} className="mini-qr" /></QrShutters>
                      {latestOrder.status.toUpperCase() === 'COMPLETED' && (
                        <div className="qr-overlay mini">
                          <span className="overlay-text mini">COMPLETED</span>
                        </div>
                      )}
                      {latestOrder.status.toUpperCase() === 'CANCELLED' && (
                        <div className="qr-overlay mini">
                          <span className="overlay-text mini cancelled">CANCELLED</span>
                        </div>
                      )}
                      {isOrderExpired(latestOrder) && (
                        <div className="qr-overlay mini">
                          <span className="overlay-text mini expired">EXPIRED</span>
                        </div>
                      )}
                    </div>
                    <div className="qr-hint-text">
                      {isOrderExpired(latestOrder) ? 'QR Expired' : (latestOrder.status.toUpperCase() === 'COMPLETED' ? 'Order Fulfilled' : latestOrder.status.toUpperCase() === 'CANCELLED' ? 'Order Cancelled' : latestOrder.status.toUpperCase() === 'CANCEL_PENDING' ? 'Cancellation Processing...' : 'Tap to enlarge QR')}
                    </div>
                  </div>
                  
                  <div className="order-items-summary">
                    {latestOrder.items.map((item, idx) => (
                      <span key={idx}>{item.quantity}x {item.productName}{idx < latestOrder.items.length - 1 ? ', ' : ''}</span>
                    ))}
                  </div>
                  
                  <div className="order-total-bar">
                    <span>Total Amount</span>
                    <span className="amount-text">₹{latestOrder.totalAmount.toFixed(2)}</span>
                  </div>

                  <div style={{ display: 'flex', gap: '8px' }}>
                    <button 
                      className="repeat-order-btn mini" 
                      style={{ flex: 1 }}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleRepeatOrder(latestOrder);
                      }}
                    >
                      <RefreshCcw size={16} /> Repeat
                    </button>
                  </div>
                </div>
              </section>
            )}

            {/* Order history List */}
            {previousOrders.length > 0 && (
              <section className="previous-orders-section">
                <div className="section-label">Previous Orders</div>
                <div className="orders-list">
                  {previousOrders.map((order) => (
                    <div key={order.id} className="order-item-list" role="button" tabIndex={0}
                      onClick={() => setSelectedId(order.id)}
                      onKeyDown={event => openOnKey(event, order.id)}
                    >
                      <div className="order-icon-bg">
                        <Clock size={20} />
                      </div>
                      <div className="order-list-info">
                        <div className="order-list-top">
                          <span className="order-list-number">#{order.displayOrderId}</span>
                          <span className="order-list-price">₹{order.totalAmount.toFixed(0)}</span>
                        </div>
                        <div className="order-list-bottom">
                          <span className="order-list-date">{new Date(order.createdAt).toLocaleDateString()}</span>
                          <span className="order-list-items">{order.items.length} {order.items.length === 1 ? 'item' : 'items'}</span>
                        </div>
                      </div>
                      <ChevronRightIcon size={20} className="list-chevron" />
                    </div>
                  ))}
                </div>
              </section>
            )}
          </>
        )}
      </main>

      {/* Order Detail Modal / Overlay */}
        {selectedOrder && (
          <div 
            className="order-detail-overlay" 
            onClick={event => dismissSheet(event.currentTarget, () => setSelectedId(null))}
          >
            <div 
              className="order-detail-modal"
              role="dialog"
              aria-labelledby="order-details-title"
              onClick={(e) => e.stopPropagation()}
            >
              <button className="close-details" aria-label="Close order details"
                onClick={event => dismissSheet(event.currentTarget, () => setSelectedId(null))}
              >
                <X size={24} />
              </button>
              
              <div className="modal-header">
                <h3 id="order-details-title">Order Details</h3>
                <p className="modal-order-id">Order #{selectedOrder.displayOrderId}</p>
              </div>
              
              <div className={`modal-qr-section ${selectedOrder.status.toUpperCase() === 'COMPLETED' ? 'qr-completed' : ''} ${selectedOrder.status.toUpperCase() === 'CANCELLED' ? 'qr-cancelled' : ''} ${isOrderExpired(selectedOrder) ? 'qr-expired' : ''}`}>
                <div className="qr-container" key={selectedOrder.pickupToken || selectedOrder.orderNumber}>
                  <QrShutters><QRCodeCanvas value={selectedOrder.pickupToken || selectedOrder.orderNumber} size={200} includeMargin={true} /></QrShutters>
                  {selectedOrder.status.toUpperCase() === 'COMPLETED' && (
                    <div className="qr-overlay">
                      <span className="overlay-text">COMPLETED</span>
                    </div>
                  )}
                  {selectedOrder.status.toUpperCase() === 'CANCELLED' && (
                    <div className="qr-overlay">
                      <span className="overlay-text cancelled">CANCELLED</span>
                    </div>
                  )}
                  {isOrderExpired(selectedOrder) && (
                    <div className="qr-overlay">
                      <span className="overlay-text expired">EXPIRED</span>
                    </div>
                  )}
                </div>
                <p className="modal-qr-hint">
                  {isOrderExpired(selectedOrder)
                    ? 'QR Expired'
                    : selectedOrder.status.toUpperCase() === 'COMPLETED'
                      ? 'This order has been fulfilled'
                      : selectedOrder.status.toUpperCase() === 'CANCELLED'
                        ? 'This order has been cancelled'
                        : selectedOrder.status.toUpperCase() === 'CANCEL_PENDING'
                          ? 'Cancellation Processing (5 min delay)'
                          : 'Show this QR code at the counter'}
                </p>
                <div className="branding-section" style={{ marginTop: 12, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
                  <span style={{ fontSize: 10, color: 'var(--text-light)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Billing Partner</span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ fontSize: 13, color: 'var(--text-dark)', fontWeight: 600 }}>Bill Bot</span>
                    <img src={billBotLogo} alt="Bill Bot" style={{ height: 32, width: 'auto' }} />
                  </div>
                </div>
              </div>
                <div className="modal-info-list">
                <div className="info-item">
                  <span className="label">Date</span>
                  <span className="value">{new Date(selectedOrder.createdAt).toLocaleString()}</span>
                </div>
                <div className="info-item">
                  <span className="label">Payment</span>
                  <span className="value">{selectedOrder.paymentMethod}</span>
                </div>
                <div className="info-item">
                  <span className="label">Status</span>
                  <span role="status" key={selectedOrder.status} className={`value status-badge ${selectedOrder.status.toLowerCase()}`}>
                    {selectedOrder.status}
                  </span>
                </div>
              </div>
              
              <div className="modal-items-section">
                <h4>Items Ordered</h4>
                {selectedOrder.items.map((item, idx) => (
                  <div key={idx} className="modal-item-row">
                    <span>{item.quantity} x {item.productName}</span>
                    <span>₹{(item.price * item.quantity).toFixed(0)}</span>
                  </div>
                ))}
                <div className="modal-total-row">
                  <span>Grand Total</span>
                  <span>₹{selectedOrder.totalAmount.toFixed(2)}</span>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '8px', marginTop: '16px' }}>
                <button className="repeat-order-btn" style={{ flex: 1, marginTop: 0 }} onClick={() => handleRepeatOrder(selectedOrder)}>
                  <RefreshCcw size={18} /> Repeat
                </button>
              </div>
            </div>
          </div>
        )}

        {showStockAlert && (
          <div className="stock-alert-overlay">
            <div className="stock-alert-modal" role="alertdialog" aria-labelledby="unavailable-heading">
              <div className="alert-icon-wrapper">
                <AlertCircle size={32} />
              </div>
              <h3 id="unavailable-heading">Items Unavailable</h3>
              <p>Some items from your previous order are currently out of stock or unavailable.</p>
              
              <div className="unavailable-items-list">
                {unavailableItems.map((item, idx) => (
                  <div key={idx} className="unavailable-item-chip">
                    <X size={14} /> {item}
                  </div>
                ))}
              </div>

              <div className="alert-actions">
                {pendingItems.length > 0 ? (
                  <button className="btn-proceed" onClick={handleProceedPartial}>
                    Proceed without these items
                  </button>
                ) : (
                  <div className="order-unavailable-notice">
                    All items in this order are currently unavailable.
                  </div>
                )}
                <button className="btn-discard" onClick={event => dismissSheet(event.currentTarget, () => setShowStockAlert(false))}>
                  Discard
                </button>
              </div>
            </div>
          </div>
        )}

      <BottomNav />
    </div>
  );
};

export default MyOrdersScreen;
