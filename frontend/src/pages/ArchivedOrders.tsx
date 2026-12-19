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
  RefreshCw,
  Archive,
  RotateCcw,
  CheckCircle,
  Clock,
  ArrowLeft
} from 'lucide-react';
import { format, subDays } from 'date-fns';
import { QRCodeCanvas } from 'qrcode.react';
import Pagination from '../components/Pagination';

interface OrderItem {
  id?: number;
  productName: string;
  quantity: number;
  price: number;
  productId: number;
}

interface UserData {
  name: string;
  mobileNumber: string;
}

interface Order {
  id: number;
  orderNumber: string;
  displayOrderId: string;
  totalAmount: number;
  status: string;
  paymentMethod: string;
  createdAt: string;
  user: UserData;
  items: OrderItem[];
}

const ArchivedOrders: React.FC = () => {
  const [orders, setOrders] = useState<Order[]>([]);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [paymentFilter, setPaymentFilter] = useState('');
  
  // Default to showing yesterday's orders in the archive view
  const [startDate, setStartDate] = useState(format(subDays(new Date(), 30), 'yyyy-MM-dd'));
  const [endDate, setEndDate] = useState(format(subDays(new Date(), 1), 'yyyy-MM-dd'));

  // Pagination States
  const [currentPage, setCurrentPage] = useState(0);
  const [pageSize, setPageSize] = useState(20);
  const [totalElements, setTotalElements] = useState(0);

  useEffect(() => {
    fetchArchivedOrders();
  }, [startDate, endDate, statusFilter, paymentFilter, currentPage, pageSize]);

  const fetchArchivedOrders = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.append('archived', 'true'); // Explicitly request archived orders
      if (startDate) params.append('startDate', `${startDate}T00:00:00`);
      if (endDate) params.append('endDate', `${endDate}T23:59:59`);
      if (statusFilter) params.append('status', statusFilter);
      if (paymentFilter) params.append('paymentType', paymentFilter);
      if (searchQuery) params.append('search', searchQuery);
      params.append('page', currentPage.toString());
      params.append('size', pageSize.toString());

      const response = await apiFetch(`http://${window.location.hostname}:8080/api/orders/all?${params.toString()}`);
      const data = await response.json();
      
      if (data && data.content && Array.isArray(data.content)) {
        setOrders(data.content);
        setTotalElements(data.totalElements);
        if (data.content.length > 0) {
          setSelectedOrder(data.content[0]);
        } else {
          setSelectedOrder(null);
        }
      } else {
        setOrders([]);
        setTotalElements(0);
      }
    } catch (error) {
      console.error('Error fetching archived orders:', error);
      setOrders([]);
    } finally {
      setLoading(false);
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchArchivedOrders();
  };

  const getStatusColor = (status: string) => {
    switch (status.toUpperCase()) {
      case 'COMPLETED': return 'bg-emerald-50 text-emerald-600 border-emerald-100';
      case 'PAID': return 'bg-indigo-50 text-indigo-600 border-indigo-100';
      case 'PENDING': return 'bg-amber-50 text-amber-600 border-amber-100';
      case 'CANCELLED': return 'bg-rose-50 text-rose-600 border-rose-100';
      default: return 'bg-slate-50 text-slate-600 border-slate-100';
    }
  };

  return (
    <div className="order-workspace flex flex-col h-[calc(100vh-64px)] bg-[#f8fafc] animate-in fade-in duration-300">
      {/* Top Filter Bar */}
      <div className="bg-white border-b border-slate-200 px-4 py-2.5 sticky top-0 z-10 shadow-xs">
        <form onSubmit={handleSearchSubmit} className="flex flex-wrap items-center gap-2 max-w-[1800px] mx-auto">
          <div className="flex items-center gap-2 mr-2">
             <div className="w-8 h-8 bg-slate-900 rounded-lg flex items-center justify-center text-white shrink-0">
                <Archive size={16} />
             </div>
             <div>
                <h1 className="text-sm font-extrabold text-slate-900 leading-none">Archived Bills</h1>
                <p className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider mt-0.5">History</p>
             </div>
          </div>

          <div className="flex items-center bg-slate-50 border border-slate-200 rounded-lg px-2.5 h-8 gap-1.5 focus-within:border-slate-400 transition-all">
            <Calendar size={14} className="text-slate-400 shrink-0" />
            <input 
              type="date" 
              className="bg-transparent border-none text-xs font-medium text-slate-700 outline-none" 
              aria-label="From date" value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
            <span className="text-slate-300 text-xs">–</span>
            <input 
              type="date" 
              className="bg-transparent border-none text-xs font-medium text-slate-700 outline-none" 
              aria-label="To date" value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
            />
          </div>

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
              <option value="CANCELLED">Cancelled</option>
            </select>
          </div>

          <div className="flex-1 min-w-[180px] flex items-center bg-slate-50 border border-slate-200 rounded-lg px-2.5 h-8 gap-2 focus-within:bg-white focus-within:border-slate-400 transition-all">
            <Search size={14} className="text-slate-400 shrink-0" />
            <input 
              type="text" 
              placeholder="Search history by ID, Name or Mobile..." 
              className="bg-transparent border-none text-xs w-full outline-none text-slate-700 placeholder:text-slate-400"
              aria-label="Search orders" value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <button 
            type="submit"
            className="bg-slate-900 hover:bg-black text-white rounded-lg px-3.5 h-8 text-xs font-semibold transition-all shadow-xs flex items-center gap-1.5 active:scale-95 shrink-0"
          >
            Search
          </button>
        </form>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 overflow-hidden flex flex-col lg:flex-row max-w-[1800px] mx-auto w-full p-2.5 sm:p-3 gap-3 min-h-0">
        {/* Left Column: Compact Archived List */}
        <div className="w-full lg:w-[320px] xl:w-[340px] shrink-0 flex flex-col h-[260px] sm:h-[300px] lg:h-full bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden min-h-0">
          <div className="px-3 py-2 border-b border-slate-100 flex items-center justify-between bg-slate-50/70 shrink-0">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Archived Ledger</span>
            <span className="text-[11px] font-semibold text-slate-400">{totalElements} total</span>
          </div>
          <div className="flex-1 overflow-y-auto p-2 flex flex-col gap-1.5 custom-scrollbar min-h-0">
          {loading ? (
            <div className="flex items-center justify-center p-8 text-slate-400 gap-2 text-xs">
              <RefreshCw className="animate-spin" size={16} />
              <span>Scanning archives...</span>
            </div>
          ) : orders.length === 0 ? (
            <div className="p-8 text-center">
              <Archive size={32} className="mx-auto text-slate-200 mb-2" />
              <h3 className="text-slate-600 font-semibold text-xs mb-0.5">No archived bills recorded</h3>
              <p className="text-slate-400 text-[11px]">Try expanding the date range</p>
            </div>
          ) : (
            orders.map((order) => (
              <div 
                key={order.id}
                onClick={() => setSelectedOrder(order)}
                className={`group relative bg-white border rounded-lg px-3 py-2.5 cursor-pointer transition-all hover:bg-slate-50/70 ${
                  selectedOrder?.id === order.id 
                    ? 'border-slate-900 bg-slate-50 ring-1 ring-slate-900/15' 
                    : 'border-slate-200 hover:border-slate-400'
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

                <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
                  <span className="font-semibold text-slate-700 truncate max-w-[140px]">
                    {order.user?.name || 'Walk-in'}
                  </span>
                  <span className="text-[10px] text-slate-400 font-medium flex items-center gap-1 shrink-0">
                    <Clock size={10} />
                    {format(new Date(order.createdAt), 'dd MMM yyyy')}
                  </span>
                </div>
                
                {selectedOrder?.id === order.id && (
                  <div className="absolute left-0 top-1 bottom-1 w-0.5 bg-slate-900 rounded-r" />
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
              <div className="px-4 py-3 border-b border-slate-100 flex flex-wrap sm:flex-nowrap justify-between items-center gap-2 bg-slate-50/40 sticky top-0 z-10 shrink-0">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="bg-slate-900 p-2 rounded-lg text-white shrink-0">
                    <Archive size={16} />
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-base font-extrabold text-slate-900 tracking-tight uppercase truncate">
                       Archived Receipt #{selectedOrder.displayOrderId}
                    </h2>
                    <p className="text-[10px] text-slate-400 font-semibold tracking-wider uppercase truncate">Security ID: {selectedOrder.orderNumber}</p>
                  </div>
                </div>
                
                <div className="flex items-center gap-2.5 shrink-0">
                   <div className="text-right">
                      <div className="text-[9px] text-slate-400 font-bold uppercase tracking-wider leading-none mb-0.5">Issued</div>
                      <div className="text-xs font-semibold text-slate-700">{format(new Date(selectedOrder.createdAt), 'dd MMM yyyy, HH:mm')}</div>
                   </div>
                   <div className={`px-2.5 py-1 rounded-md text-[10px] font-extrabold uppercase border ${getStatusColor(selectedOrder.status)}`}>
                      {selectedOrder.status}
                   </div>
                </div>
              </div>

              {/* Content Scroll Area */}
              <div className="flex-1 overflow-y-auto p-4 custom-scrollbar min-h-0">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
                   <div className="p-3 rounded-xl border border-slate-100 bg-slate-50/70 flex items-center gap-3">
                      <div className="w-9 h-9 bg-white rounded-lg border border-slate-100 flex items-center justify-center text-slate-400 shrink-0">
                         <User size={16} />
                      </div>
                      <div className="min-w-0">
                         <div className="text-[10px] text-slate-400 uppercase font-bold tracking-wider mb-0.5">Customer</div>
                         <div className="text-sm font-bold text-slate-800 leading-tight truncate">{selectedOrder.user?.name || 'Walk-in Customer'}</div>
                         <div className="text-[11px] font-medium text-slate-400 truncate">{selectedOrder.user?.mobileNumber || 'No Contact'}</div>
                      </div>
                   </div>
                   <div className="p-3 rounded-xl border border-slate-100 bg-slate-50/70 flex items-center gap-3">
                      <div className="w-9 h-9 bg-white rounded-lg border border-slate-100 flex items-center justify-center text-indigo-500 shrink-0">
                         <CreditCard size={16} />
                      </div>
                      <div className="min-w-0">
                         <div className="text-[10px] text-slate-400 uppercase font-bold tracking-wider mb-0.5">Payment Method</div>
                         <div className="text-sm font-bold text-slate-800 leading-tight truncate">{selectedOrder.paymentMethod.toUpperCase()}</div>
                         <div className="text-[11px] font-semibold text-emerald-600 flex items-center gap-1"><CheckCircle size={10} /> Verified Record</div>
                      </div>
                   </div>
                </div>

                <div>
                  <div className="flex justify-between items-center border-b border-slate-100 pb-1.5 mb-1">
                    <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Archived Items ({selectedOrder.items.length})</h3>
                    <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Value</h3>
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
              </div>

              {/* Bottom Totals Summary */}
              <div className="bg-slate-900 px-4 py-3 text-white mt-auto shrink-0">
                <div className="flex flex-wrap items-center justify-between gap-3">
                   <div className="flex gap-5 items-center flex-wrap">
                      <div>
                        <div className="text-[9px] text-slate-400 uppercase font-bold tracking-wider">Items</div>
                        <div className="text-sm font-extrabold">{selectedOrder.items.length}</div>
                      </div>
                      <div>
                        <div className="text-[9px] text-slate-400 uppercase font-bold tracking-wider">Status</div>
                        <div className="text-[10px] font-bold px-2 py-0.5 bg-white/10 rounded-full border border-white/15 inline-flex items-center gap-1 uppercase mt-0.5">
                          <Clock size={10} /> Closed
                        </div>
                      </div>
                   </div>

                   <div className="flex items-center gap-4 ml-auto">
                      <div className="text-right">
                        <div className="text-[9px] text-slate-400 uppercase font-bold tracking-wider">Final Settlement</div>
                        <div className="text-xl font-black text-emerald-400 leading-none">₹{selectedOrder.totalAmount.toLocaleString()}</div>
                      </div>
                      <button 
                        onClick={() => window.print()}
                        className="px-3.5 py-2 bg-white text-slate-900 rounded-lg font-bold text-[11px] uppercase tracking-wider hover:bg-slate-200 transition-all active:scale-[0.98] flex items-center gap-1.5 shadow-sm"
                      >
                        Print Copy <ShoppingBag size={12} />
                      </button>
                   </div>
                </div>
              </div>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-slate-400">
              <div className="bg-slate-50 p-4 rounded-full mb-3">
                <Archive size={32} className="text-slate-200" />
              </div>
              <h3 className="text-slate-600 font-bold text-sm mb-1">Select an archived bill</h3>
              <p className="max-w-xs mx-auto text-xs">Pick an entry from the ledger on the left to inspect its details.</p>
            </div>
          )}
        </div>
      </div>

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

        @media print {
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
          button, 
          .sticky {
            display: none !important;
          }
          .bg-slate-900 {
            background-color: #f1f5f9 !important;
            color: #000 !important;
          }
          .text-emerald-400 {
             color: #059669 !important;
          }
          .text-slate-500 {
             color: #64748b !important;
          }
        }
      `}</style>
    </div>
  );
};

export default ArchivedOrders;
