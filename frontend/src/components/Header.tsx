import { apiFetch } from '../api';
import { useState, useEffect, useRef } from 'react';
import { Bell, Search, Settings, ShoppingBag, Package, MessageSquare, Ticket, ChevronRight, Menu } from 'lucide-react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { pages, visiblePages } from './navigation';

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
  const PAGES = visiblePages().map(([label, path, category, Icon]) => ({ label, path, category, icon: <Icon size={16}/> }));
  const input = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();
  const searchRef = useRef<HTMLDivElement>(null);
  const notificationRef = useRef<HTMLDivElement>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [showResults, setShowResults] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [notifications, setNotifications] = useState<Notice[]>([]);
  const [selectedIndex, setSelectedIndex] = useState(0);
  useEffect(() => {
    const shortcut = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        input.current?.focus();
      }
      if (event.key === 'Escape') { setShowNotifications(false); setShowResults(false); }
    };
    window.addEventListener('keydown', shortcut);
    return () => window.removeEventListener('keydown', shortcut);
  }, []);

  const filteredPages = PAGES.filter(page =>
    page.label.toLowerCase().includes(searchTerm.toLowerCase()) ||
    page.category.toLowerCase().includes(searchTerm.toLowerCase())
  ).slice(0, 8);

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
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setShowResults(false);
      }
      if (notificationRef.current && !notificationRef.current.contains(event.target as Node)) {
        setShowNotifications(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown' && showResults && filteredPages.length) {
      e.preventDefault();
      setSelectedIndex(prev => (prev + 1) % filteredPages.length);
    } else if (e.key === 'ArrowUp' && showResults && filteredPages.length) {
      e.preventDefault();
      setSelectedIndex(prev => (prev - 1 + filteredPages.length) % filteredPages.length);
    } else if (e.key === 'Enter' && showResults && filteredPages[selectedIndex]) {
      handleNavigate(filteredPages[selectedIndex].path);
    } else if (e.key === 'Escape') {
      setShowResults(false);
      setShowNotifications(false);
    }
  };

  const handleNavigate = (path: string) => {
    navigate(path);
    setSearchTerm('');
    setShowResults(false);
  };

  const handleNotificationClick = async (notif: Notice) => {
    try {
      await apiFetch(`http://${window.location.hostname}:8080/api/notifications/mark-read/${notif.id}`, { method: 'POST' });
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
      await apiFetch(`http://${window.location.hostname}:8080/api/notifications/mark-all-read`, { method: 'POST' });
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
        <b>{current?.[0] || 'Coupons'}</b>
      </div>
      {import.meta.env.MODE === 'showcase' && <span className="desk-preview">Sample data</span>}
      <div className="desk-search" ref={searchRef}>
        <Search size={17} />
        <input ref={input} aria-label="Find a page" value={searchTerm} placeholder="Find a page"
          onChange={e => { setSearchTerm(e.target.value); setSelectedIndex(0); setShowResults(true); }}
          onKeyDown={handleKeyDown} onFocus={() => { setShowResults(true); setShowNotifications(false); }}
          onBlur={e => { if (!searchRef.current?.contains(e.relatedTarget)) setShowResults(false); }} />
        <kbd>Ctrl K</kbd>
        {showResults && <div className="desk-pop" aria-label="Matching pages">
          {filteredPages.map((page, i) => (
            <button key={page.path} data-selected={i === selectedIndex} onClick={() => handleNavigate(page.path)}>
              {page.icon} {page.label}<small>{page.category}</small>
            </button>
          ))}
          {!filteredPages.length && <p>No matching pages</p>}
        </div>}
      </div>
      <div ref={notificationRef} className="desk-alerts">
        <button aria-label="Notifications" aria-expanded={showNotifications} onClick={() => { setShowResults(false); setShowNotifications(open => !open); }}>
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
      <Link className="desk-settings" to="/settings" aria-label="Settings"><Settings size={19}/></Link>
    </header>
  );
};

export default Header;
