import { apiFetch } from '../api';
import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Search,
  Calendar,
  Filter,
  CreditCard,
  User,
  ShoppingBag,
  MoreVertical,
  RefreshCw,
  Trash2,
  Plus,
  Minus,
  Check,
  X as XIcon,
  RotateCcw,
  Edit2,
  Printer,
  ChevronDown,
  QrCode
} from 'lucide-react';
import { format } from 'date-fns';
import { QRCodeCanvas } from 'qrcode.react';
import Pagination from '../components/Pagination';
import './Orders.css';

interface OrderItem {
  id?: number;
  productName: string;
  quantity: number;
  price: number;
  productId: number;
}

interface Product {
  id: number;
  name: string;
  price: number;
  category: string;
}

interface UserData {
  id?: number;
  name: string;
  mobileNumber?: string;
  email?: string;
  collegeId?: string;
  accountType?: string;
  membership?: string;
}

interface Order {
  id: number;
  orderNumber: string;
  displayOrderId: string;
  totalAmount: number;
  status: string;
  paymentMethod: string;
  orderType?: string;
  archived?: boolean;
  createdAt: string;
  printedTerminalId?: number | null;
  printedTerminalName?: string | null;
  printedDeviceId?: string | null;
  printedAt?: string | null;
  user: UserData;
  items: OrderItem[];
}

interface CashRegisterSummary {
  registerDate: string;
  openingCash: number;
  cashSales: number;
  creditSales: number;
  onlineSales: number;
  cashOut: number;
  expectedDrawerCash: number;
  openedBy?: string | null;
}

interface DropdownOption {
  value: string;
  label: string;
}

const STATUS_OPTIONS: DropdownOption[] = [
  { value: '', label: 'All statuses' },
  { value: 'PAID', label: 'Paid' },
  { value: 'COMPLETED', label: 'Completed' },
  { value: 'PENDING', label: 'Pending' },
  { value: 'CANCEL_PENDING', label: 'Cancel Pending' },
  { value: 'CANCELLED', label: 'Cancelled' },
];

const PAYMENT_OPTIONS: DropdownOption[] = [
  { value: '', label: 'All payments' },
  { value: 'WALLET', label: 'Ritz Wallet' },
  { value: 'RAZORPAY', label: 'Razorpay' },
  { value: 'COD', label: 'Counter COD' },
  { value: 'CASH', label: 'Cash' },
  { value: 'CREDIT', label: 'Credit' },
  { value: 'UPI', label: 'UPI' },
];

const FilterDropdown: React.FC<{
  ariaLabel: string;
  icon: React.ReactNode;
  value: string;
  options: DropdownOption[];
  onChange: (value: string) => void;
}> = ({ ariaLabel, icon, value, options, onChange }) => {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onOutside = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const currentLabel = options.find((o) => o.value === value)?.label ?? options[0].label;

  return (
    <div className="orders-dropdown" ref={ref}>
      <button
        type="button"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        className={`orders-dropdown-btn ${value ? 'is-active' : ''}`}
        onClick={() => setOpen((prev) => !prev)}
      >
        <span className="orders-dropdown-btn-left">
          {icon}
          <span>{currentLabel}</span>
        </span>
        <ChevronDown size={15} className={`orders-dropdown-chevron ${open ? 'is-open' : ''}`} />
      </button>
      {open && (
        <div className="orders-dropdown-menu" role="listbox" aria-label={ariaLabel}>
          {options.map((opt) => {
            const selected = value === opt.value;
            return (
              <button
                key={opt.value || 'ALL'}
                type="button"
                role="option"
                aria-selected={selected}
                className={selected ? 'is-selected' : ''}
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
              >
                <span>{opt.label}</span>
                {selected && <Check size={15} />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

const Orders: React.FC = () => {
  const today = format(new Date(), 'yyyy-MM-dd');
  const [orders, setOrders] = useState<Order[]>([]);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [activeDetailTab, setActiveDetailTab] = useState<'Orders' | 'Customer Details'>('Orders');
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [paymentFilter, setPaymentFilter] = useState('');
  const [startDate, setStartDate] = useState(today);
  const [endDate, setEndDate] = useState(today);

  // Pagination States
  const [currentPage, setCurrentPage] = useState(0);
  const [pageSize, setPageSize] = useState(20);
  const [totalElements, setTotalElements] = useState(0);
  const [debouncedSearchQuery, setDebouncedSearchQuery] = useState('');

  // Action Menu & Edit Modal States
  const [showActionMenu, setShowActionMenu] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [allProducts, setAllProducts] = useState<Product[]>([]);
  const [editSearchQuery, setEditSearchQuery] = useState('');
  const [editingItems, setEditingItems] = useState<OrderItem[]>([]);
  const [isUpdatingOrder, setIsUpdatingOrder] = useState(false);
  const [showQRPanel, setShowQRPanel] = useState(false);
  const [isRegenerating, setIsRegenerating] = useState(false);
  const [cashSummary, setCashSummary] = useState<CashRegisterSummary | null>(null);
  const [showOpeningModal, setShowOpeningModal] = useState(false);
  const [openingInput, setOpeningInput] = useState('');
  const [savingOpening, setSavingOpening] = useState(false);

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    statusFilter !== '' ||
    paymentFilter !== '' ||
    startDate !== today ||
    endDate !== today;

  // Debounce search query
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearchQuery(searchQuery);
    }, 450);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Reset to first page when filters change
  useEffect(() => {
    setCurrentPage(0);
  }, [debouncedSearchQuery, statusFilter, paymentFilter, startDate, endDate]);

  useEffect(() => {
    fetchOrders();
  }, [startDate, endDate, statusFilter, paymentFilter, currentPage, pageSize, debouncedSearchQuery]);

  useEffect(() => {
    fetchProducts();
    fetchCashSummary();
  }, []);

  const fetchCashSummary = async () => {
    try {
      const res = await apiFetch('/api/counter/cash-register/today');
      if (res.ok) {
        const data = await res.json();
        setCashSummary(data);
      }
    } catch (error) {
      console.error('Error fetching cash register summary:', error);
    }
  };

  const handleSaveOpeningCash = async (e: React.FormEvent) => {
    e.preventDefault();
    const val = parseFloat(openingInput);
    if (Number.isNaN(val) || val < 0) return;
    setSavingOpening(true);
    try {
      const res = await apiFetch('/api/counter/cash-register/opening', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ openingCash: val, openedBy: 'Admin' }),
      });
      if (res.ok) {
        const data = await res.json();
        setCashSummary(data);
        setShowOpeningModal(false);
      }
    } catch (error) {
      console.error('Error updating opening cash:', error);
    } finally {
      setSavingOpening(false);
    }
  };

  // Close drawer on Escape
  useEffect(() => {
    if (!isDrawerOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isEditModalOpen) {
        setIsDrawerOpen(false);
        setShowActionMenu(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isDrawerOpen, isEditModalOpen]);

  const fetchProducts = async () => {
    try {
      const response = await apiFetch('/api/products?size=1000');
      if (response.ok) {
        const data = await response.json();
        setAllProducts(Array.isArray(data) ? data : data.content || []);
      }
    } catch (error) {
      console.error('Error fetching products:', error);
    }
  };

  const fetchOrders = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (startDate === today && endDate === today) {
        params.append('archived', 'false');
      }
      if (startDate) params.append('startDate', `${startDate}T00:00:00`);
      if (endDate) params.append('endDate', `${endDate}T23:59:59`);
      if (statusFilter) params.append('status', statusFilter);
      if (paymentFilter) params.append('paymentType', paymentFilter);
      if (debouncedSearchQuery) params.append('search', debouncedSearchQuery);
      params.append('page', currentPage.toString());
      params.append('size', pageSize.toString());

      const response = await apiFetch(`/api/orders/all?${params.toString()}`);
      const data = await response.json();

      if (data && data.content && Array.isArray(data.content)) {
        setOrders(data.content);
        setTotalElements(data.totalElements);

        // Keep selected order synced if drawer is open
        if (selectedOrder) {
          const updated = data.content.find((o: Order) => o.id === selectedOrder.id);
          if (updated) setSelectedOrder(updated);
        }
      } else {
        setOrders([]);
        setTotalElements(0);
      }
    } catch (error) {
      console.error('Error fetching orders:', error);
      setOrders([]);
    } finally {
      setLoading(false);
    }
  };

  const openOrderDrawer = (order: Order) => {
    setSelectedOrder(order);
    setActiveDetailTab('Orders');
    setShowActionMenu(false);
    setShowQRPanel(false);
    setIsDrawerOpen(true);
  };

  const closeOrderDrawer = () => {
    setIsDrawerOpen(false);
    setShowActionMenu(false);
  };

  const resetFilters = () => {
    setSearchQuery('');
    setDebouncedSearchQuery('');
    setStatusFilter('');
    setPaymentFilter('');
    setStartDate(today);
    setEndDate(today);
    setCurrentPage(0);
  };

  const handleApproveOrder = async (orderId: number) => {
    try {
      const response = await apiFetch(`/api/orders/${orderId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'COMPLETED' })
      });

      if (response.ok) {
        fetchOrders();
      } else {
        alert('Failed to update order status');
      }
    } catch (error) {
      console.error('Error updating order:', error);
    }
  };

  const handleMarkUndelivered = async (orderId: number) => {
    try {
      const response = await apiFetch(`/api/orders/${orderId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'PAID' })
      });

      if (response.ok) {
        setShowActionMenu(false);
        fetchOrders();
      }
    } catch (error) {
      console.error('Error marking undelivered:', error);
    }
  };

  const handleCancelOrder = async (orderId: number) => {
    if (!window.confirm('Are you sure you want to cancel this order? Tokens will be refunded.')) return;
    try {
      const response = await apiFetch(`/api/orders/${orderId}/cancel`, {
        method: 'POST'
      });
      if (response.ok) {
        setShowActionMenu(false);
        fetchOrders();
      } else {
        alert('Failed to cancel order');
      }
    } catch (error) {
      console.error('Error cancelling order:', error);
    }
  };

  const handleEditOrder = () => {
    if (!selectedOrder) return;
    setEditingItems([...selectedOrder.items]);
    setIsEditModalOpen(true);
    setShowActionMenu(false);
  };

  const updateItemQuantity = (index: number, delta: number) => {
    const newItems = [...editingItems];
    newItems[index].quantity = Math.max(1, newItems[index].quantity + delta);
    setEditingItems(newItems);
  };

  const removeItem = (index: number) => {
    setEditingItems(editingItems.filter((_, i) => i !== index));
  };

  const addProductToOrder = (product: Product) => {
    const existing = editingItems.findIndex((item) => item.productId === product.id);
    if (existing !== -1) {
      updateItemQuantity(existing, 1);
    } else {
      setEditingItems([
        ...editingItems,
        {
          productId: product.id,
          productName: product.name,
          price: product.price,
          quantity: 1
        }
      ]);
    }
    setEditSearchQuery('');
  };

  const editTotal = useMemo(() => {
    return editingItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
  }, [editingItems]);

  const saveOrderEdits = async () => {
    if (!selectedOrder) return;
    setIsUpdatingOrder(true);
    try {
      const response = await apiFetch(`/api/orders/${selectedOrder.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...selectedOrder,
          items: editingItems,
          totalAmount: editTotal
        })
      });

      if (response.ok) {
        setIsEditModalOpen(false);
        fetchOrders();
      } else {
        alert('Failed to update order details');
      }
    } catch (error) {
      console.error('Error saving edits:', error);
    } finally {
      setIsUpdatingOrder(false);
    }
  };

  const handlePrintQR = () => {
    const canvas = document.querySelector('.qr-canvas canvas') as HTMLCanvasElement;
    if (!canvas || !selectedOrder) return;

    const qrDataURL = canvas.toDataURL('image/png');
    const printWindow = window.open('', '_blank');
    if (printWindow) {
      printWindow.document.write(`
        <html>
          <head>
            <title>Print QR Code - Order #${selectedOrder.displayOrderId}</title>
            <style>
              body { display: flex; flex-direction: column; align-items: center; justify-content: center; height: 100vh; font-family: sans-serif; margin: 0; }
              img { width: 300px; height: 300px; }
              .order-info { margin-top: 40px; text-align: center; }
              h1 { margin: 0; font-size: 24px; }
              p { margin: 5px 0; color: #666; }
            </style>
          </head>
          <body>
            <img src="${qrDataURL}" />
            <div class="order-info">
              <h1>Order #${selectedOrder.displayOrderId}</h1>
              <p>Scan to verify at terminal</p>
              <p>Customer: ${selectedOrder.user?.name || 'Walk-in'}</p>
            </div>
            <script>
              window.onload = () => {
                window.print();
                setTimeout(() => window.close(), 100);
              };
            </script>
          </body>
        </html>
      `);
      printWindow.document.close();
    }
  };

  const handleRegenerateQR = async () => {
    if (!selectedOrder) return;
    setIsRegenerating(true);
    try {
      const newOrderNumber = `ORD-${Math.random().toString(36).substring(2, 10).toUpperCase()}`;
      const response = await apiFetch(`/api/orders/${selectedOrder.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...selectedOrder,
          orderNumber: newOrderNumber
        })
      });

      if (response.ok) {
        fetchOrders();
      } else {
        alert('Failed to regenerate sync ID');
      }
    } catch (error) {
      console.error('Error regenerating QR:', error);
    } finally {
      setIsRegenerating(false);
    }
  };

  const filteredProducts = useMemo(() => {
    if (!editSearchQuery.trim()) return [];
    return allProducts
      .filter(
        (p) =>
          p.name.toLowerCase().includes(editSearchQuery.toLowerCase()) ||
          p.category.toLowerCase().includes(editSearchQuery.toLowerCase())
      )
      .slice(0, 5);
  }, [allProducts, editSearchQuery]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setCurrentPage(0);
    fetchOrders();
  };

  const getStatusStyle = (status: string) => {
    switch (status.toUpperCase()) {
      case 'COMPLETED':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'PAID':
        return 'bg-blue-50 text-blue-700 border-blue-200';
      case 'PENDING':
        return 'bg-amber-50 text-amber-700 border-amber-200';
      case 'CANCEL_PENDING':
        return 'bg-orange-50 text-orange-700 border-orange-200';
      case 'CANCELLED':
        return 'bg-rose-50 text-rose-700 border-rose-200';
      default:
        return 'bg-slate-50 text-slate-600 border-slate-200';
    }
  };

  return (
    <div className="orders-page">
      {/* Page Header */}
      <div className="orders-head">
        <div className="orders-head-left">
          <h1>{startDate === today && endDate === today ? 'Live orders' : 'Orders'}</h1>
          <span className="orders-count-pill">{totalElements} total</span>
        </div>
        <div className="orders-head-actions">
          <button
            type="button"
            className="orders-icon-btn"
            onClick={() => {
              setOpeningInput(String(cashSummary?.openingCash ?? 0));
              setShowOpeningModal(true);
            }}
          >
            <CreditCard size={15} className="text-[#164ca2]" />
            <span>
              Drawer: ₹{(cashSummary?.expectedDrawerCash ?? 0).toLocaleString('en-IN')}
            </span>
          </button>
          <button
            type="button"
            className="orders-icon-btn"
            onClick={() => { fetchOrders(); fetchCashSummary(); }}
            disabled={loading}
            aria-label="Refresh live orders"
          >
            <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Counter Opening Cash & Credit Summary Strip */}
      {cashSummary && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="bg-white border border-[#e0e6ee] rounded-2xl px-4 py-3 flex items-center justify-between gap-2">
            <div>
              <div className="text-[11px] font-semibold text-[#586780]">Morning opening cash</div>
              <div className="text-lg font-bold text-[#152238] tabular-nums">
                ₹{Number(cashSummary.openingCash || 0).toLocaleString('en-IN')}
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setOpeningInput(String(cashSummary.openingCash ?? 0));
                setShowOpeningModal(true);
              }}
              className="px-2.5 py-1 rounded-lg bg-[#eaf1ff] text-[#164ca2] text-xs font-semibold hover:bg-[#dce8ff]"
            >
              Set
            </button>
          </div>
          <div className="bg-white border border-[#e0e6ee] rounded-2xl px-4 py-3">
            <div className="text-[11px] font-semibold text-[#586780]">Counter COD / Cash</div>
            <div className="text-lg font-bold text-[#152238] tabular-nums">
              ₹{Number(cashSummary.cashSales || 0).toLocaleString('en-IN')}
            </div>
          </div>
          <div className="bg-white border border-[#e0e6ee] rounded-2xl px-4 py-3">
            <div className="text-[11px] font-semibold text-[#586780]">Counter credit (due)</div>
            <div className="text-lg font-bold text-[#b15114] tabular-nums">
              ₹{Number(cashSummary.creditSales || 0).toLocaleString('en-IN')}
            </div>
          </div>
          <div className="bg-[#123f84] rounded-2xl px-4 py-3 text-white">
            <div className="text-[11px] font-semibold text-[#d6e8ff]">Expected drawer cash</div>
            <div className="text-lg font-bold tabular-nums">
              ₹{Number(cashSummary.expectedDrawerCash || 0).toLocaleString('en-IN')}
            </div>
          </div>
        </div>
      )}

      {/* Filter Bar */}
      <div className="orders-filters-card">
        <form onSubmit={handleSearchSubmit} className="orders-filters-form">
          <div className="orders-search-box">
            <Search size={16} className="text-slate-400 shrink-0" />
            <input
              type="text"
              placeholder="Search order ID, customer name, or mobile..."
              aria-label="Search orders"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            {searchQuery && (
              <button
                type="button"
                className="orders-clear-inline"
                aria-label="Clear search"
                onClick={() => setSearchQuery('')}
              >
                <XIcon size={14} />
              </button>
            )}
          </div>

          <div className="orders-date-group">
            <Calendar size={15} className="text-slate-400 shrink-0" />
            <input
              type="date"
              aria-label="From date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
            <span className="orders-date-sep">–</span>
            <input
              type="date"
              aria-label="To date"
              value={endDate}
              min={startDate}
              onChange={(e) => setEndDate(e.target.value)}
            />
          </div>

          <FilterDropdown
            ariaLabel="Order status"
            icon={<Filter size={14} className="text-slate-400 shrink-0" />}
            value={statusFilter}
            options={STATUS_OPTIONS}
            onChange={setStatusFilter}
          />

          <FilterDropdown
            ariaLabel="Payment method"
            icon={<CreditCard size={14} className="text-slate-400 shrink-0" />}
            value={paymentFilter}
            options={PAYMENT_OPTIONS}
            onChange={setPaymentFilter}
          />

          <button type="submit" className="orders-apply-btn">
            Apply
          </button>

          {hasActiveFilters && (
            <button type="button" className="orders-reset-btn" onClick={resetFilters}>
              <RotateCcw size={13} />
              <span>Reset</span>
            </button>
          )}
        </form>
      </div>

      {/* Full-Width Live Orders Card */}
      <section className="orders-table-card" aria-label="Live orders list">
        <div className="orders-card-bar">
          <div className="orders-card-bar-title">
            <h2>Active queue</h2>
          </div>
          <span className="orders-card-bar-meta">
            {startDate === endDate ? startDate : `${startDate} to ${endDate}`}
          </span>
        </div>

        <div className="orders-table-wrap">
          {loading ? (
            <div className="orders-state-box">
              <RefreshCw size={24} className="animate-spin text-[#164ca2]" />
              <h3>Loading live orders...</h3>
              <p>Fetching the latest orders for the selected filters.</p>
            </div>
          ) : orders.length === 0 ? (
            <div className="orders-state-box">
              <div className="orders-state-icon">
                <ShoppingBag size={24} />
              </div>
              <h3>No live orders found</h3>
              <p>
                {hasActiveFilters
                  ? 'No orders match your current filters. Try adjusting the date range or clearing filters.'
                  : 'New customer and counter orders for today will appear here automatically.'}
              </p>
              {hasActiveFilters && (
                <button type="button" className="orders-reset-btn mt-1" onClick={resetFilters}>
                  <RotateCcw size={13} />
                  <span>Reset filters</span>
                </button>
              )}
            </div>
          ) : (
            <table className="orders-table">
              <thead>
                <tr>
                  <th>Order ID</th>
                  <th>Customer</th>
                  <th>Items</th>
                  <th>Payment</th>
                  <th>Status</th>
                  <th>Time</th>
                  <th style={{ textAlign: 'right' }}>Amount</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((order) => {
                  const isGuest =
                    order.orderType === 'GUEST_ORDER' ||
                    order.user?.membership?.toLowerCase().includes('guest');
                  const isSelected = isDrawerOpen && selectedOrder?.id === order.id;
                  const itemSummary = order.items
                    .map((i) => `${i.quantity}× ${i.productName}`)
                    .join(', ');

                  return (
                    <tr
                      key={order.id}
                      className={isSelected ? 'is-active' : ''}
                      onClick={() => openOrderDrawer(order)}
                    >
                      <td>
                        <div className="orders-id-cell">
                          <span className="orders-id-main">#{order.displayOrderId}</span>
                          <span className="orders-id-sub">{order.orderNumber}</span>
                        </div>
                      </td>
                      <td>
                        <div className="orders-customer-cell">
                          <span className="orders-customer-name">
                            <span className="truncate">{order.user?.name || 'Walk-in'}</span>
                            {isGuest && (
                              <span className="px-1.5 py-0.5 bg-amber-100 text-amber-800 rounded text-[10px] font-bold">
                                GUEST
                              </span>
                            )}
                          </span>
                          <span className="orders-customer-phone">
                            {order.user?.mobileNumber || 'No contact'}
                          </span>
                        </div>
                      </td>
                      <td className="orders-items-cell">
                        <div className="orders-items-count">
                          {order.items.length} {order.items.length === 1 ? 'item' : 'items'}
                        </div>
                        <div className="orders-items-preview" title={itemSummary}>
                          {itemSummary || '—'}
                        </div>
                      </td>
                      <td>
                        <span className="orders-pay-pill">
                          {order.paymentMethod?.toUpperCase() || 'N/A'}
                        </span>
                      </td>
                      <td>
                        <span className={`orders-status-pill ${getStatusStyle(order.status)}`}>
                          {order.status.replace(/_/g, ' ')}
                        </span>
                      </td>
                      <td className="orders-time-cell">
                        {startDate === today && endDate === today
                          ? format(new Date(order.createdAt), 'HH:mm')
                          : format(new Date(order.createdAt), 'dd MMM, HH:mm')}
                      </td>
                      <td className="orders-amount-cell">
                        ₹{order.totalAmount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        <div className="orders-pagination-bar">
          <Pagination
            currentPage={currentPage}
            pageSize={pageSize}
            totalElements={totalElements}
            onPageChange={setCurrentPage}
            onPageSizeChange={(newSize) => {
              setPageSize(newSize);
              setCurrentPage(0);
            }}
          />
        </div>
      </section>

      {/* Slide-Over Order Details Drawer */}
      {isDrawerOpen && selectedOrder && (
        <div
          className="orders-drawer-backdrop"
          onClick={closeOrderDrawer}
          role="dialog"
          aria-modal="true"
          aria-label={`Order ${selectedOrder.displayOrderId} details`}
        >
          <aside className="orders-drawer" onClick={(e) => e.stopPropagation()}>
            {/* Hidden canvas for QR printing */}
            <div className="qr-canvas hidden">
              <QRCodeCanvas value={selectedOrder.orderNumber} size={300} />
            </div>

            {/* Drawer Header */}
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3 shrink-0 bg-white">
              <div className="flex items-center gap-3 min-w-0">
                <div className="bg-[#164ca2] p-2.5 rounded-xl text-white shrink-0">
                  <ShoppingBag size={18} />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="text-base font-bold text-slate-900 tracking-tight truncate">
                      Order #{selectedOrder.displayOrderId}
                    </h2>
                    <span className={`orders-status-pill ${getStatusStyle(selectedOrder.status)}`}>
                      {selectedOrder.status.replace(/_/g, ' ')}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 font-medium truncate mt-0.5">
                    {selectedOrder.orderNumber} · {format(new Date(selectedOrder.createdAt), 'dd MMM yyyy, hh:mm a')}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {selectedOrder.status.toUpperCase() !== 'COMPLETED' &&
                  selectedOrder.status.toUpperCase() !== 'DELIVERED' && (
                    <button
                      type="button"
                      onClick={handleEditOrder}
                      className="p-2 bg-white rounded-lg border border-slate-200 text-[#164ca2] hover:bg-blue-50 transition-colors"
                      title="Edit Order Items"
                    >
                      <Edit2 size={15} />
                    </button>
                  )}
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setShowActionMenu((v) => !v)}
                    className={`p-2 rounded-lg border transition-colors ${
                      showActionMenu
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50'
                    }`}
                    title="Order actions"
                  >
                    <MoreVertical size={15} />
                  </button>
                  {showActionMenu && (
                    <div className="absolute right-0 top-full mt-1.5 w-48 bg-white border border-slate-200 rounded-xl shadow-xl z-30 overflow-hidden p-1">
                      <button
                        type="button"
                        onClick={() => handleMarkUndelivered(selectedOrder.id)}
                        className="w-full text-left px-3 py-2 rounded-lg text-xs font-semibold text-slate-700 hover:bg-slate-50 flex items-center gap-2.5"
                      >
                        <RotateCcw size={13} className="text-amber-500" /> Mark Undelivered
                      </button>
                      {selectedOrder.status.toUpperCase() !== 'CANCELLED' &&
                        selectedOrder.status.toUpperCase() !== 'COMPLETED' && (
                          <button
                            type="button"
                            onClick={() => handleCancelOrder(selectedOrder.id)}
                            className="w-full text-left px-3 py-2 rounded-lg text-xs font-semibold text-rose-600 hover:bg-rose-50 flex items-center gap-2.5"
                          >
                            <XIcon size={13} />{' '}
                            {selectedOrder.status.toUpperCase() === 'CANCEL_PENDING'
                              ? 'Approve Cancel'
                              : 'Cancel Order'}
                          </button>
                        )}
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  onClick={closeOrderDrawer}
                  aria-label="Close order details"
                  className="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
                >
                  <XIcon size={18} />
                </button>
              </div>
            </div>

            {/* Drawer Body — Unified Customer, Bill-Bot QR, Payment, & Items */}
            <div className="flex-1 overflow-y-auto p-5 space-y-4 bg-[#f8fafc]">
              {/* 1. Customer Details */}
              <section className="p-4 rounded-2xl border border-slate-200 bg-white space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                    <User size={13} className="text-[#164ca2]" /> Customer Details
                  </span>
                  {(() => {
                    const raw = (selectedOrder.user?.accountType || selectedOrder.user?.membership || (selectedOrder.orderType === 'GUEST_ORDER' ? 'member' : 'student')).toLowerCase();
                    const label = raw === 'faculty' || raw === 'staff' ? 'Staff' : raw === 'member' || raw === 'guest' || raw === 'visitor' ? 'Visitor' : 'Student';
                    const cls = label === 'Staff' ? 'bg-indigo-50 text-indigo-700 border-indigo-200' : label === 'Visitor' ? 'bg-amber-50 text-amber-700 border-amber-200' : 'bg-emerald-50 text-emerald-700 border-emerald-200';
                    return (
                      <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${cls}`}>
                        {label}
                      </span>
                    );
                  })()}
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#164ca2] text-white font-bold text-sm flex items-center justify-center shrink-0">
                    {selectedOrder.user?.name?.charAt(0).toUpperCase() || 'W'}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-bold text-slate-900 truncate">
                      {selectedOrder.user?.name || 'Walk-in Customer'}
                    </div>
                    <div className="text-xs text-slate-500 truncate">
                      {selectedOrder.user?.mobileNumber || 'No mobile'}
                      {selectedOrder.user?.email ? ` · ${selectedOrder.user.email}` : ''}
                    </div>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2.5 pt-1 border-t border-slate-100 text-xs">
                  <div>
                    <span className="text-slate-400 block text-[11px]">College / Customer ID</span>
                    <span className="font-semibold text-slate-800">
                      {selectedOrder.user?.collegeId || (selectedOrder.user?.id ? `#${String(selectedOrder.user.id).padStart(4, '0')}` : 'N/A')}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[11px]">Order Channel</span>
                    <span className="font-semibold text-slate-800">
                      {selectedOrder.orderType ? selectedOrder.orderType.replace(/_/g, ' ') : 'Store Order'}
                    </span>
                  </div>
                </div>
              </section>

              {/* 2. Bill-Bot QR & Scan Status (Website orders only) */}
              {(() => {
                const pm = (selectedOrder.paymentMethod || '').toUpperCase();
                const isCounter = selectedOrder.orderType === 'COUNTER_ORDER' || pm === 'COD' || pm === 'CASH' || pm === 'CREDIT';
                if (isCounter) {
                  return (
                    <section className="p-4 rounded-2xl border border-slate-200 bg-white space-y-2">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                        <QrCode size={13} className="text-[#164ca2]" /> Counter Order
                      </span>
                      <div className="bg-[#f8fafc] border border-slate-200 rounded-xl p-3 text-xs text-slate-600">
                        Billed directly at the counter — no Bill-Bot QR is generated for counter orders.
                      </div>
                    </section>
                  );
                }
                const st = selectedOrder.status.toUpperCase();
                const isScanned = st === 'COMPLETED' || st === 'DELIVERED';
                const isReady = st === 'PAID';
                const isPending = st === 'PENDING';
                const scanLabel = isScanned
                  ? 'Scanned & Printed at Bill-Bot'
                  : isReady
                    ? 'Ready for Bill-Bot Scan'
                    : isPending
                      ? 'Awaiting Payment (Scan Locked)'
                      : 'QR Voided';
                const scanCls = isScanned
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : isReady
                    ? 'bg-blue-50 text-[#164ca2] border-blue-200'
                    : isPending
                      ? 'bg-amber-50 text-amber-700 border-amber-200'
                      : 'bg-rose-50 text-rose-700 border-rose-200';
                return (
                  <section className="p-4 rounded-2xl border border-slate-200 bg-white space-y-3">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                        <QrCode size={13} className="text-[#164ca2]" /> Bill-Bot QR & Scan Status
                      </span>
                      <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${scanCls}`}>
                        {scanLabel}
                      </span>
                    </div>
                    <div className="flex items-center gap-4 bg-[#f8fafc] border border-slate-200 rounded-xl p-3">
                      <div className="relative bg-white p-2 rounded-lg border border-slate-200 shrink-0">
                        <div className={isScanned ? 'opacity-20 grayscale pointer-events-none select-none' : ''}>
                          <QRCodeCanvas value={selectedOrder.orderNumber} size={76} />
                        </div>
                        {isScanned && (
                          <span className="absolute inset-0 flex items-center justify-center text-[10px] font-extrabold uppercase text-rose-700 bg-white/75 rounded-lg text-center px-1">
                            QR Disabled
                          </span>
                        )}
                      </div>
                      <div className="min-w-0 flex-1 space-y-2">
                        <div>
                          <div className="text-[11px] text-slate-400 font-medium">QR Payload / Sync ID</div>
                          <div className="text-xs font-mono font-bold text-slate-900 truncate">{selectedOrder.orderNumber}</div>
                        </div>
                        {isScanned && (
                          <div className="text-[11px] text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-2.5 py-1.5">
                            <span className="font-semibold">Scanned &amp; Disabled: </span>
                            {selectedOrder.printedTerminalName || 'Counter Terminal'}
                            {selectedOrder.printedDeviceId ? ` (${selectedOrder.printedDeviceId})` : ''}
                            {selectedOrder.printedAt ? ` · ${format(new Date(selectedOrder.printedAt), 'hh:mm a')}` : ''}
                          </div>
                        )}
                        <div className="flex flex-wrap gap-1.5">
                          <button
                            type="button"
                            disabled={isScanned}
                            onClick={handlePrintQR}
                            className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-[11px] font-semibold text-slate-700 hover:bg-slate-100 inline-flex items-center gap-1 disabled:opacity-45 disabled:cursor-not-allowed"
                          >
                            <Printer size={12} /> {isScanned ? 'QR Disabled' : 'Print QR'}
                          </button>
                          <button
                            type="button"
                            onClick={handleRegenerateQR}
                            disabled={isRegenerating}
                            className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-[11px] font-semibold text-[#164ca2] hover:bg-blue-50 inline-flex items-center gap-1 disabled:opacity-60"
                          >
                            <RefreshCw size={12} className={isRegenerating ? 'animate-spin' : ''} /> Regenerate
                          </button>
                        </div>
                      </div>
                    </div>
                  </section>
                );
              })()}

              {/* 3. Payment Details */}
              <section className="p-4 rounded-2xl border border-slate-200 bg-white space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                    <CreditCard size={13} className="text-[#164ca2]" /> Payment Details
                  </span>
                  <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                    selectedOrder.status.toUpperCase() === 'CANCELLED'
                      ? 'bg-rose-50 text-rose-700 border-rose-200'
                      : selectedOrder.status.toUpperCase() === 'PENDING'
                        ? 'bg-amber-50 text-amber-700 border-amber-200'
                        : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  }`}>
                    {selectedOrder.status.toUpperCase() === 'CANCELLED'
                      ? 'Refunded / Void'
                      : selectedOrder.status.toUpperCase() === 'PENDING'
                        ? 'Payment Pending'
                        : 'Payment Verified'}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2.5 text-xs">
                  <div className="p-2.5 rounded-xl bg-[#f8fafc] border border-slate-100">
                    <span className="text-slate-400 block text-[11px]">Method</span>
                    <span className="font-bold text-slate-900 mt-0.5 block">{selectedOrder.paymentMethod.toUpperCase()}</span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-[#f8fafc] border border-slate-100">
                    <span className="text-slate-400 block text-[11px]">Sync Ref</span>
                    <span className="font-mono font-bold text-slate-900 mt-0.5 block truncate">
                      {selectedOrder.orderNumber.split('-')[1] || selectedOrder.orderNumber}
                    </span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-[#f8fafc] border border-slate-100">
                    <span className="text-slate-400 block text-[11px]">Total Paid</span>
                    <span className="font-bold text-[#164ca2] mt-0.5 block">
                      ₹{selectedOrder.totalAmount.toLocaleString('en-IN')}
                    </span>
                  </div>
                </div>
              </section>

              {/* 4. Ordered Items */}
              <section className="p-4 rounded-2xl border border-slate-200 bg-white">
                <div className="flex justify-between items-center pb-2.5 mb-1 border-b border-slate-100">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Ordered Items ({selectedOrder.items.length})
                  </span>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Amount
                  </span>
                </div>
                <div className="divide-y divide-slate-100">
                  {selectedOrder.items.map((item, idx) => (
                    <div key={idx} className="py-2.5 flex justify-between items-center gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-8 h-8 bg-[#f1f5f9] rounded-lg flex items-center justify-center text-slate-600 font-bold text-xs uppercase shrink-0">
                          {item.productName.substring(0, 2)}
                        </div>
                        <div className="min-w-0">
                          <div className="font-semibold text-slate-800 text-sm truncate">
                            {item.productName}
                          </div>
                          <div className="text-xs text-slate-500">
                            {item.quantity} × ₹{item.price}
                          </div>
                        </div>
                      </div>
                      <div className="text-sm font-bold text-slate-900 shrink-0 tabular-nums">
                        ₹{(item.price * item.quantity).toLocaleString('en-IN')}
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            </div>

            {/* Bottom Summary Bar */}
            <div className="bg-slate-50 border-t border-slate-200 px-5 py-4 shrink-0">
              <div className="flex items-center justify-between gap-3 mb-3">
                <span className="text-xs font-semibold text-slate-500">
                  Grand total ({selectedOrder.items.length} {selectedOrder.items.length === 1 ? 'item' : 'items'})
                </span>
                <span className="text-xl font-bold text-slate-900">
                  ₹{selectedOrder.totalAmount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
              </div>
              <div className="flex items-center gap-2.5">
                {!(selectedOrder.orderType === 'COUNTER_ORDER' || ['COD', 'CASH', 'CREDIT'].includes((selectedOrder.paymentMethod || '').toUpperCase())) && (
                  <button
                    type="button"
                    onClick={handlePrintQR}
                    className="bg-white border border-slate-200 text-slate-700 px-4 py-2.5 rounded-xl font-semibold text-xs hover:bg-slate-100 transition-colors flex items-center gap-1.5"
                  >
                    <Printer size={14} /> Print QR
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleApproveOrder(selectedOrder.id)}
                  disabled={selectedOrder.status.toUpperCase() === 'COMPLETED'}
                  className={`flex-1 py-2.5 rounded-xl font-semibold text-xs transition-colors ${
                    selectedOrder.status.toUpperCase() === 'COMPLETED'
                      ? 'bg-emerald-100 text-emerald-700 cursor-not-allowed'
                      : 'bg-[#164ca2] hover:bg-[#0f3d85] text-white'
                  }`}
                >
                  {selectedOrder.status.toUpperCase() === 'COMPLETED' ? 'Completed' : 'Approve & Release'}
                </button>
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* Morning Opening Cash Modal */}
      {showOpeningModal && (
        <div
          className="fixed inset-0 bg-slate-900/40 z-[100] flex items-center justify-center p-4"
          onClick={() => setShowOpeningModal(false)}
        >
          <div
            className="bg-white rounded-2xl w-full max-w-sm border border-slate-200 shadow-2xl p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-[#152238]">Morning Opening Cash</h2>
                <p className="text-xs text-[#586780]">Initial cash float placed in the counter drawer</p>
              </div>
              <button
                type="button"
                onClick={() => setShowOpeningModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <XIcon size={18} />
              </button>
            </div>
            <form onSubmit={handleSaveOpeningCash} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#586780] mb-1.5">
                  Opening Cash Amount (₹)
                </label>
                <input
                  type="number"
                  min="0"
                  step="1"
                  required
                  value={openingInput}
                  onChange={(e) => setOpeningInput(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#f8fafc] border border-[#cbd5e1] rounded-xl text-sm font-bold text-[#152238] focus:bg-white focus:border-[#164ca2] outline-none"
                  placeholder="e.g. 1000"
                />
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowOpeningModal(false)}
                  className="flex-1 py-2.5 rounded-xl border border-[#dce3ec] text-xs font-semibold text-[#475569] hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingOpening}
                  className="flex-1 py-2.5 rounded-xl bg-[#164ca2] text-white text-xs font-semibold hover:bg-[#0f3d85] disabled:opacity-60"
                >
                  {savingOpening ? 'Saving…' : 'Save Opening Cash'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Order Modal */}
      {isEditModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[100] flex items-center justify-center p-2.5 sm:p-4">
          <div className="bg-white rounded-3xl w-full max-w-4xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden border border-slate-200">
            <div className="px-5 sm:px-8 py-4 sm:py-6 border-b border-slate-100 flex justify-between items-center bg-white sticky top-0 z-10 shrink-0">
              <div className="flex items-center gap-3 sm:gap-4">
                <div className="bg-[#164ca2] p-2 sm:p-2.5 rounded-xl text-white shrink-0">
                  <ShoppingBag size={22} />
                </div>
                <div>
                  <h2 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight">Edit Order Items</h2>
                  <p className="text-xs text-slate-400 font-semibold">Order #{selectedOrder?.displayOrderId}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsEditModalOpen(false)}
                className="text-slate-400 hover:bg-slate-100 p-2 rounded-xl transition-all"
              >
                <XIcon size={20} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto md:overflow-hidden flex flex-col md:flex-row min-h-0">
              <div className="flex-1 overflow-y-auto p-4 sm:p-6 border-b md:border-b-0 md:border-r border-slate-100 min-h-0">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-xs font-semibold text-slate-500">Current Items</h3>
                  <span className="text-xs font-semibold bg-blue-50 text-[#164ca2] px-2.5 py-1 rounded-full">
                    {editingItems.length} Total
                  </span>
                </div>

                <div className="space-y-2.5">
                  {editingItems.length === 0 ? (
                    <div className="text-center py-12 bg-slate-50 rounded-2xl border-2 border-dashed border-slate-200">
                      <ShoppingBag className="mx-auto text-slate-300 mb-2" size={32} />
                      <p className="text-sm font-semibold text-slate-400">No items in this order</p>
                    </div>
                  ) : (
                    editingItems.map((item, idx) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between p-3.5 bg-white border border-slate-200 rounded-xl gap-2"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-9 h-9 bg-slate-100 rounded-lg flex items-center justify-center font-bold text-slate-500 text-xs uppercase shrink-0">
                            {item.productName.substring(0, 2)}
                          </div>
                          <div className="min-w-0">
                            <div className="font-semibold text-slate-800 text-sm truncate">{item.productName}</div>
                            <div className="text-xs text-slate-500">₹{item.price} each</div>
                          </div>
                        </div>

                        <div className="flex items-center gap-4 shrink-0">
                          <div className="flex items-center bg-slate-50 rounded-lg p-0.5 border border-slate-200">
                            <button
                              type="button"
                              onClick={() => updateItemQuantity(idx, -1)}
                              className="p-1.5 hover:bg-white hover:text-rose-500 rounded-md"
                            >
                              <Minus size={13} />
                            </button>
                            <span className="w-8 text-center text-sm font-bold text-slate-700">{item.quantity}</span>
                            <button
                              type="button"
                              onClick={() => updateItemQuantity(idx, 1)}
                              className="p-1.5 hover:bg-white hover:text-emerald-600 rounded-md"
                            >
                              <Plus size={13} />
                            </button>
                          </div>
                          <div className="text-right min-w-[72px]">
                            <div className="text-sm font-bold text-slate-900">
                              ₹{(item.price * item.quantity).toFixed(2)}
                            </div>
                            <button
                              type="button"
                              onClick={() => removeItem(idx)}
                              className="text-[11px] font-semibold text-rose-500 hover:text-rose-700 inline-flex items-center gap-1"
                            >
                              <Trash2 size={11} /> Remove
                            </button>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="w-full md:w-[330px] bg-slate-50/70 p-4 sm:p-6 flex flex-col shrink-0">
                <h3 className="text-xs font-semibold text-slate-500 mb-3">Add Items</h3>
                <div className="relative mb-4">
                  <div className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
                    <Plus size={16} />
                  </div>
                  <input
                    type="text"
                    placeholder="Search food items..."
                    className="w-full bg-white border border-slate-200 rounded-xl py-2.5 pl-9 pr-3 text-sm font-medium outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-[#164ca2]"
                    value={editSearchQuery}
                    onChange={(e) => setEditSearchQuery(e.target.value)}
                  />
                </div>

                <div className="flex-1 space-y-2 overflow-y-auto max-h-[220px] md:max-h-none min-h-[140px]">
                  {filteredProducts.length > 0 ? (
                    filteredProducts.map((product) => (
                      <button
                        key={product.id}
                        type="button"
                        onClick={() => addProductToOrder(product)}
                        className="w-full text-left p-3 bg-white border border-slate-200 rounded-xl hover:border-[#164ca2] flex justify-between items-center transition-colors"
                      >
                        <div className="min-w-0 pr-2">
                          <div className="font-semibold text-slate-800 text-sm truncate">{product.name}</div>
                          <div className="text-xs text-slate-400">{product.category}</div>
                        </div>
                        <div className="font-bold text-emerald-600 text-sm shrink-0">₹{product.price}</div>
                      </button>
                    ))
                  ) : editSearchQuery ? (
                    <div className="text-center py-6 text-slate-400 text-xs">No items matching your search</div>
                  ) : (
                    <div className="text-center py-6 flex flex-col items-center gap-2 text-slate-400">
                      <Search size={20} />
                      <p className="text-xs">Start typing to add items</p>
                    </div>
                  )}
                </div>

                <div className="mt-4 pt-4 border-t border-slate-200">
                  <div className="flex justify-between items-center mb-3">
                    <span className="text-xs font-semibold text-slate-500">New Total</span>
                    <span className="text-xl font-bold text-emerald-600">₹{editTotal.toFixed(2)}</span>
                  </div>
                  <button
                    type="button"
                    onClick={saveOrderEdits}
                    disabled={isUpdatingOrder || editingItems.length === 0}
                    className={`w-full py-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-colors ${
                      isUpdatingOrder || editingItems.length === 0
                        ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                        : 'bg-[#164ca2] text-white hover:bg-[#0f3d85]'
                    }`}
                  >
                    {isUpdatingOrder ? <RefreshCw className="animate-spin" size={14} /> : <Check size={14} />}
                    {isUpdatingOrder ? 'Updating...' : 'Update Order'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Orders;
