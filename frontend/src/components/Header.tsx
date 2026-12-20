import { apiFetch } from '../api';
import { useState, useEffect, useRef } from 'react';
import { Bell, ShoppingBag, Package, MessageSquare, Ticket, ChevronRight, Menu, CalendarDays, Clock } from 'lucide-react';
import { useNavigate, useLocation } from 'react-router-dom';
import { format } from 'date-fns';
import { pages } from './navigation';

type Notice = { id: number; type: string; title: string; message: string; link?: string };
async function loadNotifications(): Promise<Notice[] | undefined> {
  try {
    const response = await apiFetch('/api/notifications');
    if (!response.ok) return;
    const data = await response.json();
    return Array.isArray(data) ? data : [];
  } catch (error) {
    console.error('Error fetching notifications:', error);
  }
}

const Header = ({ openMenu }: { openMenu: () => void }) => {
  const { pathname } = useLocation();
  const current = pages.find(page => page[1] === pathname);
  const navigate = useNavigate();
  const notificationRef = useRef<HTMLDivElement>(null);
  const [showNotifications, setShowNotifications] = useState(false);
  const [notifications, setNotifications] = useState<Notice[]>([]);
  const [now, setNow] = useState<Date>(() => new Date());
  const [shopOnline, setShopOnline] = useState<boolean>(() => localStorage.getItem('shopOnlineStatus') !== 'false');

  const toggleShopStatus = () => {
    setShopOnline(prev => {
      const next = !prev;
      localStorage.setItem('shopOnlineStatus', String(next));
      return next;
    });
  };

  useEffect(() => {
    const ticker = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(ticker);
  }, []);

  useEffect(() => {
    const shortcut = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setShowNotifications(false);
    };
    window.addEventListener('keydown', shortcut);
    return () => window.removeEventListener('keydown', shortcut);
  }, []);

  useEffect(() => {
    let active = true;
    const update = async () => {
      const notices = await loadNotifications();
      if (active && notices) setNotifications(notices);
    };
    void update();
    const interval = setInterval(update, 30000);
    return () => { active = false; clearInterval(interval); };
  }, []);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (notificationRef.current && !notificationRef.current.contains(event.target as Node)) {
        setShowNotifications(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleNotificationClick = async (notif: Notice) => {
    try {
      await apiFetch(`/api/notifications/mark-read/${notif.id}`, { method: 'POST' });
      if (notif.link) navigate(notif.link);
      setShowNotifications(false);
      const notices = await loadNotifications();
      if (notices) setNotifications(notices);
    } catch (error) {
      console.error('Error marking notification as read:', error);
    }
  };

  const markAllAsRead = async () => {
    try {
      await apiFetch('/api/notifications/mark-all-read', { method: 'POST' });
      const notices = await loadNotifications();
      if (notices) setNotifications(notices);
      setShowNotifications(false);
    } catch (error) {
      console.error('Error marking all as read:', error);
    }
  };

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'FEEDBACK': return <MessageSquare size={16} className="text-emerald-500" />;
      case 'PURCHASE': return <ShoppingBag size={16} className="text-indigo-500" />;
      case 'PRODUCT': return <Package size={16} className="text-amber-500" />;
      case 'COUPON': return <Ticket size={16} className="text-rose-500" />;
      default: return <Bell size={16} className="text-slate-400" />;
    }
  };

  return (
    <header className="desk-top">
      <button onClick={openMenu} aria-label="Open navigation" className="desk-toggle"><Menu size={22}/></button>
      <div className="desk-crumb"><span>{current?.[2] || 'Workspace'}</span><ChevronRight size={14} />
        <b>{current?.[0] || 'Overview'}</b>
      </div>
      {import.meta.env.MODE === 'showcase' && <span className="desk-preview">Sample data</span>}
      <div className="desk-clock" aria-label="Current date and time">
        <span className="desk-clock-date">
          <CalendarDays size={15} />
          <span>{format(now, 'EEE, dd MMM yyyy')}</span>
        </span>
        <span className="desk-clock-sep" aria-hidden="true" />
        <span className="desk-clock-time">
          <Clock size={15} />
          <span>{format(now, 'hh:mm:ss a')}</span>
        </span>
      </div>
      <div ref={notificationRef} className="desk-alerts">
        <button aria-label="Notifications" aria-expanded={showNotifications} onClick={() => setShowNotifications(open => !open)}>
          <Bell size={19} />
          {notifications.length > 0 && <i />}
        </button>
        {showNotifications && <div className="desk-pop">
          <div><strong>Notifications</strong>{notifications.length > 0 && <button onClick={markAllAsRead}>Mark all read</button>}</div>
          {notifications.map(n => <button key={n.id} onClick={() => handleNotificationClick(n)}>
            {getNotificationIcon(n.type)}<span><strong>{n.title}</strong><br/>{n.message}</span>
          </button>)}
          {!notifications.length && <p>No new notifications</p>}
        </div>}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={shopOnline}
        aria-label={shopOnline ? 'Shop is online' : 'Shop is offline'}
        className={`desk-shop-toggle ${shopOnline ? 'is-online' : 'is-offline'}`}
        onClick={toggleShopStatus}
      >
        <span className="desk-shop-label">{shopOnline ? 'Shop Online' : 'Shop Offline'}</span>
        <span className="desk-shop-track" aria-hidden="true">
          <span className="desk-shop-thumb" />
        </span>
      </button>
    </header>
  );
};

export default Header;
