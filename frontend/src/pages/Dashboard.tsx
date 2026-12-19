import { apiFetch } from '../api';
import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ChartColumn, ArrowUpRight, IndianRupee, Receipt, Users, Wallet, RefreshCw, Utensils, CalendarDays } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { useReducedMotion } from 'framer-motion';
import './Dashboard.css';

interface Overview {
  stats: { periodRevenue: number; periodStoreRevenue: number; totalSales: number; totalStoreRevenue: number;
    activeOrders: number; dailyCustomers: number; periodExpenses: number; suspendedUserCount: number };
  storeOverview: { name: string; sale: number; orders: number; taxes: number; purchase: number }[];
  hourlySales: { time: string; value: number }[];
  trendingItems: { name: string; category: string; orderCount: number; imageUrl?: string }[];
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
  const [payments, setPayments] = useState(false);
  const [refresh, setRefresh] = useState(0);
  const reduced = useReducedMotion();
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
        <label><CalendarDays size={16}/>
          <select aria-label="Dashboard period" value={period} onChange={e => setPeriod(e.target.value)}>
            {['Today','Yesterday','Week','30 Days','Custom'].map(range =>
              <option key={range} value={range}>{range === 'Week' ? 'Last 7 days' : range}</option>)}
          </select>
        </label>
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
            <h2>{payments ? 'Payments' : 'Order value'}</h2>
            <div className="overview-switch">
              <button onClick={()=>setPayments(false)} aria-pressed={!payments}>Sales</button>
              <button onClick={()=>setPayments(true)} aria-pressed={payments}>Payments</button>
            </div>
          </div>
          {payments ? <div className="overview-bars">
            {channels.map(([label,value,total]) => <div key={label}>
              <div className="overview-line"><b>{label}</b><strong>{money(value)}</strong></div>
              <div className="overview-meter"><i style={{transform:'scaleX(' + (total > 0 ? Math.min(1,value/total) : 0) + ')'}} /></div>
              <small>All time {money(total)}</small>
            </div>)}
            <p>Store receipts include POS sales and wallet top-ups. These totals can overlap.</p>
          </div> : <>
            <p>All channels, including cancellations · 2-hour intervals</p>
            {peak > 0 ? <div className="overview-plot">
              <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                <AreaChart data={hourly} margin={{top:14,right:18,left:0,bottom:0}}>
                  <defs><linearGradient id="sales-ink" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#347bee" stopOpacity=".28"/><stop offset="1" stopColor="#347bee" stopOpacity=".015"/></linearGradient></defs>
                  <CartesianGrid vertical={false} strokeDasharray="3 4" stroke="#dce3ee"/>
                  <XAxis dataKey="time" minTickGap={18} tickLine={false} axisLine={false} tick={{fontSize:11,fill:'#596780'}}/>
                  <YAxis width={55} tickFormatter={n=> n >= 1000 ? '₹' + (n/1000) + 'k' : money(n)} tickLine={false} axisLine={false} tick={{fontSize:11,fill:'#596780'}}/>
                  <Tooltip formatter={value => [money(Number(value)), 'Order value']}/>
                  <Area type="monotone" dataKey="value" stroke="#2462cc" fill="url(#sales-ink)" strokeWidth={3}
                    isAnimationActive={!reduced} animationDuration={720} animationEasing="ease-out" />
                </AreaChart>
              </ResponsiveContainer>
            </div> : <div className="overview-zero">No order activity in this period</div>}
          </>}
        </section>
        <section className="admin-panel overview-ranking">
          <div className="overview-line"><h2>Top items</h2><small>Units sold</small></div>
          {top.map((item,i)=><div className="overview-product" key={item.name+i}>
            <span>{item.imageUrl ? <img src={item.imageUrl} alt=""/> : <Utensils size={18}/>}</span>
            <div><b>{item.name}</b><small>{item.category}</small></div><strong>{item.orderCount}</strong>
          </div>)}
          {!top.length && <p>No items sold in this period.</p>}
          <Link to="/feedback">View feedback <ArrowUpRight size={15}/></Link>
        </section>
      </div>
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
