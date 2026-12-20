import { useState, useEffect } from 'react';
import {
  Users,
  Plus,
  Phone,
  Clock,
  Monitor,
  CheckCircle2,
  X,
  Trash2,
  UserCheck,
  RefreshCw
} from 'lucide-react';
import { apiFetch } from '../api';

interface Worker {
  id: number;
  name: string;
  role: string;
  counter: string;
  shift: string;
  mobile: string;
  onDuty: boolean;
  ordersCount?: number;
  salesTotal?: number;
}

const Workers = () => {
  const [workers, setWorkers] = useState<Worker[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [activeOperator, setActiveOperator] = useState(
    () => sessionStorage.getItem('counterUserName') || 'Krishna'
  );
  const [form, setForm] = useState({
    name: '',
    role: 'Counter Cashier',
    counter: 'Main Counter 1',
    shift: 'Morning (7AM–2PM)',
    mobile: '',
  });

  const fetchWorkers = async () => {
    setLoading(true);
    try {
      const res = await apiFetch('/api/workers');
      if (res.ok) {
        const data = await res.json();
        setWorkers(Array.isArray(data) ? data : []);
      }
    } catch (err) {
      console.error('Failed to load workers:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWorkers();
  }, []);

  const handleToggleDuty = async (worker: Worker) => {
    await apiFetch(`/api/workers/${worker.id}`, {
      method: 'PUT',
      body: JSON.stringify({ ...worker, onDuty: !worker.onDuty }),
    });
    fetchWorkers();
  };

  const handleDelete = async (id: number) => {
    await apiFetch(`/api/workers/${id}`, { method: 'DELETE' });
    fetchWorkers();
  };

  const handleAddWorker = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    await apiFetch('/api/workers', {
      method: 'POST',
      body: JSON.stringify({ ...form, onDuty: true }),
    });
    setForm({
      name: '',
      role: 'Counter Cashier',
      counter: 'Main Counter 1',
      shift: 'Morning (7AM–2PM)',
      mobile: '',
    });
    setShowAddModal(false);
    fetchWorkers();
  };

  const handleSwitchCashier = (name: string) => {
    sessionStorage.setItem('counterUserName', name);
    setActiveOperator(name);
  };

  const onDutyCount = workers.filter((w) => w.onDuty).length;

  return (
    <div className="h-[calc(100vh-64px)] overflow-y-auto p-6 space-y-5 bg-[#f5f7fa]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#152238] tracking-tight">Counter Workers &amp; Shifts</h1>
          <p className="text-xs text-[#586780]">
            Manage counter cashiers, parcel desk staff, active shift operator &amp; daily bill counts
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <span className="px-3 py-1.5 rounded-xl bg-white border border-[#dce3ec] text-xs font-semibold text-[#152238]">
            On Duty: <strong className="text-emerald-700">{onDutyCount}</strong> / {workers.length}
          </span>
          <button
            type="button"
            onClick={fetchWorkers}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#164ca2] hover:bg-[#0f3d85] text-white text-xs font-bold cursor-pointer"
          >
            <RefreshCw size={14} />
            Refresh
          </button>
          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#164ca2] hover:bg-[#0f3d85] text-white text-xs font-bold cursor-pointer"
          >
            <Plus size={14} />
            Add Worker
          </button>
        </div>
      </div>

      {loading ? (
        <div className="py-16 text-center text-xs text-[#586780]">Loading counter workers…</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {workers.map((w) => {
            const isCurrent = activeOperator.toLowerCase() === w.name.toLowerCase();
            return (
              <div
                key={w.id}
                className={`bg-white rounded-2xl border p-4 space-y-3.5 transition-all ${
                  isCurrent ? 'border-[#164ca2] ring-2 ring-[#164ca2]/12' : 'border-[#e0e6ee]'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-[#eaf1ff] text-[#164ca2] flex items-center justify-center font-extrabold text-sm shrink-0">
                      {w.name.slice(0, 1).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm font-bold text-[#152238] truncate">{w.name}</h3>
                        {isCurrent && (
                          <span className="px-2 py-0.5 rounded-full bg-[#164ca2] text-white text-[10px] font-bold">
                            Active Cashier
                          </span>
                        )}
                      </div>
                      <p className="text-xs font-semibold text-[#164ca2]">{w.role}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleToggleDuty(w)}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold border cursor-pointer ${
                      w.onDuty
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : 'bg-slate-100 text-slate-500 border-slate-200'
                    }`}
                  >
                    {w.onDuty ? 'On Duty' : 'Off Duty'}
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs text-[#586780] bg-[#f8fafc] p-3 rounded-xl border border-[#eef2f7]">
                  <div className="flex items-center gap-1.5 truncate">
                    <Monitor size={13} className="text-[#164ca2] shrink-0" />
                    <span className="truncate">{w.counter}</span>
                  </div>
                  <div className="flex items-center gap-1.5 truncate">
                    <Clock size={13} className="text-[#164ca2] shrink-0" />
                    <span className="truncate">{w.shift}</span>
                  </div>
                  <div className="flex items-center gap-1.5 truncate">
                    <Phone size={13} className="text-[#64748b] shrink-0" />
                    <span>{w.mobile || '—'}</span>
                  </div>
                  <div className="flex items-center gap-1.5 truncate font-semibold text-[#152238]">
                    <UserCheck size={13} className="text-emerald-600 shrink-0" />
                    <span>{w.ordersCount || 0} bills · ₹{(w.salesTotal || 0).toLocaleString('en-IN')}</span>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-1">
                  <button
                    type="button"
                    disabled={isCurrent}
                    onClick={() => handleSwitchCashier(w.name)}
                    className={`flex-1 py-2 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                      isCurrent
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 cursor-default'
                        : 'bg-[#eef4ff] text-[#164ca2] hover:bg-[#164ca2] hover:text-white'
                    }`}
                  >
                    <CheckCircle2 size={13} />
                    {isCurrent ? 'Current Billing Operator' : 'Set as Active Cashier'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(w.id)}
                    className="p-2 rounded-xl text-rose-500 hover:bg-rose-50 cursor-pointer"
                    title="Remove worker"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {showAddModal && (
        <div
          className="fixed inset-0 bg-slate-900/40 z-[100] flex items-center justify-center p-4"
          onClick={() => setShowAddModal(false)}
        >
          <div
            className="bg-white rounded-2xl w-full max-w-md border border-slate-200 shadow-2xl p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Users size={18} className="text-[#164ca2]" />
                <h2 className="text-base font-bold text-[#152238]">Add Counter Worker</h2>
              </div>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleAddWorker} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-[#152238] mb-1">Worker Name *</label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g. Karthik M"
                  className="w-full px-3 py-2 bg-[#f8fafc] border border-[#cbd5e1] rounded-xl font-medium outline-none focus:border-[#164ca2]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#152238] mb-1">Role</label>
                  <select
                    value={form.role}
                    onChange={(e) => setForm({ ...form, role: e.target.value })}
                    className="w-full px-3 py-2 bg-[#f8fafc] border border-[#cbd5e1] rounded-xl font-medium outline-none focus:border-[#164ca2]"
                  >
                    <option>Head Cashier</option>
                    <option>Counter Cashier</option>
                    <option>Parcel &amp; KOT Desk</option>
                    <option>Kitchen Helper</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-[#152238] mb-1">Counter / Desk</label>
                  <input
                    type="text"
                    value={form.counter}
                    onChange={(e) => setForm({ ...form, counter: e.target.value })}
                    className="w-full px-3 py-2 bg-[#f8fafc] border border-[#cbd5e1] rounded-xl font-medium outline-none focus:border-[#164ca2]"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#152238] mb-1">Shift</label>
                  <select
                    value={form.shift}
                    onChange={(e) => setForm({ ...form, shift: e.target.value })}
                    className="w-full px-3 py-2 bg-[#f8fafc] border border-[#cbd5e1] rounded-xl font-medium outline-none focus:border-[#164ca2]"
                  >
                    <option>Morning (7AM–2PM)</option>
                    <option>Afternoon (2PM–8PM)</option>
                    <option>Full Day (7AM–6PM)</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-[#152238] mb-1">Mobile</label>
                  <input
                    type="text"
                    value={form.mobile}
                    onChange={(e) => setForm({ ...form, mobile: e.target.value })}
                    placeholder="98400XXXXX"
                    className="w-full px-3 py-2 bg-[#f8fafc] border border-[#cbd5e1] rounded-xl font-medium outline-none focus:border-[#164ca2]"
                  />
                </div>
              </div>
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-[#164ca2] hover:bg-[#0f3d85] text-white font-bold cursor-pointer"
              >
                Save Worker
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Workers;
