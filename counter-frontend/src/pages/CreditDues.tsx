import { useState, useEffect, useMemo } from 'react';
import {
  UserCheck,
  Search,
  CheckCircle2,
  RefreshCw,
  Receipt
} from 'lucide-react';
import { format } from 'date-fns';
import { apiFetch } from '../api';

interface CreditOrder {
  id: number;
  displayOrderId: string;
  orderNumber: string;
  totalAmount: number;
  status: string;
  paymentMethod: string;
  createdAt: string;
  user?: {
    id?: number;
    name?: string;
    collegeId?: string | null;
    accountType?: string;
    mobileNumber?: string | null;
  };
  items?: Array<{ productName: string; quantity: number; price: number }>;
}

const CreditDues = () => {
  const [orders, setOrders] = useState<CreditOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [settlingKey, setSettlingKey] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  const fetchCreditOrders = async () => {
    setLoading(true);
    try {
      const res = await apiFetch('/api/orders/all?size=1000');
      if (res.ok) {
        const data = await res.json();
        const rows: CreditOrder[] = Array.isArray(data?.content) ? data.content : [];
        setOrders(
          rows.filter(
            (o) =>
              String(o.paymentMethod || '').toUpperCase() === 'CREDIT' &&
              String(o.status || '').toUpperCase() !== 'CANCELLED'
          )
        );
      }
    } catch (err) {
      console.error('Failed to fetch credit dues:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCreditOrders();
  }, []);

  const customerGroups = useMemo(() => {
    const map = new Map<
      string,
      {
        key: string;
        name: string;
        collegeId?: string | null;
        accountType?: string;
        mobileNumber?: string | null;
        totalDue: number;
        orders: CreditOrder[];
      }
    >();

    orders.forEach((o) => {
      const key = String(o.user?.id || o.user?.collegeId || o.user?.mobileNumber || o.user?.name || 'walkin');
      const existing = map.get(key);
      if (existing) {
        existing.totalDue += Number(o.totalAmount || 0);
        existing.orders.push(o);
      } else {
        map.set(key, {
          key,
          name: o.user?.name || 'Customer',
          collegeId: o.user?.collegeId,
          accountType: o.user?.accountType,
          mobileNumber: o.user?.mobileNumber,
          totalDue: Number(o.totalAmount || 0),
          orders: [o],
        });
      }
    });

    const q = searchQuery.trim().toLowerCase();
    return Array.from(map.values())
      .filter((g) => {
        if (!q) return true;
        return (
          g.name.toLowerCase().includes(q) ||
          String(g.collegeId || '').toLowerCase().includes(q) ||
          String(g.mobileNumber || '').toLowerCase().includes(q)
        );
      })
      .sort((a, b) => b.totalDue - a.totalDue);
  }, [orders, searchQuery]);

  const totalOutstanding = customerGroups.reduce((sum, g) => sum + g.totalDue, 0);

  const settleOrders = async (orderIds: number[], key: string) => {
    setSettlingKey(key);
    try {
      await Promise.all(
        orderIds.map((id) =>
          apiFetch(`/api/orders/${id}/status`, {
            method: 'PATCH',
            body: JSON.stringify({ status: 'COMPLETED', paymentMethod: 'COD' }),
          })
        )
      );
      await fetchCreditOrders();
    } finally {
      setSettlingKey(null);
    }
  };

  return (
    <div className="h-[calc(100vh-64px)] overflow-y-auto p-6 space-y-5 bg-[#f5f7fa]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#152238] tracking-tight">Customer Credit Dues</h1>
          <p className="text-xs text-[#586780]">
            Track and settle unpaid Staff &amp; Student credit balances
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="px-4 py-2 rounded-xl bg-white border border-[#dce3ec] text-xs">
            <span className="text-[#586780] font-semibold mr-2">Total Outstanding:</span>
            <strong className="text-sm font-extrabold text-[#164ca2] tabular-nums">
              ₹{totalOutstanding.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
            </strong>
          </div>
          <button
            type="button"
            onClick={fetchCreditOrders}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#164ca2] hover:bg-[#0f3d85] text-white text-xs font-bold shadow-2xs cursor-pointer"
          >
            <RefreshCw size={14} />
            Refresh
          </button>
        </div>
      </div>

      <div className="relative max-w-sm">
        <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#64748b]" />
        <input
          type="text"
          placeholder="Search student / staff name, ID or mobile…"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full pl-9 pr-3 py-2 bg-white border border-[#dce3ec] rounded-xl text-xs font-medium outline-none focus:border-[#164ca2]"
        />
      </div>

      {loading ? (
        <div className="py-16 text-center text-xs text-[#586780]">Loading credit ledger…</div>
      ) : customerGroups.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#e0e6ee] py-16 text-center text-[#586780]">
          <CheckCircle2 size={36} className="mx-auto mb-2 text-emerald-500 opacity-80" />
          <p className="text-sm font-bold text-[#152238]">No pending credit dues</p>
          <p className="text-xs text-[#64748b] mt-0.5">All staff and student credit bills are settled.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {customerGroups.map((group) => (
            <div
              key={group.key}
              className="bg-white rounded-2xl border border-[#e0e6ee] overflow-hidden flex flex-col"
            >
              <div className="p-4 border-b border-[#eef2f7] flex items-center justify-between gap-3 bg-[#f8fafc]">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-[#eaf1ff] text-[#164ca2] flex items-center justify-center shrink-0">
                    <UserCheck size={18} />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-[#152238] truncate">{group.name}</span>
                      {group.accountType && (
                        <span className="px-2 py-0.5 rounded bg-slate-200/70 text-[10px] font-bold uppercase text-[#475569]">
                          {group.accountType}
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-[#586780] truncate">
                      {group.collegeId || 'No ID'} · {group.mobileNumber || 'No mobile'} · {group.orders.length}{' '}
                      {group.orders.length === 1 ? 'bill' : 'bills'}
                    </div>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <div className="text-[11px] font-semibold text-[#64748b]">Total Due</div>
                  <div className="text-lg font-extrabold text-[#164ca2] tabular-nums">
                    ₹{group.totalDue.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                  </div>
                </div>
              </div>

              <div className="divide-y divide-[#eef2f7] flex-1">
                {group.orders.map((ord) => (
                  <div key={ord.id} className="px-4 py-3 flex items-center justify-between gap-3 text-xs">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 font-bold text-[#152238]">
                        <Receipt size={13} className="text-[#64748b]" />
                        <span>#{ord.displayOrderId}</span>
                        <span className="font-mono font-normal text-[#64748b]">({ord.orderNumber})</span>
                      </div>
                      <div className="text-[11px] text-[#64748b] truncate mt-0.5">
                        {format(new Date(ord.createdAt), 'dd MMM, hh:mm a')} ·{' '}
                        {ord.items?.map((i) => `${i.quantity}× ${i.productName}`).join(', ') || 'Counter order'}
                      </div>
                    </div>
                    <div className="flex items-center gap-2.5 shrink-0">
                      <span className="font-bold text-[#152238] tabular-nums">
                        ₹{Number(ord.totalAmount || 0).toFixed(2)}
                      </span>
                      <button
                        type="button"
                        disabled={settlingKey === `ord-${ord.id}` || settlingKey === group.key}
                        onClick={() => settleOrders([ord.id], `ord-${ord.id}`)}
                        className="px-2.5 py-1 rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-700 font-bold text-[11px] hover:bg-emerald-100 cursor-pointer disabled:opacity-50"
                      >
                        Mark Paid
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="p-3 bg-[#f8fafc] border-t border-[#eef2f7]">
                <button
                  type="button"
                  disabled={settlingKey === group.key}
                  onClick={() =>
                    settleOrders(
                      group.orders.map((o) => o.id),
                      group.key
                    )
                  }
                  className="w-full py-2 rounded-xl bg-[#164ca2] hover:bg-[#0f3d85] text-white text-xs font-bold transition-colors disabled:opacity-50 cursor-pointer"
                >
                  {settlingKey === group.key
                    ? 'Settling…'
                    : `Settle All Dues · ₹${group.totalDue.toLocaleString('en-IN')}`}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default CreditDues;
