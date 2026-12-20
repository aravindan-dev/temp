import React, { useState, useEffect } from 'react';
import {
  Search,
  Calendar,
  CreditCard,
  User,
  ShoppingBag,
  RefreshCw,
  X as XIcon,
  Printer,
  QrCode,
  RotateCcw,
  CheckCircle2
} from 'lucide-react';
import { format } from 'date-fns';
import { QRCodeCanvas } from 'qrcode.react';
import Pagination from '../components/Pagination';
import { apiFetch } from '../api';
import { printThermalBill } from '../utils/printerConfig';

interface OrderItem {
  id?: number;
  productName: string;
  quantity: number;
  price: number;
  productId: number;
}

interface UserData {
  id?: number;
  name: string;
  mobileNumber?: string;
  collegeId?: string;
  accountType?: string;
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
  printedTerminalName?: string | null;
  printedDeviceId?: string | null;
  printedAt?: string | null;
  reprintCount?: number;
  user: UserData;
  items: OrderItem[];
}

const Orders: React.FC = () => {
  const today = format(new Date(), 'yyyy-MM-dd');
  const [orders, setOrders] = useState<Order[]>([]);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [channelTab, setChannelTab] = useState<'ALL' | 'WEBSITE' | 'COUNTER'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [startDate, setStartDate] = useState(today);
  const [endDate, setEndDate] = useState(today);
  const [currentPage, setCurrentPage] = useState(0);
  const [pageSize, setPageSize] = useState(20);
  const [totalElements, setTotalElements] = useState(0);

  useEffect(() => {
    fetchOrders();
  }, [startDate, endDate, currentPage, pageSize]);

  const fetchOrders = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (startDate === today && endDate === today) params.append('archived', 'false');
      if (startDate) params.append('startDate', `${startDate}T00:00:00`);
      if (endDate) params.append('endDate', `${endDate}T23:59:59`);
      if (searchQuery.trim()) params.append('search', searchQuery.trim());
      params.append('page', currentPage.toString());
      params.append('size', pageSize.toString());

      const res = await apiFetch(`/api/orders/all?${params.toString()}`);
      const data = await res.json();
      if (data && Array.isArray(data.content)) {
        setOrders(data.content);
        setTotalElements(data.totalElements);
        if (selectedOrder) {
          const updated = data.content.find((o: Order) => o.id === selectedOrder.id);
          if (updated) setSelectedOrder(updated);
        }
      } else {
        setOrders([]);
        setTotalElements(0);
      }
    } catch (err) {
      console.error('Error fetching counter orders:', err);
      setOrders([]);
    } finally {
      setLoading(false);
    }
  };

  const isCounterOrder = (o: Order) => {
    const pm = (o.paymentMethod || '').toUpperCase();
    return o.orderType === 'COUNTER_ORDER' || pm === 'COD' || pm === 'CASH' || pm === 'CREDIT';
  };

  const visibleOrders = orders.filter((o) => {
    const isCounter = isCounterOrder(o);
    if (channelTab === 'COUNTER') return isCounter;
    if (channelTab === 'WEBSITE') return !isCounter;
    return true;
  });

  const handleMarkCompleted = async (orderId: number) => {
    const res = await apiFetch(`/api/orders/${orderId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status: 'COMPLETED' }),
    });
    if (res.ok) fetchOrders();
  };

  const handleMarkUndelivered = async (orderId: number) => {
    const res = await apiFetch(`/api/orders/${orderId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status: 'PAID' }),
    });
    if (res.ok) fetchOrders();
  };

  const handleMarkCreditPaid = async (orderId: number) => {
    const res = await apiFetch(`/api/orders/${orderId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status: 'COMPLETED', paymentMethod: 'COD' }),
    });
    if (res.ok) fetchOrders();
  };

  const handleReprintBill = async (order: Order) => {
    let nextCount = (order.reprintCount || 0) + 1;
    try {
      const res = await apiFetch(`/api/orders/${order.id}/reprint`, { method: 'POST' });
      if (res.ok) {
        const d = await res.json();
        nextCount = d.reprintCount ?? nextCount;
        fetchOrders();
      }
    } catch {
      // Proceed to print even if audit call fails
    }

    const st = String(order.status || '').toUpperCase();
    const isScanned = st === 'COMPLETED' || st === 'DELIVERED' || Boolean(order.printedTerminalName || order.printedAt);
    const showQr = !isCounterOrder(order) && !isScanned;
    const canvas = showQr ? (document.querySelector('.counter-qr-canvas canvas') as HTMLCanvasElement) : null;
    const qrDataURL = showQr && canvas ? canvas.toDataURL('image/png') : '';
    printThermalBill(order, {
      isReprint: true,
      reprintCount: nextCount,
      qrDataURL,
    });
  };

  const getStatusClass = (status: string) => {
    switch (status.toUpperCase()) {
      case 'COMPLETED':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'PAID':
        return 'bg-blue-50 text-[#164ca2] border-blue-200';
      case 'PENDING':
        return 'bg-amber-50 text-amber-700 border-amber-200';
      case 'CANCELLED':
        return 'bg-rose-50 text-rose-700 border-rose-200';
      default:
        return 'bg-slate-50 text-slate-600 border-slate-200';
    }
  };

  return (
    <div className="h-[calc(100vh-64px)] overflow-y-auto p-6 space-y-4 bg-[#f5f7fa]">
      {/* Header & Channel Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 flex-wrap">
          <h1 className="text-2xl font-bold text-[#152238] tracking-[-0.03em]">Counter Orders & Reprints</h1>
          <span className="px-2.5 py-0.5 rounded-full bg-[#eaf1ff] text-[#164ca2] text-xs font-bold">
            {totalElements} total
          </span>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex p-1 bg-white border border-[#dce3ec] rounded-xl">
            {([
              { id: 'ALL', label: 'All' },
              { id: 'WEBSITE', label: 'Website (Online)' },
              { id: 'COUNTER', label: 'Counter (COD / Credit)' },
            ] as const).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setChannelTab(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  channelTab === tab.id ? 'bg-[#164ca2] text-white' : 'text-[#586780] hover:text-[#152238]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={fetchOrders}
            className="px-3.5 h-9 bg-[#164ca2] hover:bg-[#0f3d85] text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5 shadow-2xs cursor-pointer"
          >
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> Refresh
          </button>
        </div>
      </div>

      {/* Filters */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setCurrentPage(0);
          fetchOrders();
        }}
        className="bg-white border border-[#e0e6ee] rounded-2xl p-3 flex flex-wrap items-center gap-2.5"
      >
        <div className="flex-1 min-w-[220px] flex items-center gap-2 px-3 h-10 bg-[#f8fafc] border border-[#dce3ec] rounded-xl">
          <Search size={15} className="text-[#64748b]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search order #, student/staff name, or mobile..."
            className="bg-transparent border-none outline-none text-xs font-medium w-full"
          />
        </div>
        <div className="flex items-center gap-2 px-3 h-10 bg-white border border-[#dce3ec] rounded-xl">
          <Calendar size={14} className="text-[#64748b]" />
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="text-xs font-semibold outline-none"
          />
          <span className="text-slate-300">–</span>
          <input
            type="date"
            value={endDate}
            min={startDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="text-xs font-semibold outline-none"
          />
        </div>
        <button
          type="submit"
          className="h-10 px-4 rounded-xl bg-[#164ca2] text-white text-xs font-semibold hover:bg-[#0f3d85]"
        >
          Apply
        </button>
      </form>

      {/* Full-Width Orders Table */}
      <div className="bg-white border border-[#e0e6ee] rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[780px]">
            <thead>
              <tr className="bg-[#f8fafc] border-b border-[#e6ebf2] text-[12px] font-semibold text-[#546782]">
                <th className="py-3 px-4">Order ID</th>
                <th className="py-3 px-4">Customer</th>
                <th className="py-3 px-4">Items</th>
                <th className="py-3 px-4">Payment</th>
                <th className="py-3 px-4">Bill-Bot / Reprint</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#eef2f7] text-[13px]">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-16 text-center text-[#586780]">
                    Loading orders…
                  </td>
                </tr>
              ) : visibleOrders.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-16 text-center text-[#586780]">
                    <ShoppingBag size={30} className="mx-auto mb-2 opacity-25" />
                    No orders found for the selected filter.
                  </td>
                </tr>
              ) : (
                visibleOrders.map((order) => (
                  <tr
                    key={order.id}
                    onClick={() => {
                      setSelectedOrder(order);
                      setIsDrawerOpen(true);
                    }}
                    className="hover:bg-[#f5f9ff] cursor-pointer transition-colors"
                  >
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-[#152238]">#{order.displayOrderId}</div>
                      <div className="text-[11px] text-[#64748b]">{order.orderNumber}</div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-[#152238]">{order.user?.name || 'Walk-in'}</div>
                      <div className="text-[11px] text-[#64748b]">
                        {order.user?.collegeId || order.user?.mobileNumber || '—'}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 max-w-[230px]">
                      <div className="font-semibold">{order.items.length} items</div>
                      <div className="text-[11px] text-[#64748b] truncate">
                        {order.items.map((i) => `${i.quantity}× ${i.productName}`).join(', ')}
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[11px] font-bold">
                        {order.paymentMethod}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-[11.5px]">
                      {isCounterOrder(order) ? (
                        <span className="text-[#586780] font-medium">Counter Bill</span>
                      ) : order.printedTerminalName ? (
                        <span className="text-emerald-700 font-semibold">{order.printedTerminalName}</span>
                      ) : (
                        <span className="text-slate-400">Pending scan</span>
                      )}
                      {(order.reprintCount || 0) > 0 && (
                        <span className="ml-1.5 px-1.5 py-0.5 rounded bg-amber-50 text-amber-700 text-[10px] font-bold">
                          Reprint ×{order.reprintCount}
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${getStatusClass(order.status)}`}>
                        {order.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right font-bold tabular-nums">
                      ₹{order.totalAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <div className="border-t border-[#eef2f7] p-2.5">
          <Pagination
            currentPage={currentPage}
            pageSize={pageSize}
            totalElements={totalElements}
            onPageChange={setCurrentPage}
            onPageSizeChange={(s) => {
              setPageSize(s);
              setCurrentPage(0);
            }}
          />
        </div>
      </div>

      {/* Order Details & Reprint Drawer */}
      {isDrawerOpen && selectedOrder && (
        <div
          className="fixed inset-0 z-[90] bg-slate-900/25 flex justify-end"
          onClick={() => setIsDrawerOpen(false)}
        >
          <aside
            className="w-full max-w-[460px] bg-white h-full border-l border-[#e0e6ee] shadow-2xl flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {!isCounterOrder(selectedOrder) && (
              <div className="counter-qr-canvas hidden">
                <QRCodeCanvas value={selectedOrder.orderNumber} size={240} />
              </div>
            )}

            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h2 className="text-base font-bold text-[#152238]">Order #{selectedOrder.displayOrderId}</h2>
                  <span className={`px-2 py-0.5 rounded-full text-[10.5px] font-bold border ${getStatusClass(selectedOrder.status)}`}>
                    {selectedOrder.status}
                  </span>
                </div>
                <p className="text-[11px] text-[#586780] mt-0.5">
                  {selectedOrder.orderNumber} · {format(new Date(selectedOrder.createdAt), 'dd MMM yyyy, hh:mm a')}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsDrawerOpen(false)}
                className="p-2 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <XIcon size={18} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-4 bg-[#f8fafc]">
              <div className="p-4 rounded-2xl bg-white border border-slate-200 space-y-2">
                <div className="text-[11px] font-bold uppercase text-slate-400 flex items-center gap-1.5">
                  <User size={13} className="text-[#164ca2]" /> Customer
                </div>
                <div className="text-sm font-bold text-[#152238]">{selectedOrder.user?.name || 'Walk-in'}</div>
                <div className="text-xs text-[#586780]">
                  {selectedOrder.user?.collegeId || 'No ID'} · {selectedOrder.user?.mobileNumber || 'No mobile'}
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-white border border-slate-200 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase text-slate-400 flex items-center gap-1.5">
                    <QrCode size={13} className="text-[#164ca2]" />{' '}
                    {isCounterOrder(selectedOrder) ? 'Counter Billing & Reprint' : 'Bill-Bot & Reprint Status'}
                  </span>
                  {(selectedOrder.reprintCount || 0) > 0 && (
                    <span className="text-[11px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full">
                      Reprinted ×{selectedOrder.reprintCount}
                    </span>
                  )}
                </div>
                {isCounterOrder(selectedOrder) ? (
                  <div className="bg-[#f8fafc] p-3 rounded-xl border border-slate-200 text-xs text-[#586780]">
                    <div className="font-bold text-[#152238]">Direct Counter Order</div>
                    <div className="mt-0.5">No Bill-Bot QR is generated for counter orders. Use Reprint Bill below if a duplicate receipt is needed.</div>
                  </div>
                ) : (
                  (() => {
                    const st = String(selectedOrder.status || '').toUpperCase();
                    const isScanned =
                      st === 'COMPLETED' ||
                      st === 'DELIVERED' ||
                      Boolean(selectedOrder.printedTerminalName || selectedOrder.printedAt);
                    return (
                      <div className="flex items-center gap-3.5 bg-[#f8fafc] p-3 rounded-xl border border-slate-200">
                        <div className="relative bg-white p-1.5 rounded-lg border border-slate-200 shrink-0">
                          <div className={isScanned ? 'opacity-20 grayscale pointer-events-none select-none' : ''}>
                            <QRCodeCanvas value={selectedOrder.orderNumber} size={68} />
                          </div>
                          {isScanned && (
                            <span className="absolute inset-0 flex items-center justify-center text-[9.5px] font-extrabold uppercase text-rose-700 bg-white/75 rounded-lg text-center px-1">
                              QR Disabled
                            </span>
                          )}
                        </div>
                        <div className="text-xs space-y-1 min-w-0">
                          <div className="font-bold text-[#152238]">
                            {isScanned
                              ? `Scanned at ${selectedOrder.printedTerminalName || 'Counter / Bill-Bot'} — QR Disabled`
                              : 'Pending Bill-Bot scan'}
                          </div>
                          {selectedOrder.printedAt && (
                            <div className="text-[#586780]">
                              At {format(new Date(selectedOrder.printedAt), 'hh:mm a')}
                            </div>
                          )}
                          {isScanned && (
                            <button
                              type="button"
                              onClick={() => handleMarkUndelivered(selectedOrder.id)}
                              className="inline-flex items-center gap-1 text-[#164ca2] font-semibold hover:underline pt-0.5 cursor-pointer"
                            >
                              <RotateCcw size={12} /> Re-enable QR for Bill-Bot scan
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })()
                )}
              </div>

              <div className="p-4 rounded-2xl bg-white border border-slate-200 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase text-slate-400 flex items-center gap-1.5">
                    <CreditCard size={13} className="text-[#164ca2]" /> Payment & Items
                  </span>
                  <span className="text-xs font-bold text-[#164ca2]">{selectedOrder.paymentMethod}</span>
                </div>
                <div className="divide-y divide-slate-100">
                  {selectedOrder.items.map((item, idx) => (
                    <div key={idx} className="py-2 flex justify-between text-xs">
                      <span>
                        <b className="text-[#152238]">{item.productName}</b>{' '}
                        <span className="text-[#586780]">({item.quantity} × ₹{item.price})</span>
                      </span>
                      <span className="font-bold text-[#152238]">₹{(item.price * item.quantity).toFixed(2)}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="p-4 bg-white border-t border-slate-200 space-y-2.5">
              <div className="flex items-center justify-between text-sm">
                <span className="text-[#586780] font-semibold">Grand total</span>
                <span className="text-xl font-extrabold text-[#152238]">
                  ₹{selectedOrder.totalAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                </span>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => handleReprintBill(selectedOrder)}
                  className="flex-1 py-2.5 rounded-xl border border-[#dce3ec] bg-[#f8fafc] hover:bg-slate-100 text-xs font-semibold text-[#152238] inline-flex items-center justify-center gap-1.5"
                >
                  <Printer size={14} /> Reprint Bill
                </button>
                {selectedOrder.paymentMethod.toUpperCase() === 'CREDIT' ? (
                  <button
                    type="button"
                    onClick={() => handleMarkCreditPaid(selectedOrder.id)}
                    className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5"
                  >
                    <CheckCircle2 size={14} /> Mark Credit Paid
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={selectedOrder.status.toUpperCase() === 'COMPLETED'}
                    onClick={() => handleMarkCompleted(selectedOrder.id)}
                    className="flex-1 py-2.5 rounded-xl bg-[#164ca2] hover:bg-[#0f3d85] text-white text-xs font-semibold disabled:opacity-50"
                  >
                    {selectedOrder.status.toUpperCase() === 'COMPLETED' ? 'Completed' : 'Approve & Release'}
                  </button>
                )}
              </div>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
};

export default Orders;
