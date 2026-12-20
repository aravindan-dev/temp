import { apiFetch } from '../api';
import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { 
  Monitor,
  Plus,
  MapPin,
  ShieldCheck,
  Trash2,
  Pencil,
  Search,
  ExternalLink,
  Info,
  Key,
  Wifi,
  WifiOff,
  LinkIcon,
  Unlink,
  Smartphone,
  Ban,
  Activity,
  History,
  X,
  QrCode,
  Clock
} from 'lucide-react';
import { format } from 'date-fns';
import AddTerminalModal from '../components/AddTerminalModal.tsx';
import PinVerificationModal from '../components/PinVerificationModal.tsx';
import LinkDeviceModal from '../components/LinkDeviceModal.tsx';
import EditTerminalModal from '../components/EditTerminalModal.tsx';
import billBotLogo from '../assets/bill_bot_main_right_logo.png';

interface Terminal {
  id: number;
  name: string;
  location: string;
  apiKey: string;
  paired: boolean;
  blocked: boolean;
  deviceId: string | null;
  pairedAt: string | null;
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

const Terminals = () => {
  const [terminals, setTerminals] = useState<Terminal[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isPinModalOpen, setIsPinModalOpen] = useState(false);
  const [isLinkModalOpen, setIsLinkModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [selectedTerminal, setSelectedTerminal] = useState<Terminal | null>(null);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [historyTerminal, setHistoryTerminal] = useState<Terminal | null>(null);
  const [scanHistory, setScanHistory] = useState<ScanHistoryOrder[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  const fetchTerminals = async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const response = await apiFetch('/api/terminals');
      if (response.ok) {
        const data = await response.json();
        setTerminals(data);
      }
    } catch (error) {
      console.error('Failed to fetch terminals:', error);
    } finally {
      if (!silent) setLoading(false);
    }
  };

  const openScanHistory = async (terminal: Terminal) => {
    setHistoryTerminal(terminal);
    setHistoryLoading(true);
    try {
      const res = await apiFetch(`/api/terminals/${terminal.id}/scan-history`);
      if (res.ok) {
        const data = await res.json();
        setScanHistory(Array.isArray(data?.scans) ? data.scans : []);
      } else {
        setScanHistory([]);
      }
    } catch (err) {
      console.error('Failed to load scan history:', err);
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

  const getHeartbeatInfo = (t: Terminal) => {
    if (!t.paired) {
      return { label: 'Unpaired', ago: 'Not linked', badgeCls: 'bg-slate-100 text-slate-500 border-slate-200', dotCls: 'bg-slate-300' };
    }
    if (t.blocked) {
      return { label: 'Blocked', ago: 'Disabled', badgeCls: 'bg-rose-50 text-rose-700 border-rose-200', dotCls: 'bg-rose-500' };
    }
    if (!t.lastHeartbeatAt) {
      return { label: 'No Heartbeat', ago: 'Waiting for ping', badgeCls: 'bg-amber-50 text-amber-700 border-amber-200', dotCls: 'bg-amber-400' };
    }
    const diffSec = Math.max(0, Math.floor((nowMs - Date.parse(t.lastHeartbeatAt)) / 1000));
    const ago =
      diffSec < 60
        ? `${diffSec}s ago`
        : diffSec < 3600
        ? `${Math.floor(diffSec / 60)}m ago`
        : `${Math.floor(diffSec / 3600)}h ago`;

    if (diffSec <= 45) {
      return { label: 'Live', ago, badgeCls: 'bg-emerald-50 text-emerald-700 border-emerald-200', dotCls: 'bg-emerald-500 animate-pulse' };
    }
    if (diffSec <= 180) {
      return { label: 'Stale', ago, badgeCls: 'bg-amber-50 text-amber-700 border-amber-200', dotCls: 'bg-amber-500' };
    }
    return { label: 'Offline', ago, badgeCls: 'bg-rose-50 text-rose-700 border-rose-200', dotCls: 'bg-rose-500' };
  };

  const handleDelete = async (id: number) => {
    if (window.confirm('Are you sure you want to remove this terminal?')) {
      try {
        const response = await apiFetch(`/api/terminals/${id}`, { method: 'DELETE' });
        if (response.ok) {
          fetchTerminals();
        } else {
          const data = await response.json().catch(() => ({}));
          alert(data.message || `Failed to delete terminal (HTTP ${response.status})`);
        }
      } catch (error) {
        console.error('Failed to delete terminal:', error);
        alert('Network error: Could not delete terminal');
      }
    }
  };

  const handleUnpair = async (id: number) => {
    if (window.confirm('Unpair this device? It will need to be re-paired on next boot.')) {
      try {
        const response = await apiFetch(`/api/terminals/${id}/unpair`, { method: 'POST' });
        if (response.ok) {
          fetchTerminals();
        } else {
          const data = await response.json().catch(() => ({}));
          alert(data.message || `Failed to unpair device (HTTP ${response.status})`);
        }
      } catch (error) {
        console.error('Failed to unpair device:', error);
        alert('Network error: Could not unpair device');
      }
    }
  };

  const handleBlock = async (id: number, currentStatus: boolean) => {
    const action = currentStatus ? 'unblock' : 'block';
    if (window.confirm(`Are you sure you want to ${action} this terminal?`)) {
      try {
        const response = await apiFetch(`/api/terminals/${id}/block`, { method: 'PUT' });
        if (response.ok) {
          fetchTerminals();
        } else {
          const data = await response.json().catch(() => ({}));
          alert(data.message || `Failed to ${action} terminal (HTTP ${response.status})`);
        }
      } catch (error) {
        console.error(`Failed to ${action} terminal:`, error);
        alert(`Network error: Could not ${action} terminal`);
      }
    }
  };

  const pairedCount = terminals.filter(t => t.paired).length;

  const filteredTerminals = terminals.filter(t => {
    const query = (searchQuery || '').toLowerCase();
    return (t.name || '').toLowerCase().includes(query) ||
           (t.location || '').toLowerCase().includes(query);
  });

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8 font-inter">
      {/* Header Section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-3xl font-bold text-[#1e293b]">Physical Terminals</h1>
            <div className="flex items-center gap-2 px-3 py-1 bg-slate-100 rounded-full border border-slate-200">
              <span className="text-xs font-semibold text-slate-600">Billing Partner:</span>
              <img src={billBotLogo} alt="Bill Bot" className="h-8 w-auto inline-block" />
            </div>
          </div>
          <p className="text-[#64748b] mt-1 font-medium">Manage counter devices and device authentication keys</p>
        </div>
        
        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={() => setIsAddModalOpen(true)}
          className="flex items-center justify-center gap-2 bg-[#001828] text-white px-6 py-3.5 rounded-2xl font-bold shadow-lg shadow-[#001828]/20 hover:bg-[#2d1d66] transition-all"
        >
          <Plus size={20} />
          Add Terminal
        </motion.button>
      </div>

      {/* Stats/Info Banner */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-gradient-to-br from-[#001828] to-[#3d2b7a] p-6 rounded-3xl text-white shadow-xl">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-white/10 rounded-2xl">
              <Monitor size={24} />
            </div>
            <div>
              <p className="text-white/60 text-sm font-medium">Registered Devices</p>
              <p className="text-2xl font-bold">{terminals.length}</p>
            </div>
          </div>
        </div>
        
        <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm flex items-center gap-4">
          <div className={`p-3 rounded-2xl ${pairedCount > 0 ? 'bg-green-50 text-green-600' : 'bg-gray-50 text-gray-400'}`}>
            <Wifi size={24} />
          </div>
          <div>
            <p className="text-gray-500 text-sm font-medium">Paired Devices</p>
            <p className="text-xl font-bold text-gray-900">
              {pairedCount} <span className="text-sm font-medium text-gray-400">/ {terminals.length}</span>
            </p>
          </div>
        </div>

        <div className="bg-blue-50 p-6 rounded-3xl flex items-center gap-4 border border-blue-100">
          <Info size={24} className="text-blue-600 shrink-0" />
          <p className="text-sm text-blue-700 font-medium leading-relaxed">
            Power on a device and enter its 6-digit OTP here to pair it with a terminal.
          </p>
        </div>
      </div>

      {/* Search and Filters */}
      <div className="bg-white p-2 rounded-2xl border border-gray-100 shadow-sm flex items-center group focus-within:ring-2 focus-within:ring-[#001828]/10 transition-all">
        <div className="p-3">
          <Search size={20} className="text-gray-400 group-focus-within:text-[#001828] transition-colors" />
        </div>
        <input 
          type="text" 
          placeholder="Search by terminal name or location..." 
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full h-12 bg-transparent outline-none text-sm font-medium text-gray-700 placeholder:text-gray-400"
        />
      </div>

      {/* Grid of Terminals */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1,2,3].map(i => (
            <div key={i} className="h-64 bg-gray-100 rounded-3xl animate-pulse" />
          ))}
        </div>
      ) : filteredTerminals.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredTerminals.map((terminal) => (
            <motion.div
              layout
              key={terminal.id}
              whileHover={{ y: -5 }}
              className="bg-white p-6 rounded-[2.5rem] border border-gray-100 shadow-sm hover:shadow-xl hover:shadow-[#001828]/5 transition-all cursor-pointer group relative overflow-hidden"
            >
              {/* Card Background Pattern */}
              <div className="absolute -right-8 -top-8 text-[#001828]/5 rotate-12 transition-transform group-hover:rotate-0 duration-500 pointer-events-none">
                <Monitor size={140} />
              </div>

              <div className="relative z-10 space-y-4">
                <div className="flex items-start justify-between">
                  <div className={`p-4 rounded-2xl border transition-colors duration-300 ${
                    terminal.paired 
                      ? 'bg-green-50 text-green-600 border-green-200 group-hover:bg-green-600 group-hover:text-white' 
                      : 'bg-gray-50 text-[#001828] border-gray-200 group-hover:bg-[#001828] group-hover:text-white'
                  }`}>
                    <Monitor size={28} />
                  </div>
                  {/* Action buttons — completely separate from card click */}
                  <div className="flex items-center gap-1 relative z-20">
                    {terminal.paired && (
                      <button
                        type="button"
                        onClick={(e) => { e.preventDefault(); e.stopPropagation(); handleBlock(terminal.id, terminal.blocked); }}
                        title={terminal.blocked ? "Unblock terminal" : "Block terminal"}
                        className={`p-2 rounded-xl transition-all ${
                          terminal.blocked
                            ? 'text-red-600 bg-red-50 hover:bg-red-100'
                            : 'text-gray-400 hover:text-red-500 hover:bg-red-50'
                        }`}
                      >
                        <Ban size={16} />
                      </button>
                    )}
                    {terminal.paired && (
                      <button
                        type="button"
                        onClick={(e) => { e.preventDefault(); e.stopPropagation(); handleUnpair(terminal.id); }}
                        title="Unpair device"
                        className="p-2 text-gray-400 hover:text-orange-500 hover:bg-orange-50 rounded-xl transition-all"
                      >
                        <Unlink size={16} />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={(e) => { e.preventDefault(); e.stopPropagation(); setSelectedTerminal(terminal); setIsEditModalOpen(true); }}
                      title="Edit terminal"
                      className="p-2 text-gray-400 hover:text-blue-500 hover:bg-blue-50 rounded-xl transition-all"
                    >
                      <Pencil size={16} />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => { e.preventDefault(); e.stopPropagation(); handleDelete(terminal.id); }}
                      title="Delete terminal"
                      className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-xl transition-all"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                </div>

                {/* Clickable area for viewing API Key (opens PIN modal) */}
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => {
                    setSelectedTerminal(terminal);
                    setIsPinModalOpen(true);
                  }}
                  onKeyDown={(e) => { if (e.key === 'Enter') { setSelectedTerminal(terminal); setIsPinModalOpen(true); }}}
                >
                  <div>
                    <h4 className="text-xl font-bold text-gray-900 group-hover:text-[#001828] transition-colors">{terminal.name}</h4>
                    <div className="flex items-center gap-1.5 text-gray-500 mt-1 font-medium text-sm">
                      <MapPin size={14} />
                      <span>{terminal.location}</span>
                    </div>
                  </div>

                  {/* Live Heartbeat + Device ID */}
                  {(() => {
                    const hb = getHeartbeatInfo(terminal);
                    return (
                      <div className="mt-4 flex flex-wrap items-center gap-2">
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border ${hb.badgeCls}`}>
                          <span className={`w-2 h-2 rounded-full ${hb.dotCls}`} />
                          <Activity size={11} />
                          {hb.label} · {hb.ago}
                        </span>
                        {terminal.paired && terminal.deviceId && (
                          <span className="inline-flex items-center gap-1.5 text-xs text-gray-500 font-mono bg-gray-50 px-2.5 py-1 rounded-lg">
                            <Smartphone size={12} />
                            {terminal.deviceId}
                          </span>
                        )}
                      </div>
                    );
                  })()}

                  <div className="pt-4 flex items-center justify-between gap-2 border-t border-gray-50 mt-4">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        openScanHistory(terminal);
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#eef4ff] text-[#164ca2] hover:bg-[#dfeaff] text-xs font-bold transition-colors"
                    >
                      <History size={13} />
                      <span>QR Scan History</span>
                    </button>
                    
                    {terminal.paired ? (
                      <div className="flex items-center gap-2 text-[#001828] font-bold text-sm">
                        <Key size={16} />
                        <span>View API Key</span>
                        <ExternalLink size={14} />
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedTerminal(terminal);
                          setIsLinkModalOpen(true);
                        }}
                        className="flex items-center gap-2 text-indigo-600 font-bold text-sm hover:text-indigo-700 transition-colors bg-indigo-50 px-3 py-1.5 rounded-xl hover:bg-indigo-100"
                      >
                        <LinkIcon size={14} />
                        <span>Link Device</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center p-20 bg-gray-50/50 rounded-[3rem] border-2 border-dashed border-gray-200">
          <div className="p-6 bg-white rounded-full shadow-sm mb-4">
            <Monitor size={48} className="text-gray-300" />
          </div>
          <p className="text-lg font-bold text-gray-900">No terminals found</p>
          <p className="text-gray-500 max-w-xs text-center mt-1">Start by adding your first counter device terminal to manage device authentication.</p>
          <button 
            onClick={() => setIsAddModalOpen(true)}
            className="mt-6 text-[#001828] font-bold hover:underline underline-offset-4"
          >
            Add your first terminal
          </button>
        </div>
      )}

      {/* Modals */}
      <AddTerminalModal 
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onSuccess={fetchTerminals}
      />

      <PinVerificationModal
        isOpen={isPinModalOpen}
        onClose={() => {
          setIsPinModalOpen(false);
          setSelectedTerminal(null);
        }}
        terminalId={selectedTerminal?.id || null}
        terminalName={selectedTerminal?.name || ''}
      />

      <LinkDeviceModal
        isOpen={isLinkModalOpen}
        onClose={() => {
          setIsLinkModalOpen(false);
          setSelectedTerminal(null);
        }}
        onSuccess={fetchTerminals}
        terminalId={selectedTerminal?.id || null}
        terminalName={selectedTerminal?.name || ''}
      />

      <EditTerminalModal
        isOpen={isEditModalOpen}
        onClose={() => {
          setIsEditModalOpen(false);
          setSelectedTerminal(null);
        }}
        onSuccess={fetchTerminals}
        terminalId={selectedTerminal?.id || null}
        initialName={selectedTerminal?.name || ''}
        initialLocation={selectedTerminal?.location || ''}
      />

      {/* Bill-Bot Live Heartbeat & QR Scan History Drawer */}
      {historyTerminal && (
        <div
          className="fixed inset-0 z-[90] bg-slate-900/30 flex justify-end"
          onClick={() => setHistoryTerminal(null)}
        >
          <aside
            className="w-full max-w-[480px] bg-white h-full border-l border-slate-200 shadow-2xl flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <h2 className="text-base font-bold text-slate-900 truncate">{historyTerminal.name}</h2>
                <p className="text-xs text-slate-500 truncate">
                  {historyTerminal.location} {historyTerminal.deviceId ? `· ${historyTerminal.deviceId}` : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setHistoryTerminal(null)}
                className="p-2 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X size={18} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-4 bg-[#f8fafc]">
              {(() => {
                const hb = getHeartbeatInfo(historyTerminal);
                return (
                  <div className="p-4 rounded-2xl bg-white border border-slate-200 flex items-center justify-between gap-3">
                    <div className="space-y-1">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                        <Activity size={13} className="text-[#164ca2]" /> Live Heartbeat
                      </div>
                      <div className="text-sm font-bold text-slate-900">
                        {hb.label} <span className="text-xs font-medium text-slate-500">({hb.ago})</span>
                      </div>
                      {historyTerminal.lastHeartbeatAt && (
                        <div className="text-[11px] text-slate-500 flex items-center gap-1">
                          <Clock size={11} />
                          Last ping: {format(new Date(historyTerminal.lastHeartbeatAt), 'dd MMM yyyy, hh:mm:ss a')}
                        </div>
                      )}
                    </div>
                    <span className={`px-3 py-1 rounded-full text-xs font-bold border ${hb.badgeCls}`}>
                      {hb.label}
                    </span>
                  </div>
                );
              })()}

              <div className="p-4 rounded-2xl bg-white border border-slate-200 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                    <QrCode size={13} className="text-[#164ca2]" /> Scanned QR History
                  </span>
                  <span className="text-xs font-bold text-[#164ca2] bg-[#eef4ff] px-2.5 py-0.5 rounded-full">
                    {scanHistory.length} scans
                  </span>
                </div>

                {historyLoading ? (
                  <div className="py-10 text-center text-xs text-slate-500">Loading scan history…</div>
                ) : scanHistory.length === 0 ? (
                  <div className="py-10 text-center text-xs text-slate-500">
                    No QR codes have been scanned on this Bill-Bot yet.
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {scanHistory.map((scan) => (
                      <div key={scan.id} className="py-3 flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-slate-900">#{scan.displayOrderId}</span>
                            <span className="text-[11px] font-mono text-slate-500">{scan.orderNumber}</span>
                          </div>
                          <div className="text-xs text-slate-700 font-medium mt-0.5 truncate">
                            {scan.user?.name || 'Customer'}
                            {scan.user?.collegeId ? ` (${scan.user.collegeId})` : ''}
                          </div>
                          {scan.items && scan.items.length > 0 && (
                            <div className="text-[11px] text-slate-400 truncate mt-0.5">
                              {scan.items.map((i) => `${i.quantity}× ${i.productName}`).join(', ')}
                            </div>
                          )}
                        </div>
                        <div className="text-right shrink-0">
                          <div className="text-xs font-extrabold text-slate-900 tabular-nums">
                            ₹{Number(scan.totalAmount || 0).toFixed(2)}
                          </div>
                          <div className="text-[10.5px] font-semibold text-emerald-700">
                            {scan.printedAt
                              ? format(new Date(scan.printedAt), 'hh:mm a')
                              : scan.createdAt
                              ? format(new Date(scan.createdAt), 'hh:mm a')
                              : 'Scanned'}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </aside>
        </div>
      )}

    </div>
  );
};

export default Terminals;
