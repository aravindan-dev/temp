import { useState, useEffect } from 'react';
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { format } from 'date-fns';
import {
  ShoppingBag,
  Receipt,
  Layers,
  Package,
  LogOut,
  User,
  CalendarDays,
  Clock,
  Activity,
  UserCheck,
  Users
} from 'lucide-react';
import CollegeLogo from '../assets/college-logo.png';

const Layout = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const userName = sessionStorage.getItem('counterUserName') || 'Counter Operator';
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  const handleLogout = () => {
    sessionStorage.removeItem('isCounterLoggedIn');
    sessionStorage.removeItem('counterToken');
    navigate('/login');
  };

  const navItems = [
    { path: '/pos', icon: ShoppingBag, label: 'POS Billing' },
    { path: '/orders', icon: Receipt, label: 'Orders & Reprints' },
    { path: '/credit-dues', icon: UserCheck, label: 'Credit Dues' },
    { path: '/bill-bots', icon: Activity, label: 'Bill-Bot Live' },
    { path: '/workers', icon: Users, label: 'Workers & Shifts' },
    { path: '/categories', icon: Layers, label: 'Categories' },
    { path: '/products', icon: Package, label: 'Products' },
  ];

  const currentNav = navItems.find((n) => n.path === location.pathname);

  return (
    <div className="min-h-screen bg-[#f5f7fa] flex overflow-hidden h-screen text-[#152238]">
      {/* Sidebar */}
      <aside className="w-[232px] shrink-0 bg-white border-r border-[#e0e6ee] flex flex-col">
        <div className="px-5 py-5 flex items-center gap-3">
          <img src={CollegeLogo} alt="RIT Canteen" className="h-9 w-9 object-contain rounded-xl" />
          <div>
            <div className="text-[16px] font-bold tracking-[-0.03em] text-[#152238] leading-tight">
              RIT Canteen
            </div>
            <div className="text-[11px] font-medium text-[#586780]">Counter POS</div>
          </div>
        </div>

        <nav className="flex-1 px-3 py-2 space-y-1 overflow-y-auto">
          <div className="px-3 pb-2 text-[10px] font-bold uppercase tracking-[0.11em] text-[#677892]">
            Counter
          </div>
          {navItems.map((item) => {
            const isActive = location.pathname === item.path;
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`relative flex items-center gap-3 px-3.5 py-2.5 rounded-[10px] text-[13px] transition-colors ${
                  isActive
                    ? 'bg-[#eaf1ff] text-[#164ca2] font-bold'
                    : 'text-[#374862] font-medium hover:bg-[#f2f5f9]'
                }`}
              >
                {isActive && (
                  <span className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r bg-[#2661c2]" />
                )}
                <item.icon size={18} strokeWidth={1.8} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-3 border-t border-[#e0e6ee] space-y-2">
          <div className="flex items-center gap-2.5 px-2.5 py-2 rounded-xl bg-[#f8fafc] border border-[#e0e6ee]">
            <div className="w-8 h-8 rounded-lg bg-[#164ca2] text-white flex items-center justify-center shrink-0">
              <User size={16} />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold text-[#152238] truncate">{userName}</p>
              <p className="text-[10px] font-semibold text-[#586780]">Operator</p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-[9px] text-[13px] font-semibold text-[#a12b37] hover:bg-[#fff1f1] transition-colors cursor-pointer"
          >
            <LogOut size={16} />
            <span>Sign out</span>
          </button>
        </div>
      </aside>

      {/* Main Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <header className="h-[64px] bg-white border-b border-[#e0e6ee] grid grid-cols-3 items-center px-6 shrink-0 gap-4">
          <div className="text-[13px] text-[#586780] font-medium justify-self-start">
            Counter <span className="mx-1.5 text-[#94a3b8]">/</span>
            <b className="text-[#152238] font-semibold">{currentNav?.label || 'POS'}</b>
          </div>

          <div className="justify-self-center">
            <div className="inline-flex items-center gap-2.5 h-9 px-4 rounded-full bg-[#f7f9fc] border border-[#dce3ec] text-[12.5px] font-semibold tabular-nums shadow-2xs">
              <span className="inline-flex items-center gap-1.5 text-[#152238]">
                <CalendarDays size={14} className="text-[#164ca2]" />
                {format(now, 'EEE, dd MMM yyyy')}
              </span>
              <span className="w-px h-3.5 bg-[#d5dde8]" />
              <span className="inline-flex items-center gap-1.5 text-[#152238] font-bold">
                <Clock size={14} className="text-[#087661]" />
                {format(now, 'hh:mm:ss a')}
              </span>
            </div>
          </div>

          <div />
        </header>

        <main className="flex-1 overflow-hidden relative">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default Layout;
