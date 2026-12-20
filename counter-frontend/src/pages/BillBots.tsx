import { useState, useEffect } from 'react';
import {
  Activity,
  Monitor,
  MapPin,
  Smartphone,
  QrCode,
  Clock,
  RefreshCw,
  Search
} from 'lucide-react';
import { format } from 'date-fns';
import { apiFetch } from '../api';

interface Terminal {
  id: number;
  name: string;
  location: string;
  paired: boolean;
  blocked: boolean;
  deviceId: string | null;
  lastHeartbeatAt?: string | null;
}

interface ScanHistoryOrder {
  id: number;
  orderNumber: string;
  displayOrderId: string;
  totalAmount: number;
  paymentMethod: string;
  status: string;
  printedAt?: string | null;
  createdAt?: string;
  user?: {
    name?: string;
    collegeId?: string | null;
    mobileNumber?: string | null;
  };
  items?: Array<{ productName: string; quantity: number }>;
}

const BillBots = () => {
  const [terminals, setTerminals] = useState<Terminal[]>([]);
  const [selectedTerminal, setSelectedTerminal] = useState<Terminal | null>(null);
  const [scanHistory, setScanHistory] = useState<ScanHistoryOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  const fetchTerminals = async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const res = await apiFetch('/api/terminals');
      if (res.ok) {
        const data: Terminal[] = await res.json();
        setTerminals(data);
        setSelectedTerminal((prev) => {
          if (prev) return data.find((t) => t.id === prev.id) || data[0] || null;
          return data[0] || null;
        });
      }
    } catch (err) {
      console.error('Failed to fetch Bill-Bots:', err);
    } finally {
      if (!silent) setLoading(false);
    }
  };

  const fetchScanHistory = async (terminalId: number) => {
    setHistoryLoading(true);
    try {
      const res = await apiFetch(`/api/terminals/${terminalId}/scan-history`);
      if (res.ok) {
        const data = await res.json();
        setScanHistory(Array.isArray(data?.scans) ? data.scans : []);
      } else {
        setScanHistory([]);
      }
    } catch (err) {
      console.error('Failed to fetch scan history:', err);
      setScanHistory([]);
    } finally {
      setHistoryLoading(false);
    }
  };

  useEffect(() => {
    fetchTerminals();
    const poll = setInterval(() => fetchTerminals(true), 10000);
    const tick = setInterval(() => setNowMs(Date.now()), 1000);
    return () => {
      clearInterval(poll);
      clearInterval(tick);
    };
  }, []);

  useEffect(() => {
    if (selectedTerminal?.id) {
      fetchScanHistory(selectedTerminal.id);
    }
  }, [selectedTerminal?.id]);

  const getHeartbeatInfo = (t: Terminal) => {
    if (!t.paired) {
      return {
        label: 'Unpaired',
        ago: 'Not linked',
        badgeCls: 'bg-slate-100 text-slate-600 border-slate-200',
        dotCls: 'bg-slate-400',
      };
    }
    if (t.blocked) {
      return {
        label: 'Blocked',
        ago: 'Disabled',
        badgeCls: 'bg-rose-50 text-rose-700 border-rose-200',
        dotCls: 'bg-rose-500',
      };
    }
    if (!t.lastHeartbeatAt) {
      return {
        label: 'No Heartbeat',
        ago: 'Waiting for ping',
        badgeCls: 'bg-amber-50 text-amber-700 border-amber-200',
        dotCls: 'bg-amber-400',
      };
    }
    const diffSec = Math.max(0, Math.floor((nowMs - Date.parse(t.lastHeartbeatAt)) / 1000));
    const ago =
      diffSec < 60
        ? `${diffSec}s ago`
        : diffSec < 3600
        ? `${Math.floor(diffSec / 60)}m ago`
        : `${Math.floor(diffSec / 3600)}h ago`;

    if (diffSec <= 45) {
      return {
        label: 'Live',
        ago,
        badgeCls: 'bg-emerald-50 text-emerald-700 border-emerald-200',
        dotCls: 'bg-emerald-500 animate-pulse',
      };
    }
    if (diffSec <= 180) {
      return {
        label: 'Stale',
        ago,
        badgeCls: 'bg-amber-50 text-amber-700 border-amber-200',
        dotCls: 'bg-amber-500',
      };
    }
    return {
      label: 'Offline',
      ago,
      badgeCls: 'bg-rose-50 text-rose-700 border-rose-200',
      dotCls: 'bg-rose-500',
    };
  };

  const filteredScans = scanHistory.filter((s) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      String(s.displayOrderId || '').toLowerCase().includes(q) ||
      String(s.orderNumber || '').toLowerCase().includes(q) ||
      String(s.user?.name || '').toLowerCase().includes(q) ||
      String(s.user?.collegeId || '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="h-[calc(100vh-64px)] overflow-y-auto p-6 space-y-5 bg-[#f5f7fa]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#152238] tracking-tight">Bill-Bot Live Monitor</h1>
          <p className="text-xs text-[#586780]">
            Real-time terminal heartbeat &amp; scanned QR code history
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            fetchTerminals();
            if (selectedTerminal?.id) fetchScanHistory(selectedTerminal.id);
          }}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#164ca2] hover:bg-[#0f3d85] text-white text-xs font-bold shadow-2xs cursor-pointer"
        >
          <RefreshCw size={14} />
          Refresh
        </button>
      </div>

      {/* Terminal Cards */}
      {loading ? (
        <div className="py-12 text-center text-xs text-[#586780]">Loading Bill-Bot terminals…</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {terminals.map((t) => {
            const hb = getHeartbeatInfo(t);
            const active = selectedTerminal?.id === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setSelectedTerminal(t)}
                className={`text-left p-4 rounded-2xl border transition-all cursor-pointer ${
                  active
                    ? 'bg-[#f6f9ff] border-[#164ca2] ring-2 ring-[#164ca2]/15 shadow-sm'
                    : 'bg-white border-[#e2e8f0] hover:border-[#164ca2]/50'
                }`}
              >
                <div className="flex items-start justify-between gap-2 mb-3">
                  <div className="w-9 h-9 rounded-xl bg-[#eaf1ff] text-[#164ca2] flex items-center justify-center shrink-0">
                    <Monitor size={18} />
                  </div>
                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border ${hb.badgeCls}`}
                  >
                    <span className={`w-2 h-2 rounded-full ${hb.dotCls}`} />
                    <Activity size={11} />
                    {hb.label} · {hb.ago}
                  </span>
                </div>
                <div className="text-sm font-bold text-[#152238]">{t.name}</div>
                <div className="flex items-center gap-1 text-xs text-[#586780] mt-0.5">
                  <MapPin size={12} />
                  <span>{t.location}</span>
                </div>
                {t.deviceId && (
                  <div className="mt-2.5 inline-flex items-center gap-1.5 text-[11px] font-mono text-[#475569] bg-[#f8fafc] border border-[#e2e8f0] px-2.5 py-1 rounded-lg">
                    <Smartphone size={11} />
                    <span>{t.deviceId}</span>
                  </div>
                )}
              </button>
            );
          })}
        </div>
      )}

      {/* Selected Terminal QR Scan History */}
      {selectedTerminal && (
        <div className="bg-white rounded-2xl border border-[#e0e6ee] overflow-hidden">
          <div className="px-5 py-4 border-b border-[#eef2f7] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-[#eaf1ff] text-[#164ca2] flex items-center justify-center">
                <QrCode size={16} />
              </div>
              <div>
                <h2 className="text-sm font-bold text-[#152238]">
                  QR Scan History — {selectedTerminal.name}
                </h2>
                <p className="text-[11px] text-[#586780] flex items-center gap-1.5">
                  <Clock size={11} />
                  {selectedTerminal.lastHeartbeatAt
                    ? `Last heartbeat: ${format(new Date(selectedTerminal.lastHeartbeatAt), 'dd MMM yyyy, hh:mm:ss a')}`
                    : 'No heartbeat received yet'}
                </p>
              </div>
            </div>

            <div className="relative w-64">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#64748b]" />
              <input
                type="text"
                placeholder="Search Order # or Student…"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 bg-[#f8fafc] border border-[#dce3ec] rounded-xl text-xs font-medium outline-none focus:bg-white focus:border-[#164ca2]"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[680px]">
              <thead>
                <tr className="bg-[#f8fafc] border-b border-[#e6ebf2] text-[12px] font-semibold text-[#546782]">
                  <th className="py-3 px-4">Order / QR</th>
                  <th className="py-3 px-4">Customer</th>
                  <th className="py-3 px-4">Items</th>
                  <th className="py-3 px-4">Payment</th>
                  <th className="py-3 px-4">Scanned Time</th>
                  <th className="py-3 px-4 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eef2f7] text-[13px]">
                {historyLoading ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-xs text-[#586780]">
                      Loading scan history…
                    </td>
                  </tr>
                ) : filteredScans.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-xs text-[#586780]">
                      No QR scans recorded on this Bill-Bot yet.
                    </td>
                  </tr>
                ) : (
                  filteredScans.map((scan) => (
                    <tr key={scan.id} className="hover:bg-[#f5f9ff]">
                      <td className="py-3 px-4">
                        <div className="font-bold text-[#152238]">#{scan.displayOrderId}</div>
                        <div className="text-[11px] font-mono text-[#64748b]">{scan.orderNumber}</div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-semibold text-[#152238]">{scan.user?.name || 'Customer'}</div>
                        <div className="text-[11px] text-[#64748b]">
                          {scan.user?.collegeId || scan.user?.mobileNumber || '—'}
                        </div>
                      </td>
                      <td className="py-3 px-4 max-w-[240px] text-xs text-[#475569] truncate">
                        {scan.items?.map((i) => `${i.quantity}× ${i.productName}`).join(', ') || '—'}
                      </td>
                      <td className="py-3 px-4">
                        <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[11px] font-bold">
                          {scan.paymentMethod}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-xs text-emerald-700 font-semibold">
                        {scan.printedAt
                          ? format(new Date(scan.printedAt), 'dd MMM, hh:mm:ss a')
                          : scan.createdAt
                          ? format(new Date(scan.createdAt), 'dd MMM, hh:mm a')
                          : 'Scanned'}
                      </td>
                      <td className="py-3 px-4 text-right font-bold tabular-nums text-[#152238]">
                        ₹{Number(scan.totalAmount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default BillBots;
