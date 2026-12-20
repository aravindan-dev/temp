import { apiFetch } from '../api';
import { useState, useEffect } from 'react';
import { useReducedMotion, motion } from 'framer-motion';
import { 
  ShoppingBag, 
  TrendingUp, 
  Users, 
  Clock,
  ArrowUpRight,
  Package,
  DollarSign,
  BarChart3
} from 'lucide-react';
import { 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  BarChart,
  Bar
} from 'recharts';

// Removed static data

const StatCard = ({
  title,
  value,
  sub,
  icon: Icon,
  iconBg,
  iconColor,
  primary = false,
}: {
  title: string;
  value: string | number;
  sub: string;
  icon: typeof DollarSign;
  iconBg: string;
  iconColor: string;
  primary?: boolean;
}) => (
  <div
    className={`admin-panel p-5 ${
      primary ? '!bg-[#123f84] !border-transparent text-white' : ''
    }`}
  >
    <div className="flex items-center gap-2.5 text-sm font-semibold">
      <span
        className={`w-[34px] h-[34px] rounded-[11px] grid place-items-center shrink-0 ${
          primary ? 'bg-white/15 text-white' : `${iconBg} ${iconColor}`
        }`}
      >
        <Icon size={18} />
      </span>
      <span className={primary ? 'text-white' : 'text-[#152238]'}>{title}</span>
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

const VendorDashboard = () => {
  const reduceMotion = useReducedMotion();
  const [data, setData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setIsLoading(true);
        const response = await apiFetch('/api/dashboard/procurement');
        if (response.ok) {
          const result = await response.json();
          setData(result);
        }
      } catch (error) {
        console.error('Error fetching procurement data:', error);
      } finally {
        setIsLoading(false);
      }
    };
    fetchData();
  }, []);

  if (isLoading || !data) {
    return (
      <div className="py-24 flex items-center justify-center">
        <div className="text-[#164ca2] font-semibold text-sm">Loading vendor dashboard…</div>
      </div>
    );
  }

  const { stats, trends, topVendors } = data;

  return (
    <div className="space-y-5">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-[clamp(22px,2vw,28px)] font-bold text-[#152238] tracking-[-0.036em]">
            Vendor dashboard
          </h1>
          <p className="text-[#586780] text-[13px] mt-0.5">
            Monitoring procurement, supplier health, and order cycles.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="px-3.5 h-10 bg-white border border-[#dce3ec] rounded-[10px] text-[13px] font-semibold text-[#152238] inline-flex items-center gap-2">
            <Clock size={15} className="text-[#586780]" /> Last 30 Days
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <StatCard
          title="Total procurement"
          value={`₹${stats.totalProcurement.toLocaleString('en-IN')}`}
          sub="All vendor bills"
          icon={DollarSign}
          iconBg="bg-[#eaf2ff]"
          iconColor="text-[#2165ce]"
          primary
        />
        <StatCard
          title="Active vendors"
          value={stats.activeVendors}
          sub="Registered suppliers"
          icon={Users}
          iconBg="bg-[#def7ef]"
          iconColor="text-[#087661]"
        />
        <StatCard
          title="Pending POs"
          value={stats.pendingPOs.toString().padStart(2, '0')}
          sub="Awaiting fulfillment"
          icon={Package}
          iconBg="bg-[#fff0db]"
          iconColor="text-[#b15114]"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="admin-panel p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-[17px] font-bold text-[#152238] tracking-[-0.03em] flex items-center gap-2">
              <BarChart3 size={18} className="text-[#164ca2]" />
              Purchase trends
            </h3>
          </div>
          <div className="h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trends} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="vendorSalesInk" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#347bee" stopOpacity={0.28} />
                    <stop offset="100%" stopColor="#347bee" stopOpacity={0.015} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 4" vertical={false} stroke="#dce3ee" />
                <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fill: '#596780', fontSize: 11 }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fill: '#596780', fontSize: 11 }} width={52} />
                <Tooltip formatter={(v) => [`₹${Number(v).toLocaleString('en-IN')}`, 'Purchases']} />
                <Area
                  isAnimationActive={!reduceMotion}
                  animationDuration={560}
                  type="monotone"
                  dataKey="purchases"
                  stroke="#2462cc"
                  strokeWidth={3}
                  fillOpacity={1}
                  fill="url(#vendorSalesInk)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="admin-panel p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-[17px] font-bold text-[#152238] tracking-[-0.03em] flex items-center gap-2">
              <ShoppingBag size={18} className="text-[#164ca2]" />
              Orders by volume
            </h3>
          </div>
          <div className="h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={trends} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 4" vertical={false} stroke="#dce3ee" />
                <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fill: '#596780', fontSize: 11 }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fill: '#596780', fontSize: 11 }} width={36} />
                <Tooltip formatter={(v) => [Number(v), 'Orders']} />
                <Bar
                  isAnimationActive={!reduceMotion}
                  animationDuration={560}
                  dataKey="orders"
                  fill="#2462cc"
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="admin-panel p-5 overflow-hidden">
        <h3 className="text-[17px] font-bold text-[#152238] tracking-[-0.03em] mb-4">
          Top performing vendors
        </h3>
        <div className="space-y-2.5">
          {topVendors.length > 0 ? (
            topVendors.map((v: any, i: number) => (
              <div
                key={i}
                className="flex items-center justify-between p-3.5 bg-[#f8fafc] border border-[#ebeff5] rounded-xl hover:bg-[#f4f8ff] transition-colors"
              >
                <div className="flex items-center gap-3.5">
                  <div className="w-10 h-10 rounded-[11px] bg-[#eaf2ff] text-[#164ca2] flex items-center justify-center font-bold text-sm">
                    {v.name.charAt(0)}
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-[#152238]">{v.name}</p>
                    <p className="text-xs text-[#586780]">{v.orders} orders this month</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-sm font-bold text-[#152238] tabular-nums">
                    ₹{v.volume.toLocaleString('en-IN')}
                  </p>
                </div>
              </div>
            ))
          ) : (
            <div className="text-center py-8 text-[#586780] text-sm">
              No vendor performance data available for this period.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default VendorDashboard;
