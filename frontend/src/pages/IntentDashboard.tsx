import { apiFetch } from '../api';
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useReducedMotion, motion } from 'framer-motion';
import { format } from 'date-fns';
import {
   ChevronRight,
   ShoppingBag,
   Package,
   Wallet,
   RefreshCw,
   Clock,
   LayoutGrid,
   FileText,
   Boxes,
   Eye
} from 'lucide-react';
import {
   AreaChart,
   Area,
   XAxis,
   YAxis,
   CartesianGrid,
   Tooltip,
   ResponsiveContainer
} from 'recharts';

interface IntentDashboardProps {
   title: string;
}

const StatCard = ({
  icon: Icon,
  label,
  value,
  sub,
  iconBg,
  iconColor,
  primary = false,
}: {
  icon: typeof Clock;
  label: string;
  value: string | number;
  sub: string;
  iconBg: string;
  iconColor: string;
  primary?: boolean;
}) => (
  <div className={`admin-panel p-5 ${primary ? '!bg-[#123f84] !border-transparent text-white' : ''}`}>
    <div className="flex items-center gap-2.5 text-sm font-semibold">
      <span
        className={`w-[34px] h-[34px] rounded-[11px] grid place-items-center shrink-0 ${
          primary ? 'bg-white/15 text-white' : `${iconBg} ${iconColor}`
        }`}
      >
        <Icon size={18} />
      </span>
      <span className={primary ? 'text-white' : 'text-[#152238]'}>{label}</span>
    </div>
    <strong
      className={`block mt-3 mb-0.5 text-[clamp(24px,2.25vw,34px)] leading-[1.15] tracking-[-0.045em] font-bold tabular-nums ${
        primary ? 'text-white' : 'text-[#152238]'
      }`}
    >
      {value}
    </strong>
    <small className={`text-xs ${primary ? 'text-[#d6e8ff]' : 'text-[#586780]'}`}>{sub}</small>
  </div>
);

interface IntentStats {
   openCount: number;
   openItems: number;
   payableAmount: number;
   unbilledCount: number;
   recentOrders: any[];
   trend: any[];
}

const IntentDashboard: React.FC<IntentDashboardProps> = ({ title }) => {
  const reduceMotion = useReducedMotion();
   const [stats, setStats] = useState<IntentStats | null>(null);
   const [loading, setLoading] = useState(true);
   const [filterTab, setFilterTab] = useState('All');
   const navigate = useNavigate();

   useEffect(() => {
      fetchStats();
   }, [title]);

   const fetchStats = async () => {
      setLoading(true);
      try {
         const response = await apiFetch(`http://${window.location.hostname}:8080/api/purchases/intent/summary`);
         const data = await response.json();
         setStats(data);
      } catch (error) {
         console.error('Error fetching intent stats:', error);
      } finally {
         setLoading(false);
      }
   };

   const chartData = stats?.trend?.map(t => ({
      date: format(new Date(t[0]), 'MMM dd'),
      total: t[1],
   })) || [];

   const statusBreakdown = [
      { label: 'OPEN', value: stats?.openCount || 0 },
      { label: 'CLOSE', value: stats?.recentOrders?.filter(o => o.status === 'CLOSE').length || 0 },
      { label: 'RECEIVED', value: stats?.unbilledCount || 0 }
   ];
   return (
      <div className="space-y-5">
         {/* Top Header & Filter */}
         <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <h1 className="text-[clamp(22px,2vw,28px)] font-bold text-[#152238] tracking-[-0.036em]">
               {title}
            </h1>
            <button className="admin-action" onClick={fetchStats} disabled={loading}>
               <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
               Refresh
            </button>
         </div>

         {/* Stats Grid */}
         <div className="intent-stats grid grid-cols-2 lg:grid-cols-4 gap-4 relative">
            <StatCard
               icon={Clock}
               label="Open"
               value={stats?.openCount || 0}
               sub="Active requisitions"
               iconBg="bg-[#eaf2ff]"
               iconColor="text-[#2165ce]"
               primary
            />
            <StatCard
               icon={Boxes}
               label="Open items"
               value={stats?.openItems || 0}
               sub="Pending line items"
               iconBg="bg-[#def7ef]"
               iconColor="text-[#087661]"
            />
            <StatCard
               icon={Wallet}
               label="Payable amount"
               value={`₹${stats?.payableAmount?.toLocaleString('en-IN') || 0}`}
               sub="Outstanding balance"
               iconBg="bg-[#fff0db]"
               iconColor="text-[#b15114]"
            />
            <StatCard
               icon={FileText}
               label="Unbilled"
               value={stats?.unbilledCount || 0}
               sub="Awaiting billing"
               iconBg="bg-[#eef2ff]"
               iconColor="text-[#4f46e5]"
            />
         </div>

         {/* Main Content Area */}
         <div className="grid grid-cols-12 gap-4">
            {/* Left Column: Chart & Breakdown */}
            <div className="col-span-12 lg:col-span-8 space-y-4">
               <div className="admin-panel p-5 relative overflow-hidden">
                  <div className="flex items-center justify-between mb-4">
                     <h3 className="text-[17px] font-bold text-[#152238] tracking-[-0.03em]">
                        Orders in the last 30 days
                     </h3>
                  </div>
                  <div className="h-[250px]">
                     <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={chartData} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                           <defs>
                              <linearGradient id="intentSalesInk" x1="0" y1="0" x2="0" y2="1">
                                 <stop offset="0%" stopColor="#347bee" stopOpacity={0.28} />
                                 <stop offset="100%" stopColor="#347bee" stopOpacity={0.015} />
                              </linearGradient>
                           </defs>
                           <CartesianGrid strokeDasharray="3 4" vertical={false} stroke="#dce3ee" />
                           <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fill: '#596780', fontSize: 11 }} />
                           <YAxis axisLine={false} tickLine={false} tick={{ fill: '#596780', fontSize: 11 }} width={36} />
                           <Tooltip formatter={(v) => [Number(v), 'Orders']} />
                           <Area
                              isAnimationActive={!reduceMotion}
                              animationDuration={560}
                              type="monotone"
                              dataKey="total"
                              stroke="#2462cc"
                              fill="url(#intentSalesInk)"
                              strokeWidth={3}
                           />
                        </AreaChart>
                     </ResponsiveContainer>
                  </div>
               </div>

               <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="admin-panel p-5">
                     <h3 className="text-[17px] font-bold text-[#152238] tracking-[-0.03em] mb-6">Top items</h3>
                     <div className="flex flex-col items-center justify-center py-8 text-[#586780]">
                        <Package size={36} className="opacity-25 mb-2" />
                        <p className="text-xs font-semibold">No items found</p>
                     </div>
                  </div>
                  <div className="admin-panel p-5">
                     <h3 className="text-[17px] font-bold text-[#152238] tracking-[-0.03em] mb-4">Status breakdown</h3>
                     <div className="space-y-2.5">
                        {statusBreakdown.map(s => (
                           <div key={s.label} className="border-b border-[#ebeff5] last:border-0 pb-2.5 last:pb-0 flex items-center justify-between">
                              <span className="text-xs font-semibold text-[#586780]">{s.label}</span>
                              <span className="text-sm font-bold text-[#152238] tabular-nums">{s.value}</span>
                           </div>
                        ))}
                     </div>
                  </div>
               </div>
            </div>

            {/* Right Column: Recent & Links */}
            <div className="col-span-12 lg:col-span-4 space-y-4">
               <div className="admin-panel p-5 overflow-hidden relative">
                  <div className="flex items-center justify-between mb-4">
                     <h3 className="text-[17px] font-bold text-[#152238] tracking-[-0.03em]">Recent orders</h3>
                     <button onClick={fetchStats} className={`text-[#164ca2] p-1.5 hover:bg-[#eaf2ff] rounded-lg transition-all ${loading ? 'animate-spin' : ''}`}><RefreshCw size={15} /></button>
                  </div>
                  <div className="flex gap-1.5 mb-4 overflow-x-auto pb-1">
                     {['All', 'Open', 'Billed', 'Received', 'Closed'].map((t) => (
                        <button
                           key={t}
                           onClick={() => setFilterTab(t)}
                           className={`whitespace-nowrap px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${filterTab === t ? 'bg-[#164ca2] text-white' : 'bg-[#f5f7fb] text-[#586780] hover:bg-[#eaf1ff] hover:text-[#164ca2]'}`}
                        >
                           {t}
                        </button>
                     ))}
                  </div>
                  <div className="space-y-3">
                     {(() => {
                        const filtered = stats?.recentOrders?.filter(o => {
                           if (filterTab === 'All') return true;
                           if (filterTab === 'Open') return o.status === 'OPEN';
                           if (filterTab === 'Billed') return o.status === 'BILLED';
                           if (filterTab === 'Received') return o.status === 'RECEIVED';
                           if (filterTab === 'Closed') return o.status === 'CLOSE' || o.status === 'CLOSED';
                           return true;
                        }) || [];

                        if (filtered.length === 0) {
                           return <div className="py-12 text-center text-[#94a3b8] text-xs font-bold italic">No {filterTab.toLowerCase()} orders</div>;
                        }

                        return filtered.map(o => (
                           <div key={o.id} className="p-3 bg-[#f8fafc] border border-[#f1f5f9] rounded-xl hover:shadow-md transition-all cursor-pointer group">
                              <div className="flex justify-between items-start mb-1">
                                 <span className="text-[11px] font-black text-[#1e293b]">#{o.purchaseId || o.id}</span>
                                 <span className="text-[11px] font-black text-[#1e293b]">₹{o.amount?.toLocaleString()}</span>
                              </div>
                              <div className="flex justify-between items-end">
                                 <span className="text-[10px] font-semibold text-[#94a3b8]">{o.date ? format(new Date(o.date), 'MMM dd, yyyy HH:mm') : 'N/A'}</span>
                                 <span className={`text-[9px] font-black px-1.5 py-0.5 rounded uppercase ${o.status === 'CLOSE' || o.status === 'CLOSED' ? 'text-rose-600 bg-rose-50' :
                                       o.status === 'OPEN' ? 'text-amber-600 bg-amber-50' :
                                          o.status === 'BILLED' ? 'text-indigo-600 bg-indigo-50' :
                                             'text-emerald-700 bg-emerald-100'
                                    }`}>{o.status}</span>
                              </div>
                           </div>
                        ));
                     })()}
                  </div>
               </div>

               <div className="bg-white p-6 rounded-3xl border border-[#e2e8f0] shadow-sm">
                  <h3 className="text-sm font-black text-[#1e293b] mb-4">Quick Links</h3>
                  <div className="space-y-2">
                     {[
                        { label: 'Inventory', icon: Boxes, path: '/inventory/products' },
                        { label: 'Raw Materials', icon: Package, path: '/inventory/base' },
                        { label: 'Purchase orders', icon: FileText, path: '/purchases/orders' }
                     ].map(l => (
                        <button
                           key={l.label}
                           onClick={() => navigate(l.path)}
                           className="w-full flex items-center justify-between p-3.5 bg-[#f8fafc] border border-[#f1f5f9] rounded-xl hover:bg-gray-50 transition-all group"
                        >
                           <div className="flex items-center gap-3">
                              <div className="p-2 bg-white rounded-lg shadow-sm text-[#94a3b8] group-hover:text-[#003317] transition-colors">
                                 <l.icon size={16} />
                              </div>
                              <span className="text-xs font-bold text-[#64748b]">{l.label}</span>
                           </div>
                           <ChevronRight size={14} className="text-[#cbd5e1] group-hover:text-[#003317] transition-all" />
                        </button>
                     ))}
                  </div>
               </div>
            </div>
         </div>
      </div>
   );
};

export default IntentDashboard;
