import { apiFetch } from '../api';
import React, { useState, useEffect, useMemo } from 'react';
import { 
  Search, 
  Calendar, 
  Filter, 
  CreditCard, 
  User,
  ShoppingBag,
  MoreVertical,
  MessageCircle,
  RefreshCw,
  Trash2,
  Plus,
  Minus,
  Check,
  X as XIcon,
  RotateCcw,
  Edit2,
  Printer
} from 'lucide-react';
import { format } from 'date-fns';
import { QRCodeCanvas } from 'qrcode.react';
import Pagination from '../components/Pagination';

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
  name: string;
  mobileNumber: string;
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
  createdAt: string;
  user: UserData;
  items: OrderItem[];
}

const Orders: React.FC = () => {
  const [orders, setOrders] = useState<Order[]>([]);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [activeDetailTab, setActiveDetailTab] = useState<'Orders' | 'Customer Details'>('Orders');
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [paymentFilter, setPaymentFilter] = useState('');
  const [startDate, setStartDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [endDate, setEndDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  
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
  const [showQRMenu, setShowQRMenu] = useState(false);
  const [isRegenerating, setIsRegenerating] = useState(false);

  // Debounce search query
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearchQuery(searchQuery);
    }, 500);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Reset to first page when search changes
  useEffect(() => {
    setCurrentPage(0);
  }, [debouncedSearchQuery]);

  useEffect(() => {
    fetchOrders();
  }, [startDate, endDate, statusFilter, paymentFilter, currentPage, pageSize, debouncedSearchQuery]);

  useEffect(() => {
    fetchProducts();
  }, []);

  const fetchProducts = async () => {
    try {
      const response = await apiFetch(`http://${window.location.hostname}:8080/api/products?size=1000`);
      if (response.ok) {
        const data = await response.json();
        setAllProducts(Array.isArray(data) ? data : (data.content || []));
      }
    } catch (error) {
      console.error('Error fetching products:', error);
    }
  };

  const fetchOrders = async () => {
    setLoading(true);
    try {
      // Build query params
      const params = new URLSearchParams();
      params.append('archived', 'false'); // Only show live orders
      if (startDate) params.append('startDate', `${startDate}T00:00:00`);
      if (endDate) params.append('endDate', `${endDate}T23:59:59`);
      if (statusFilter) params.append('status', statusFilter);
      if (paymentFilter) params.append('paymentType', paymentFilter);
      if (debouncedSearchQuery) params.append('search', debouncedSearchQuery);
      params.append('page', currentPage.toString());
      params.append('size', pageSize.toString());

      const response = await apiFetch(`http://${window.location.hostname}:8080/api/orders/all?${params.toString()}`);
      const data = await response.json();
      
      if (data && data.content && Array.isArray(data.content)) {
        setOrders(data.content);
        setTotalElements(data.totalElements);
        
        // If we have a selected order, try to refresh it from the data list
        if (selectedOrder) {
          const updated = data.content.find((o: Order) => o.id === selectedOrder.id);
          if (updated) setSelectedOrder(updated);
        } else if (data.content.length > 0) {
          setSelectedOrder(data.content[0]);
        }
      } else {
        console.error('API did not return a valid Page object:', data);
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

  const handleApproveOrder = async (orderId: number) => {
    try {
      const response = await apiFetch(`http://${window.location.hostname}:8080/api/orders/${orderId}/status`, {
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
      const response = await apiFetch(`http://${window.location.hostname}:8080/api/orders/${orderId}/status`, {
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
      const response = await apiFetch(`http://${window.location.hostname}:8080/api/orders/${orderId}/cancel`, {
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
    // Check if product already in list
    const existing = editingItems.findIndex(item => item.productId === product.id);
    if (existing !== -1) {
      updateItemQuantity(existing, 1);
    } else {
      setEditingItems([...editingItems, {
        productId: product.id,
        productName: product.name,
        price: product.price,
        quantity: 1
      }]);
    }
    setEditSearchQuery('');
  };

  const editTotal = useMemo(() => {
    return editingItems.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  }, [editingItems]);

  const saveOrderEdits = async () => {
    if (!selectedOrder) return;
    setIsUpdatingOrder(true);
    try {
      const response = await apiFetch(`http://${window.location.hostname}:8080/api/orders/${selectedOrder.id}`, {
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
      const response = await apiFetch(`http://${window.location.hostname}:8080/api/orders/${selectedOrder.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...selectedOrder,
          orderNumber: newOrderNumber
        })
      });

      if (response.ok) {
        fetchOrders(); // This will refresh the whole list and the selected order
        setShowQRMenu(false);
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
    return allProducts.filter(p => 
      p.name.toLowerCase().includes(editSearchQuery.toLowerCase()) ||
      p.category.toLowerCase().includes(editSearchQuery.toLowerCase())
    ).slice(0, 5); // Limit results
  }, [allProducts, editSearchQuery]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchOrders();
  };

  const getStatusColor = (status: string) => {
    switch (status.toUpperCase()) {
      case 'COMPLETED': return 'bg-emerald-50 text-emerald-600 border-emerald-100';
      case 'PAID': return 'bg-indigo-50 text-indigo-600 border-indigo-100';
      case 'PENDING': return 'bg-amber-50 text-amber-600 border-amber-100';
      case 'CANCEL_PENDING': return 'bg-orange-50 text-orange-600 border-orange-200 animate-pulse';
      case 'CANCELLED': return 'bg-rose-50 text-rose-600 border-rose-100';
      default: return 'bg-slate-50 text-slate-600 border-slate-100';
    }
  };

  return (
    <div className="order-workspace flex flex-col h-[calc(100vh-64px)] bg-[#f8fafc] overflow-hidden">
      {/* Top Filter Bar */}
      <div className="bg-white border-b border-slate-200 px-4 py-2.5 sticky top-0 z-10 shadow-xs shrink-0">
        <form onSubmit={handleSearchSubmit} className="flex flex-wrap items-center gap-2 max-w-[1800px] mx-auto">
          {/* Date Picker */}
          <div className="flex items-center bg-slate-50 border border-slate-200 rounded-lg px-2.5 h-8 gap-1.5 focus-within:border-indigo-400 focus-within:ring-1 focus-within:ring-indigo-400 transition-all">
            <Calendar size={14} className="text-slate-400 shrink-0" />
            <input 
              type="date" 
              className="bg-transparent border-none text-xs font-medium text-slate-700 outline-none w-28 sm:w-auto" 
              aria-label="From date" value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
            <span className="text-slate-300 text-xs">–</span>
            <input 
              type="date" 
              className="bg-transparent border-none text-xs font-medium text-slate-700 outline-none w-28 sm:w-auto" 
              aria-label="To date" value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
            />
          </div>

          {/* Status Select */}
          <div className="flex items-center bg-slate-50 border border-slate-200 rounded-lg px-2.5 h-8 gap-1.5 min-w-[115px]">
            <Filter size={13} className="text-slate-400 shrink-0" />
            <select 
              className="bg-transparent border-none text-xs font-medium text-slate-700 outline-none w-full cursor-pointer"
              aria-label="Order status" value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="">All statuses</option>
              <option value="PAID">Paid</option>
              <option value="COMPLETED">Completed</option>
              <option value="PENDING">Pending</option>
              <option value="CANCEL_PENDING">Cancel Pending</option>
              <option value="CANCELLED">Cancelled</option>
            </select>
          </div>

          {/* Payment Type */}
          <div className="flex items-center bg-slate-50 border border-slate-200 rounded-lg px-2.5 h-8 gap-1.5 min-w-[115px]">
            <CreditCard size={13} className="text-slate-400 shrink-0" />
            <select 
              className="bg-transparent border-none text-xs font-medium text-slate-700 outline-none w-full cursor-pointer"
              aria-label="Payment type" value={paymentFilter}
              onChange={(e) => setPaymentFilter(e.target.value)}
            >
              <option value="">Payment</option>
              <option value="UPI">UPI Payment</option>
              <option value="RAZORPAY">Razorpay</option>
              <option value="CREDIT">Credit</option>
              <option value="CASH">Cash</option>
            </select>
          </div>

          {/* Search Box */}
          <div className="flex-1 min-w-[180px] flex items-center bg-slate-50 border border-slate-200 rounded-lg px-2.5 h-8 gap-2 focus-within:bg-white focus-within:border-indigo-400 focus-within:ring-1 focus-within:ring-indigo-400 transition-all">
            <Search size={14} className="text-slate-400 shrink-0" />
            <input 
              type="text" 
              placeholder="Search Order ID, Customer, Mobile..." 
              className="bg-transparent border-none text-xs w-full outline-none text-slate-700 placeholder:text-slate-400"
              aria-label="Search orders" value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <button 
            type="submit"
            title="Filter orders by date and criteria"
            className="bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg px-3.5 h-8 text-xs font-semibold transition-all shadow-xs flex items-center gap-1.5 active:scale-95 shrink-0"
          >
            Apply
          </button>
          
          <button 
            type="button"
            onClick={() => {
              setSearchQuery('');
              setStatusFilter('');
              setPaymentFilter('');
              setStartDate(format(new Date(), 'yyyy-MM-dd'));
              setEndDate(format(new Date(), 'yyyy-MM-dd'));
            }}
            className="text-slate-500 hover:bg-slate-100 h-8 w-8 flex items-center justify-center rounded-lg transition-colors border border-slate-200 shrink-0"
            title="Clear Filters"
          >
            <RefreshCw size={14} />
          </button>
        </form>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 overflow-hidden flex flex-col lg:flex-row max-w-[1800px] mx-auto w-full p-2.5 sm:p-3 gap-3 min-h-0">
        {/* Left Column: Compact Orders List */}
        <div className="w-full lg:w-[320px] xl:w-[340px] shrink-0 flex flex-col h-[260px] sm:h-[300px] lg:h-full bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden min-h-0">
          <div className="px-3 py-2 border-b border-slate-100 flex items-center justify-between bg-slate-50/70 shrink-0">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Live Orders</span>
            <span className="text-[11px] font-semibold text-slate-400">{totalElements} total</span>
          </div>
          <div className="flex-1 overflow-y-auto p-2 flex flex-col gap-1.5 custom-scrollbar min-h-0">
          {loading ? (
            <div className="flex items-center justify-center p-8 text-slate-400 gap-2 text-xs">
              <RefreshCw className="animate-spin" size={16} />
              <span>Loading orders...</span>
            </div>
          ) : orders.length === 0 ? (
            <div className="p-8 text-center">
              <ShoppingBag size={32} className="mx-auto text-slate-200 mb-2" />
              <h3 className="text-slate-600 font-semibold text-xs mb-0.5">No orders found</h3>
              <p className="text-slate-400 text-[11px]">Try adjusting your filters</p>
            </div>
          ) : (
            orders.map((order) => (
              <div 
                key={order.id}
                onClick={() => setSelectedOrder(order)}
                className={`group relative bg-white border rounded-lg px-3 py-2.5 cursor-pointer transition-all hover:bg-slate-50/70 ${
                  selectedOrder?.id === order.id 
                    ? 'border-indigo-600 bg-indigo-50/30 ring-1 ring-indigo-600/20' 
                    : 'border-slate-200 hover:border-indigo-300'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-sm font-extrabold text-slate-900 tracking-tight">#{order.displayOrderId}</span>
                    <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold tracking-wide uppercase border ${getStatusColor(order.status)}`}>
                      {order.status}
                    </span>
                  </div>
                  <span className="text-sm font-extrabold text-slate-900 shrink-0">₹{order.totalAmount.toFixed(2)}</span>
                </div>

                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <div className="flex items-center gap-1.5 min-w-0 text-slate-600">
                    <span className="font-semibold truncate max-w-[120px]">{order.user?.name || 'Walk-in'}</span>
                    <span className="text-slate-300">·</span>
                    <span className="text-slate-400 text-[10px] shrink-0">{format(new Date(order.createdAt), 'HH:mm')}</span>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="px-1.5 py-0.5 bg-slate-100 text-slate-600 rounded text-[9px] font-bold uppercase">
                      {order.paymentMethod}
                    </span>
                    {order.orderType === 'GUEST_ORDER' || order.user?.membership?.toLowerCase().includes('guest') ? (
                      <span className="px-1.5 py-0.5 bg-amber-500 text-white rounded text-[9px] font-bold uppercase">GUEST</span>
                    ) : null}
                  </div>
                </div>
                
                {selectedOrder?.id === order.id && (
                  <div className="absolute left-0 top-1 bottom-1 w-0.5 bg-indigo-600 rounded-r" />
                )}
              </div>
            ))
          )}
          </div>
          
          <div className="border-t border-slate-100 p-2 bg-white shrink-0">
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
        </div>

        {/* Right Column: Order Details */}
        <div key={selectedOrder?.id} className="order-focus flex-1 bg-white border border-slate-200 rounded-xl flex flex-col shadow-xs overflow-hidden relative min-w-0 min-h-0">
          {selectedOrder ? (
            <>
              {/* Order Detail Header */}
              <div className="px-4 py-3 border-b border-slate-100 flex flex-wrap sm:flex-nowrap justify-between items-center gap-2 bg-white sticky top-0 z-10 shrink-0">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="bg-indigo-900 p-2 rounded-lg text-white shrink-0">
                    <ShoppingBag size={16} />
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-base font-extrabold text-slate-900 tracking-tight uppercase truncate">
                       Order #{selectedOrder.displayOrderId}
                    </h2>
                    <p className="text-[10px] text-slate-400 font-semibold tracking-wider uppercase truncate">Session: {selectedOrder.orderNumber}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2.5 shrink-0">
                  <div className="text-right">
                     <div className="text-[9px] text-slate-400 font-bold uppercase tracking-wider leading-none mb-0.5">Created</div>
                     <div className="text-xs font-semibold text-slate-700">{format(new Date(selectedOrder.createdAt), 'HH:mm:ss')}</div>
                  </div>
                  <div className={`px-2.5 py-1 rounded-md text-[10px] font-extrabold uppercase border ${getStatusColor(selectedOrder.status)}`}>
                     {selectedOrder.status}
                  </div>
                </div>
              </div>

              {/* Tabs Container */}
              <div className="px-4 bg-white border-b border-slate-100 flex gap-5 overflow-x-auto custom-scrollbar shrink-0">
                {(['Orders', 'Customer Details'] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setActiveDetailTab(tab)}
                    className={`py-2.5 text-[11px] font-bold uppercase tracking-wider relative transition-colors whitespace-nowrap cursor-pointer ${
                      activeDetailTab === tab ? 'text-[#0e3266]' : 'text-slate-400 hover:text-slate-600'
                    }`}
                  >
                    {tab}
                    {activeDetailTab === tab && <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#0e3266]" />}
                  </button>
                ))}
              </div>

              {/* Content Scroll Area */}
              <div className="flex-1 overflow-y-auto p-4 custom-scrollbar min-h-0">
                {activeDetailTab === 'Customer Details' ? (
                  <div className="space-y-4">
                    <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50/70 flex items-center gap-4">
                      <div className="w-12 h-12 rounded-2xl bg-[#0e3266] text-white font-black text-lg flex items-center justify-center shrink-0">
                        {selectedOrder.user?.name?.charAt(0).toUpperCase() || 'W'}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="text-base font-black text-slate-900">
                            {selectedOrder.user?.name || 'Walk-in Customer'}
                          </h3>
                          <span className="px-2 py-0.5 bg-amber-100 text-amber-800 rounded-full font-bold text-[10px] uppercase">
                            {selectedOrder.user?.membership ||
                              (selectedOrder.orderType === 'GUEST_ORDER' ? 'Guest Visitor' : 'Campus Member')}
                          </span>
                        </div>
                        <p className="text-xs font-semibold text-slate-500 mt-0.5">
                          {selectedOrder.user?.mobileNumber || 'No Contact Provided'}
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="p-3.5 rounded-xl border border-slate-200 bg-white">
                        <div className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">Customer ID</div>
                        <div className="text-sm font-black text-slate-800 mt-1">
                          {(selectedOrder.user as { id?: number } | undefined)?.id
                            ? `#${String((selectedOrder.user as { id?: number }).id).padStart(4, '0')}`
                            : 'N/A'}
                        </div>
                      </div>
                      <div className="p-3.5 rounded-xl border border-slate-200 bg-white">
                        <div className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">Mobile Number</div>
                        <div className="text-sm font-black text-slate-800 mt-1">
                          {selectedOrder.user?.mobileNumber || 'Not available'}
                        </div>
                      </div>
                      <div className="p-3.5 rounded-xl border border-slate-200 bg-white">
                        <div className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">Order Type</div>
                        <div className="text-sm font-black text-slate-800 mt-1">
                          {selectedOrder.orderType ? selectedOrder.orderType.replace(/_/g, ' ') : 'Standard Order'}
                        </div>
                      </div>
                      <div className="p-3.5 rounded-xl border border-slate-200 bg-white">
                        <div className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">Order Total</div>
                        <div className="text-sm font-black text-[#0e3266] mt-1">
                          ₹{selectedOrder.totalAmount.toLocaleString()}
                        </div>
                      </div>
                    </div>
                  </div>
                ) : (
                <>
                <div className="grid grid-cols-1 xl:grid-cols-2 gap-3 mb-4">
                   <div className="p-3 rounded-xl border border-slate-100 bg-slate-50/70 flex items-center gap-3">
                      <div className="w-9 h-9 bg-white rounded-lg border border-slate-100 flex items-center justify-center text-slate-400 shrink-0">
                         <User size={16} />
                      </div>
                      <div className="min-w-0">
                         <div className="text-[10px] text-slate-400 uppercase font-bold tracking-wider mb-0.5 flex items-center gap-1.5 flex-wrap">
                           Customer
                           {(selectedOrder.orderType === 'GUEST_ORDER' || selectedOrder.user?.membership?.toLowerCase().includes('guest')) && (
                             <span className="px-1.5 py-0.5 bg-amber-100 text-amber-800 rounded font-bold text-[9px] tracking-normal">GUEST</span>
                           )}
                         </div>
                         <div className="text-sm font-bold text-slate-800 leading-tight truncate">{selectedOrder.user?.name || 'Walk-in Customer'}</div>
                         <div className="text-[11px] font-medium text-slate-400 truncate">{selectedOrder.user?.mobileNumber || 'No Contact'}</div>
                      </div>
                   </div>
                   <div className="p-3 rounded-xl border border-slate-100 bg-slate-50/70 flex items-center justify-between gap-2 relative">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-9 h-9 bg-white rounded-lg border border-slate-100 flex items-center justify-center text-indigo-500 shrink-0">
                           <CreditCard size={16} />
                        </div>
                        <div className="min-w-0">
                           <div className="text-[10px] text-slate-400 uppercase font-bold tracking-wider mb-0.5">Payment</div>
                           <div className="text-sm font-bold text-slate-800 leading-tight truncate">{selectedOrder.paymentMethod.toUpperCase()}</div>
                           <div className="text-[11px] font-medium text-indigo-500 truncate">Sync ID: {selectedOrder.orderNumber.split('-')[1] || '000'}</div>
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-1.5 shrink-0">
                        {selectedOrder.status.toUpperCase() !== 'COMPLETED' && selectedOrder.status.toUpperCase() !== 'DELIVERED' && (
                          <button 
                            onClick={handleEditOrder}
                            className="p-1.5 bg-white rounded-lg border border-slate-200 text-indigo-500 hover:border-indigo-400 transition-all active:scale-95 cursor-pointer"
                            title="Edit Order"
                          >
                            <Edit2 size={14} />
                          </button>
                        )}
                        <div className="relative action-menu-container">
                          <button 
                            onClick={() => setShowActionMenu(!showActionMenu)}
                            className={`p-1.5 rounded-lg border transition-all ${showActionMenu ? 'bg-slate-900 text-white' : 'bg-white border-slate-200 text-slate-400 hover:border-slate-400'}`}
                          >
                            <MoreVertical size={14} />
                          </button>
                          {showActionMenu && (
                            <div className="absolute right-0 top-full mt-1.5 w-44 bg-white border border-slate-200 rounded-xl shadow-xl z-30 overflow-hidden py-1 animate-in fade-in zoom-in duration-150">
                              <button 
                                onClick={() => handleMarkUndelivered(selectedOrder.id)}
                                className="w-full text-left px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 flex items-center gap-2.5 transition-colors"
                              >
                                <RotateCcw size={13} className="text-amber-500" /> Mark Undelivered
                              </button>
                              {selectedOrder.status.toUpperCase() !== 'CANCELLED' && selectedOrder.status.toUpperCase() !== 'COMPLETED' && (
                                <button 
                                  onClick={() => handleCancelOrder(selectedOrder.id)}
                                  className="w-full text-left px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 flex items-center gap-2.5 transition-colors cursor-pointer"
                                >
                                  <XIcon size={13} className="text-rose-600" /> {selectedOrder.status.toUpperCase() === 'CANCEL_PENDING' ? 'Approve Cancel' : 'Cancel Order'}
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                   </div>
                </div>

                <div>
                  <div className="flex justify-between items-center border-b border-slate-100 pb-1.5 mb-1">
                    <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Items ({selectedOrder.items.length})</h3>
                    <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Amount</h3>
                  </div>
                  
                  <div className="divide-y divide-slate-100">
                    {selectedOrder.items.map((item, idx) => (
                      <div key={idx} className="py-2 flex justify-between items-center group hover:bg-slate-50/70 transition-colors rounded px-1.5 -mx-1.5">
                        <div className="flex items-center gap-2.5 min-w-0">
                           <div className="w-7 h-7 bg-slate-100 rounded-md flex items-center justify-center text-slate-500 font-bold text-[10px] uppercase shrink-0">
                             {item.productName.substring(0, 2)}
                           </div>
                           <div className="min-w-0">
                              <div className="font-semibold text-slate-800 text-xs truncate">{item.productName}</div>
                              <div className="text-[10px] text-slate-400 font-medium">{item.quantity} × ₹{item.price}</div>
                           </div>
                        </div>
                        <div className="text-xs font-bold text-slate-900 shrink-0 pl-2">
                          ₹{(item.price * item.quantity).toLocaleString()}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
                </>
                )}
              </div>

              {/* Bottom Summary Panel */}
              <div className="bg-[#001828] px-4 py-3 text-white relative mt-auto shrink-0">
                <div className="flex flex-wrap items-center justify-between gap-3 relative z-10">
                   <div className="flex items-center gap-4 flex-wrap">
                      <div>
                        <div className="text-[9px] text-indigo-300 uppercase font-bold tracking-wider">Items</div>
                        <div className="text-sm font-extrabold">{selectedOrder.items.length}</div>
                      </div>
                   </div>

                   <div className="flex items-center gap-4 ml-auto">
                      <div className="text-right">
                        <div className="text-[9px] text-indigo-300 uppercase font-bold tracking-wider">Grand Total</div>
                        <div className="text-xl font-black text-emerald-400 leading-none">₹{selectedOrder.totalAmount.toLocaleString()}</div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button 
                          onClick={() => handlePrintQR()}
                          className="bg-white/10 border border-white/20 text-white px-3 py-2 rounded-lg font-bold text-[11px] uppercase tracking-wider hover:bg-white/20 transition-all active:scale-[0.98] flex items-center gap-1.5"
                        >
                          <Printer size={13} /> Print
                        </button>
                        <button 
                          onClick={() => handleApproveOrder(selectedOrder.id)}
                          disabled={selectedOrder.status.toUpperCase() === 'COMPLETED'}
                          className={`px-4 py-2 rounded-lg font-bold text-[11px] uppercase tracking-wider transition-all active:scale-[0.98] ${
                            selectedOrder.status.toUpperCase() === 'COMPLETED'
                              ? 'bg-emerald-500/70 text-white cursor-not-allowed'
                              : 'bg-emerald-500 hover:bg-emerald-600 text-white shadow-sm'
                          }`}
                        >
                          {selectedOrder.status.toUpperCase() === 'COMPLETED' ? 'Completed' : 'Approve & Release'}
                        </button>
                      </div>
                   </div>
                </div>
              </div>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-slate-400">
              <div className="bg-slate-50 p-4 rounded-full mb-3">
                <ShoppingBag size={32} className="text-slate-200" />
              </div>
              <h3 className="text-slate-600 font-bold text-sm mb-1">Select an order to view details</h3>
              <p className="max-w-xs mx-auto text-xs">Pick an order from the list to see items, payment info, and actions.</p>
            </div>
          )}
        </div>
      </div>

      {/* Edit Order Modal */}
      {isEditModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[100] flex items-center justify-center p-2.5 sm:p-4 animate-in fade-in duration-300">
          <div className="bg-white rounded-3xl w-full max-w-4xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden border border-slate-200">
            {/* Modal Header */}
            <div className="px-5 sm:px-8 py-4 sm:py-6 border-b border-slate-100 flex justify-between items-center bg-white sticky top-0 z-10 shrink-0">
              <div className="flex items-center gap-3 sm:gap-4">
                <div className="bg-indigo-600 p-2 sm:p-2.5 rounded-xl text-white shrink-0">
                  <ShoppingBag size={22} />
                </div>
                <div>
                  <h2 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight">Edit Order Items</h2>
                  <p className="text-xs text-slate-400 font-bold uppercase tracking-wider">Order #{selectedOrder?.displayOrderId}</p>
                </div>
              </div>
              <button 
                onClick={() => setIsEditModalOpen(false)}
                className="text-slate-400 hover:bg-slate-100 p-2 rounded-xl transition-all hover:rotate-90"
              >
                <XIcon size={22} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto md:overflow-hidden flex flex-col md:flex-row min-h-0">
              {/* Left Column: Line Items */}
              <div className="flex-1 overflow-y-auto p-4 sm:p-6 custom-scrollbar border-b md:border-b-0 md:border-r border-slate-100 min-h-0">
                <div className="flex justify-between items-center mb-4 sm:mb-6">
                  <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Current Items</h3>
                  <span className="text-[10px] font-black bg-indigo-50 text-indigo-600 px-2.5 py-1 rounded-full uppercase tracking-widest">{editingItems.length} Total</span>
                </div>
                
                <div className="space-y-2.5 sm:space-y-3">
                  {editingItems.length === 0 ? (
                    <div className="text-center py-12 bg-slate-50 rounded-2xl border-2 border-dashed border-slate-200">
                       <ShoppingBag className="mx-auto text-slate-300 mb-2" size={32} />
                       <p className="text-sm font-bold text-slate-400">No items in this order</p>
                    </div>
                  ) : (
                    editingItems.map((item, idx) => (
                      <div key={idx} className="flex items-center justify-between p-3 sm:p-4 bg-white border border-slate-100 rounded-2xl group hover:border-indigo-200 hover:shadow-md transition-all gap-2">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-9 h-9 sm:w-10 sm:h-10 bg-slate-50 rounded-lg flex items-center justify-center font-black text-slate-400 text-xs uppercase border border-slate-100 group-hover:bg-indigo-600 group-hover:text-white group-hover:border-indigo-600 transition-colors shrink-0">
                            {item.productName.substring(0, 2)}
                          </div>
                          <div className="min-w-0">
                            <div className="font-bold text-slate-800 text-xs sm:text-sm truncate">{item.productName}</div>
                            <div className="text-[10px] font-black text-indigo-400 uppercase">₹{item.price} each</div>
                          </div>
                        </div>
                        
                        <div className="flex items-center gap-3 sm:gap-6 shrink-0">
                          <div className="flex items-center bg-slate-50 rounded-xl p-0.5 sm:p-1 border border-slate-100">
                            <button 
                              onClick={() => updateItemQuantity(idx, -1)}
                              className="p-1 sm:p-1.5 hover:bg-white hover:text-rose-500 rounded-lg transition-all active:scale-90"
                            >
                              <Minus size={13} />
                            </button>
                            <span className="w-8 sm:w-10 text-center text-xs sm:text-sm font-black text-slate-700">{item.quantity}</span>
                            <button 
                              onClick={() => updateItemQuantity(idx, 1)}
                              className="p-1 sm:p-1.5 hover:bg-white hover:text-emerald-500 rounded-lg transition-all active:scale-90"
                            >
                              <Plus size={13} />
                            </button>
                          </div>
                          <div className="text-right min-w-[70px] sm:min-w-[80px]">
                            <div className="text-xs sm:text-sm font-black text-slate-900 leading-none mb-1">₹{(item.price * item.quantity).toFixed(2)}</div>
                            <button 
                              onClick={() => removeItem(idx)}
                              className="text-[10px] font-black text-rose-400 hover:text-rose-600 uppercase tracking-widest transition-colors flex items-center gap-1 active:scale-95"
                            >
                              <Trash2 size={10} /> Delete
                            </button>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Right Column: Search Items to Add */}
              <div className="w-full md:w-[320px] lg:w-[360px] bg-slate-50/50 p-4 sm:p-6 flex flex-col shrink-0">
                <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-3">Add Items</h3>
                <div className="relative mb-4">
                   <div className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
                     <Plus size={16} />
                   </div>
                   <input 
                     type="text"
                     placeholder="Search food items..."
                     className="w-full bg-white border border-slate-200 rounded-xl py-2 pl-9 pr-3 text-xs sm:text-sm font-medium outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all shadow-sm"
                     value={editSearchQuery}
                     onChange={(e) => setEditSearchQuery(e.target.value)}
                   />
                </div>

                <div className="flex-1 space-y-2 overflow-y-auto custom-scrollbar max-h-[220px] md:max-h-none min-h-[140px]">
                  {filteredProducts.length > 0 ? (
                    filteredProducts.map(product => (
                      <button 
                        key={product.id}
                        onClick={() => addProductToOrder(product)}
                        className="w-full text-left p-2.5 sm:p-3 bg-white border border-slate-100 rounded-xl hover:border-indigo-400 hover:shadow-md transition-all group flex justify-between items-center animate-in slide-in-from-right-4 duration-300"
                      >
                        <div className="min-w-0 pr-2">
                          <div className="font-bold text-slate-800 text-xs sm:text-sm group-hover:text-indigo-600 transition-colors truncate">{product.name}</div>
                          <div className="text-[9px] sm:text-[10px] font-black text-slate-400 uppercase tracking-widest">{product.category}</div>
                        </div>
                        <div className="font-black text-emerald-600 text-xs shrink-0">₹{product.price}</div>
                      </button>
                    ))
                  ) : editSearchQuery ? (
                    <div className="text-center py-6 text-slate-400 italic text-xs">No items matching your search</div>
                  ) : (
                    <div className="text-center py-6 flex flex-col items-center gap-2">
                       <div className="bg-white p-2.5 rounded-2xl shadow-sm text-slate-200">
                         <Search size={20} />
                       </div>
                       <p className="text-xs font-bold text-slate-400 max-w-[150px] mx-auto">Start typing to add items to the order</p>
                    </div>
                  )}
                </div>

                <div className="mt-4 sm:mt-6 pt-4 border-t border-slate-200">
                   <div className="flex justify-between items-center mb-3">
                      <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">New Order Total</span>
                      <span className="text-xl sm:text-2xl font-black text-emerald-600 tracking-tighter">₹{editTotal.toFixed(2)}</span>
                   </div>
                   <button 
                    onClick={saveOrderEdits}
                    disabled={isUpdatingOrder || editingItems.length === 0}
                    className={`w-full py-3 sm:py-3.5 rounded-2xl text-xs font-black uppercase tracking-[0.15em] sm:tracking-[0.2em] shadow-xl transition-all active:scale-[0.98] flex items-center justify-center gap-2 ${
                      isUpdatingOrder || editingItems.length === 0
                        ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                        : 'bg-[#001828] text-white hover:bg-[#2d1b66] shadow-indigo-100'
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

      <style>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 5px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: #e2e8f0;
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: #cbd5e1;
        }
        .action-menu-container .animate-in {
          transform-origin: top right;
        }

        @media print {
          /* Hide everything except the order detail container */
          body * {
            visibility: hidden;
          }
          .flex-1.bg-white.border.border-slate-200.rounded-2xl, 
          .flex-1.bg-white.border.border-slate-200.rounded-2xl * {
            visibility: visible;
          }
          .flex-1.bg-white.border.border-slate-200.rounded-2xl {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
            border: none !important;
            box-shadow: none !important;
          }
          /* Hide buttons and tabs in print */
          button, 
          .px-6.bg-white.border-b.border-slate-50.flex.gap-8,
          .action-menu-container {
            display: none !important;
          }
          /* Optimize for receipt layout */
          .p-8 {
            padding: 20px !important;
          }
        }
      `}</style>
    </div>
  );
};

export default Orders;
