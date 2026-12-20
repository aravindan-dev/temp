import { apiFetch } from '../api';
import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { ChartColumn, ArrowUpRight, IndianRupee, Receipt, Users, Wallet, RefreshCw, Utensils, CalendarDays, ChevronDown, Check } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { useReducedMotion } from 'framer-motion';
import './Dashboard.css';

interface CustomerBreakdownItem {
  accountType: string;
  label: string;
  customers: number;
  registeredCount?: number;
  orders: number;
  revenue: number;
}

interface Overview {
  stats: { periodRevenue: number; periodStoreRevenue: number; totalSales: number; totalStoreRevenue: number;
    activeOrders: number; dailyCustomers: number; periodExpenses: number; suspendedUserCount: number };
  storeOverview: { name: string; sale: number; orders: number; taxes: number; purchase: number }[];
  hourlySales: { time: string; value: number; student?: number; staff?: number; visitor?: number }[];
  trendingItems: { name: string; category: string; orderCount: number; imageUrl?: string }[];
  customerBreakdown?: CustomerBreakdownItem[];
  insights: (string | { text: string })[];
}

const money = (value: number) => '₹' + Number(value).toLocaleString('en-IN', {maximumFractionDigits: 2});

function rangeFor(timeRange: string, customDates: { from: string; to: string }) {
   const toLocalISOString = (date: Date) => {
      const pad = (num: number) => {
            const norm = Math.floor(Math.abs(num));
            return (norm < 10 ? '0' : '') + norm;
         };
      return date.getFullYear() +
         '-' + pad(date.getMonth() + 1) +
         '-' + pad(date.getDate()) +
         'T' + pad(date.getHours()) +
         ':' + pad(date.getMinutes()) +
         ':' + pad(date.getSeconds()) +
         '.' + pad(date.getMilliseconds());
   };

   const getRangeDates = (range: string) => {
      const now = new Date();
      const start = new Date();
      const end = new Date();

      // Set end to end of today
      end.setHours(23, 59, 59, 999);

      switch (range) {
         case 'Today':
            start.setHours(0, 0, 0, 0);
            break;
         case 'Yesterday':
            start.setDate(now.getDate() - 1);
            start.setHours(0, 0, 0, 0);
            end.setDate(now.getDate() - 1);
            end.setHours(23, 59, 59, 999);
            break;
         case 'Week':
            start.setDate(now.getDate() - 7);
            start.setHours(0, 0, 0, 0);
            break;
         case '30 Days':
            start.setDate(now.getDate() - 30);
            start.setHours(0, 0, 0, 0);
            break;
         case 'Custom':
            if (customDates.from && customDates.to) {
               const from = new Date(customDates.from + 'T00:00:00');
               from.setHours(0, 0, 0, 0);
               const to = new Date(customDates.to + 'T00:00:00');
               to.setHours(23, 59, 59, 999);
               return { from: toLocalISOString(from), to: toLocalISOString(to) };
            }
            return null;
         default:
            start.setHours(0, 0, 0, 0);
      }
      return { from: toLocalISOString(start), to: toLocalISOString(end) };
   };


  return getRangeDates(timeRange);
}

export default function Dashboard() {
  const [store, setStore] = useState(false);
  const [period, setPeriod] = useState('Today');
  const [dates, setDates] = useState({ from: '', to: '' });
  const [data, setData] = useState<Overview | null>(null);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(true);
  const [chartTab, setChartTab] = useState<'sales' | 'segments' | 'payments'>('segments');
  const [refresh, setRefresh] = useState(0);
  const [periodOpen, setPeriodOpen] = useState(false);
  const periodRef = useRef<HTMLDivElement>(null);
  const [posLive, setPosLive] = useState<any | null>(null);
  const [settlingDay, setSettlingDay] = useState(false);

  const loadPosLive = async () => {
    try {
      const res = await apiFetch('/api/pos/live-status');
      if (res.ok) {
        setPosLive(await res.json());
      }
    } catch {
      // Ignore if endpoint unavailable
    }
  };

  useEffect(() => {
    void loadPosLive();
    const t = setInterval(() => void loadPosLive(), 15000);
    return () => clearInterval(t);
  }, [refresh]);

  const handleAdminSettleDay = async () => {
    setSettlingDay(true);
    try {
      await apiFetch('/api/counter/cash-register/settle', {
        method: 'POST',
        body: JSON.stringify({ settledBy: 'Admin' }),
      });
      await loadPosLive();
    } finally {
      setSettlingDay(false);
    }
  };
  const reduced = useReducedMotion();
  const PERIOD_OPTIONS = [
    { value: 'Today', label: 'Today' },
    { value: 'Yesterday', label: 'Yesterday' },
    { value: 'Week', label: 'Last 7 days' },
    { value: '30 Days', label: '30 Days' },
    { value: 'Custom', label: 'Custom' },
  ];
  useEffect(() => {
    if (!periodOpen) return;
    const onOutside = (e: MouseEvent) => {
      if (periodRef.current && !periodRef.current.contains(e.target as Node)) setPeriodOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPeriodOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      window.removeEventListener('keydown', onKey);
    };
  }, [periodOpen]);
  const invalid = period === 'Custom' && (!dates.from || !dates.to || dates.from > dates.to);
  useEffect(() => {
    const range = rangeFor(period, dates);
    if (!range || invalid) return;
    const abort = new AbortController();
    async function load(range: {from: string; to: string}) {
      setBusy(true);
      setFailed(false);
      try {
        const result = await apiFetch('/api/dashboard/stats?' + new URLSearchParams(range), { signal: abort.signal });
        if (!result.ok) throw Error();
        const next = await result.json();
        if (!next.stats) throw Error();
        if (!abort.signal.aborted) setData(next);
      } catch {
        if (!abort.signal.aborted) setFailed(true);
      } finally {
        if (!abort.signal.aborted) setBusy(false);
      }
    }
    void load(range);
    return () => abort.abort();
  }, [period, dates, invalid, refresh]);

  const stats = data?.stats;
  const stalls = data?.storeOverview ?? [];
  const top = data?.trendingItems ?? [];
  const hourly = data?.hourlySales ?? [];
  const breakdown = data?.customerBreakdown ?? [];
  const breakdownTotal = breakdown.reduce((sum, item) => sum + Number(item.revenue || 0), 0);
  const peak = Math.max(0, ...hourly.map(h => h.value));
  const metrics = stats ? [
    [store ? 'Store receipts' : 'Sales', money(store ? stats.periodStoreRevenue : stats.periodRevenue), IndianRupee, store ? 'POS and wallet top-ups' : 'All channels'],
    ['Orders', stats.activeOrders, Receipt, 'All order statuses'],
    ['Customers', stats.dailyCustomers, Users, 'Unique customers'],
    ['Purchases', money(stats.periodExpenses), Wallet, 'In this period']
  ] as const : [];
  const channels = stats ? [
    ['Business sales', stats.periodRevenue, stats.totalSales],
    ['Store receipts', stats.periodStoreRevenue, stats.totalStoreRevenue],
  ] as const : [];

  return <div className="overview">
    <div className="overview-head">
      <div><h1>{store ? 'Store overview' : 'Sales overview'}</h1>
        <div className="overview-switch">
          <button aria-pressed={!store} onClick={() => setStore(false)}>Business</button>
          <button aria-pressed={store} onClick={() => setStore(true)}>Store</button>
        </div>
      </div>
      <div className="overview-controls">
        <button aria-label="Refresh dashboard" disabled={busy && !invalid} onClick={() => setRefresh(i => i+1)}>
          <RefreshCw size={16} className={busy ? 'overview-refresh' : ''}/>
        </button>
        <div className="overview-period" ref={periodRef}>
          <button
            type="button"
            className="overview-period-btn"
            aria-label="Dashboard period"
            aria-haspopup="listbox"
            aria-expanded={periodOpen}
            onClick={() => setPeriodOpen(open => !open)}
          >
            <CalendarDays size={16} />
            <span>{PERIOD_OPTIONS.find(o => o.value === period)?.label ?? period}</span>
            <ChevronDown size={15} className={periodOpen ? 'is-open' : ''} />
          </button>
          {periodOpen && (
            <div className="overview-period-menu" role="listbox" aria-label="Select dashboard period">
              {PERIOD_OPTIONS.map(opt => {
                const selected = period === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    role="option"
                    aria-selected={selected}
                    className={selected ? 'is-selected' : ''}
                    onClick={() => { setPeriod(opt.value); setPeriodOpen(false); }}
                  >
                    <span>{opt.label}</span>
                    {selected && <Check size={15} />}
                  </button>
                );
              })}
            </div>
          )}
        </div>
        <Link to="/reports" className="admin-action"><ChartColumn size={17}/>Reports</Link>
      </div>
    </div>
    {period === 'Custom' && <div className="overview-dates">
      <label>From<input type="date" value={dates.from} onChange={e=>setDates({...dates,from:e.target.value})}/></label>
      <label>To<input type="date" min={dates.from} value={dates.to} onChange={e=>setDates({...dates,to:e.target.value})}/></label>
    </div>}
    {invalid ? <p role="status">Choose a valid start and end date.</p> :
      failed ? <div className="admin-panel overview-info" role="alert">Couldn’t load this period. <button onClick={()=>setRefresh(i=>i+1)}>Try again</button></div> :
      busy || !stats ? <div className="overview-metrics overview-loading" role="status" aria-label="Loading dashboard">
        {[1,2,3,4].map(n=><div key={n} className="admin-panel" />)}</div> :
      <>
      <section aria-label="Key figures" className="overview-metrics" key={period + store + refresh}>
        {metrics.map(([label,value,Icon,sub]) => <div key={label} className="admin-panel">
          <div><span><Icon size={18}/></span>{label}</div>
          <strong>{value}</strong><small>{sub}</small>
        </div>)}
      </section>
      <div className="overview-columns">
        <section className="admin-panel overview-chart">
          <div className="overview-line">
            <h2>{chartTab === 'payments' ? 'Payments' : chartTab === 'segments' ? 'Order value by customer type' : 'Order value'}</h2>
            <div className="overview-switch">
              <button onClick={()=>setChartTab('segments')} aria-pressed={chartTab === 'segments'}>By type</button>
              <button onClick={()=>setChartTab('sales')} aria-pressed={chartTab === 'sales'}>Total</button>
              <button onClick={()=>setChartTab('payments')} aria-pressed={chartTab === 'payments'}>Payments</button>
            </div>
          </div>
          {chartTab === 'payments' ? <div className="overview-bars">
            {channels.map(([label,value,total]) => <div key={label}>
              <div className="overview-line"><b>{label}</b><strong>{money(value)}</strong></div>
              <div className="overview-meter"><i style={{transform:'scaleX(' + (total > 0 ? Math.min(1,value/total) : 0) + ')'}} /></div>
              <small>All time {money(total)}</small>
            </div>)}
            <p>Store receipts include POS sales and wallet top-ups. These totals can overlap.</p>
          </div> : <>
            <div className="overview-line">
              <p>All channels · 2-hour intervals</p>
              {chartTab === 'segments' && (
                <div className="overview-chart-legend">
                  <span><i style={{ background: '#16a34a' }} />Student</span>
                  <span><i style={{ background: '#4f46e5' }} />Staff</span>
                  <span><i style={{ background: '#d97706' }} />Visitor</span>
                </div>
              )}
            </div>
            {peak > 0 ? <div className="overview-plot">
              <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                <AreaChart data={hourly} margin={{top:14,right:18,left:0,bottom:0}}>
                  <defs>
                    <linearGradient id="sales-ink" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#347bee" stopOpacity=".28"/><stop offset="1" stopColor="#347bee" stopOpacity=".015"/></linearGradient>
                    <linearGradient id="student-ink" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#16a34a" stopOpacity=".22"/><stop offset="1" stopColor="#16a34a" stopOpacity=".01"/></linearGradient>
                    <linearGradient id="staff-ink" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#4f46e5" stopOpacity=".18"/><stop offset="1" stopColor="#4f46e5" stopOpacity=".01"/></linearGradient>
                    <linearGradient id="visitor-ink" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#d97706" stopOpacity=".18"/><stop offset="1" stopColor="#d97706" stopOpacity=".01"/></linearGradient>
                  </defs>
                  <CartesianGrid vertical={false} strokeDasharray="3 4" stroke="#dce3ee"/>
                  <XAxis dataKey="time" minTickGap={18} tickLine={false} axisLine={false} tick={{fontSize:11,fill:'#596780'}}/>
                  <YAxis width={55} tickFormatter={n=> n >= 1000 ? '₹' + (n/1000) + 'k' : money(n)} tickLine={false} axisLine={false} tick={{fontSize:11,fill:'#596780'}}/>
                  <Tooltip formatter={(value, name) => [money(Number(value)), String(name)]}/>
                  {chartTab === 'segments' ? (
                    <>
                      <Area type="monotone" dataKey="student" name="Student" stroke="#16a34a" fill="url(#student-ink)" strokeWidth={2.5}
                        isAnimationActive={!reduced} animationDuration={680} animationEasing="ease-out" />
                      <Area type="monotone" dataKey="staff" name="Staff" stroke="#4f46e5" fill="url(#staff-ink)" strokeWidth={2.5}
                        isAnimationActive={!reduced} animationDuration={680} animationEasing="ease-out" />
                      <Area type="monotone" dataKey="visitor" name="Visitor" stroke="#d97706" fill="url(#visitor-ink)" strokeWidth={2.5}
                        isAnimationActive={!reduced} animationDuration={680} animationEasing="ease-out" />
                    </>
                  ) : (
                    <Area type="monotone" dataKey="value" name="Order value" stroke="#2462cc" fill="url(#sales-ink)" strokeWidth={3}
                      isAnimationActive={!reduced} animationDuration={720} animationEasing="ease-out" />
                  )}
                </AreaChart>
              </ResponsiveContainer>
            </div> : <div className="overview-zero">No order activity in this period</div>}
          </>}
        </section>
        <section className="admin-panel overview-segments" aria-label="Sales by customer type">
          <div className="overview-line">
            <h2>Sales by customer type</h2>
            <Link to="/customers/orders">Manage <ArrowUpRight size={15}/></Link>
          </div>
          {breakdownTotal > 0 ? (
            <>
              <div className="overview-pie-wrap">
                <ResponsiveContainer width="100%" height={188}>
                  <PieChart>
                    <Pie
                      data={breakdown}
                      dataKey="revenue"
                      nameKey="label"
                      cx="50%"
                      cy="50%"
                      innerRadius={48}
                      outerRadius={76}
                      paddingAngle={3}
                      isAnimationActive={!reduced}
                      animationDuration={520}
                    >
                      {breakdown.map((seg) => {
                        const fill =
                          seg.accountType === 'faculty'
                            ? '#4f46e5'
                            : seg.accountType === 'member'
                              ? '#d97706'
                              : '#16a34a';
                        return <Cell key={seg.accountType} fill={fill} stroke="none" />;
                      })}
                    </Pie>
                    <Tooltip formatter={(value) => [money(Number(value)), 'Spend']} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="overview-pie-legend">
                {breakdown.map((seg) => {
                  const share = breakdownTotal > 0 ? (seg.revenue / breakdownTotal) * 100 : 0;
                  const dotColor =
                    seg.accountType === 'faculty'
                      ? '#4f46e5'
                      : seg.accountType === 'member'
                        ? '#d97706'
                        : '#16a34a';
                  return (
                    <div key={seg.accountType} className="overview-pie-row">
                      <span className="overview-pie-dot" style={{ backgroundColor: dotColor }} />
                      <div className="overview-pie-meta">
                        <b>{seg.label}</b>
                        <small>{seg.orders} orders · {seg.customers} buyers</small>
                      </div>
                      <div className="overview-pie-val">
                        <strong>{money(seg.revenue)}</strong>
                        <small>{share.toFixed(0)}%</small>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          ) : (
            <div className="overview-zero">No customer type sales in this period</div>
          )}
        </section>
      </div>
      {posLive && (
        <section className="admin-panel" style={{ padding: '18px 20px', marginBottom: '16px' }}>
          <div className="overview-line" style={{ marginBottom: '14px' }}>
            <div>
              <h2>Counter POS Live, Active Workers &amp; Day Settlement</h2>
              <small>Synced POS orders, online stream, staff initial float &amp; management remittance</small>
            </div>
            <Link to="/orders">All Orders <ArrowUpRight size={15}/></Link>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '12px' }}>
            {/* Active Logged-in Worker */}
            <div style={{ padding: '12px 14px', borderRadius: '12px', background: '#f8fafc', border: '1px solid #e2e8f0' }}>
              <div style={{ fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>
                Logged-in POS Worker
              </div>
              <div style={{ fontSize: '15px', fontWeight: 800, color: '#152238', marginTop: '4px' }}>
                {posLive.activeWorker?.name || 'Counter Operator'}
              </div>
              <div style={{ fontSize: '12px', color: '#164ca2', fontWeight: 600 }}>
                {posLive.activeWorker?.role || 'Cashier'} · {posLive.activeWorker?.counter || 'Main Counter'}
              </div>
              <div style={{ fontSize: '11px', color: '#64748b', marginTop: '4px' }}>
                {posLive.workers?.filter((w: any) => w.onDuty).length || 1} workers on duty
              </div>
            </div>

            {/* POS vs Online Stream */}
            <div style={{ padding: '12px 14px', borderRadius: '12px', background: '#f8fafc', border: '1px solid #e2e8f0' }}>
              <div style={{ fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>
                POS vs Online Streams
              </div>
              <div style={{ fontSize: '14px', fontWeight: 800, color: '#152238', marginTop: '4px' }}>
                POS: {posLive.streams?.posOrdersCount || 0} orders ({money(posLive.streams?.posRevenue || 0)})
              </div>
              <div style={{ fontSize: '12.5px', fontWeight: 700, color: '#164ca2', marginTop: '2px' }}>
                Online: {posLive.streams?.onlineOrdersCount || 0} orders ({money(posLive.streams?.onlineRevenue || 0)})
              </div>
              <div style={{ fontSize: '11px', color: '#64748b', marginTop: '2px' }}>
                COD {money(posLive.streams?.posCashSales || 0)} · Credit {money(posLive.streams?.posCreditSales || 0)}
              </div>
            </div>

            {/* Staff Initial Float & Take-Back */}
            <div style={{ padding: '12px 14px', borderRadius: '12px', background: '#f8fafc', border: '1px solid #e2e8f0' }}>
              <div style={{ fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>
                Staff Float &amp; Take-Back
              </div>
              <div style={{ fontSize: '14px', fontWeight: 800, color: '#152238', marginTop: '4px' }}>
                Initial Float: {money(posLive.cashRegister?.openingCash || 0)}
              </div>
              <div style={{ fontSize: '12px', color: '#dc2626', fontWeight: 600, marginTop: '2px' }}>
                Petty Cash-Out: -{money(posLive.cashRegister?.cashOut || 0)}
              </div>
              <div style={{ fontSize: '11px', color: '#047857', fontWeight: 700, marginTop: '2px' }}>
                Staff Take-Back: {money(posLive.cashRegister?.staffTakeBack ?? (posLive.cashRegister?.openingCash || 0))}
              </div>
            </div>

            {/* Management Remittance & Settlement */}
            <div style={{ padding: '12px 14px', borderRadius: '12px', background: '#eef4ff', border: '1px solid #c7d9f7', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <div>
                <div style={{ fontSize: '11px', fontWeight: 700, color: '#164ca2', textTransform: 'uppercase' }}>
                  Payable to Management
                </div>
                <div style={{ fontSize: '18px', fontWeight: 800, color: '#152238', marginTop: '2px' }}>
                  {money(posLive.cashRegister?.managementPayable ?? Math.max(0, (posLive.cashRegister?.cashSales || 0) - (posLive.cashRegister?.cashOut || 0)))}
                </div>
              </div>
              {posLive.cashRegister?.settledAt ? (
                <div style={{ fontSize: '11px', fontWeight: 700, color: '#047857', marginTop: '6px' }}>
                  Settled by {posLive.cashRegister?.settledBy || 'Staff'}
                </div>
              ) : (
                <button
                  type="button"
                  disabled={settlingDay}
                  onClick={handleAdminSettleDay}
                  style={{
                    marginTop: '8px',
                    padding: '6px 10px',
                    borderRadius: '8px',
                    border: 'none',
                    background: '#164ca2',
                    color: '#fff',
                    fontSize: '11.5px',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  {settlingDay ? 'Settling…' : 'Settle & Close Day'}
                </button>
              )}
            </div>
          </div>
        </section>
      )}
      <section className="admin-panel overview-ranking">
        <div className="overview-line"><h2>Top items</h2><small>Units sold</small></div>
        {top.map((item,i)=><div className="overview-product" key={item.name+i}>
          <span>{item.imageUrl ? <img src={item.imageUrl} alt=""/> : <Utensils size={18}/>}</span>
          <div><b>{item.name}</b><small>{item.category}</small></div><strong>{item.orderCount}</strong>
        </div>)}
        {!top.length && <p>No items sold in this period.</p>}
        <Link to="/feedback">View feedback <ArrowUpRight size={15}/></Link>
      </section>
      <section className="admin-panel overview-stalls">
        <div className="overview-line"><h2>Stall performance</h2><Link to="/stores/stalls">Stalls <ArrowUpRight size={15}/></Link></div>
        <div className="admin-table-scroll"><table>
          <thead><tr><th>Stall</th><th>Orders</th><th>Sales</th><th>Taxes</th><th>Purchases</th></tr></thead>
          <tbody>{stalls.map((s,i)=><tr key={i}><td>{s.name}</td><td>{s.orders}</td><td>{money(s.sale)}</td><td>{money(s.taxes)}</td><td>{money(s.purchase)}</td></tr>)}</tbody>
        </table></div>
        {!stalls.length && <p>No stall sales in this period.</p>}
      </section>
      <details className="admin-panel overview-info">
        <summary>Business insights · {stats.suspendedUserCount} suspended accounts</summary>
        {data?.insights?.map((note,i)=><p key={i}>{(typeof note === 'string' ? note : note.text).replace(/R(?=[0-9])/g,'₹')}</p>)}
      </details>
    </>}
  </div>;
}
