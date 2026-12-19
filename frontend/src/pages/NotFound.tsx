import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { visiblePages } from '../components/navigation';

export default function NotFound() {
  const navigate = useNavigate();
  const shortcuts = visiblePages().filter(([,path]) =>
    ['/sale/orders','/inventory/products','/reports','/settings'].includes(path)
  );
  return (
    <main className="admin-missing">
      <section aria-labelledby="missing-heading">
        <svg viewBox="0 0 320 232" width="320" aria-hidden="true">
          <defs>
            <linearGradient id="receipt-shadow" x2="0" y2="1">
              <stop stopColor="white"/><stop offset="1" stopColor="#e6efff"/>
            </linearGradient>
          </defs>
          <ellipse cx="157" cy="204" rx="102" ry="8" fill="#dce7f8"/>
          <circle cx="160" cy="110" r="101" fill="#eaf0fc"/>
          <path d="M60 88h16m-8-8v16m172-39h14m-7-7v14" stroke="#f5aa36" strokeWidth="4" strokeLinecap="round"/>
          <g transform="rotate(-8 156 115)">
            <path d="M94 24h127v161l-13 11-13-11-13 11-13-11-13 11-13-11-13 11-13-11-12 11-11-11Z" stroke="#b9cff1" strokeWidth="2" fill="url(#receipt-shadow)"/>
            <path d="M115 46h55m-55 15h85m-85 76h60m-60 16h80" stroke="#b9cff1" strokeWidth="6" strokeLinecap="round"/>
            <text x="158" y="114" textAnchor="middle" fontSize="46" fontWeight="800" fill="#143c77">404</text>
          </g>
          <g className="receipt-lens" strokeLinecap="round">
            <path d="m235 160 30 34" stroke="#103465" strokeWidth="15"/>
            <circle cx="209" cy="130" r="40" fill="#d5eaff" fillOpacity=".48" stroke="#2159b6" strokeWidth="9"/>
            <path d="M185 126q2-16 17-21" stroke="white" strokeWidth="6" fill="none"/>
          </g>
        </svg>
        <h1 id="missing-heading">Page not found</h1>
        <p>Check the address or return to the dashboard.</p>
        <div>
          <button onClick={()=>navigate(-1)}><ArrowLeft size={17}/>Back</button>
          <Link className="admin-action" to="/dashboard" replace>Open dashboard</Link>
        </div>
        {shortcuts.length > 0 && <nav aria-label="Other pages">
          {shortcuts.map(([name,path]) => <Link key={path} to={path}>{name}</Link>)}
        </nav>}
      </section>
    </main>
  );
}
