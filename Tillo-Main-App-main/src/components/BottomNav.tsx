import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Home, ShoppingBag, User } from 'lucide-react';
import CutFrame from './CutFrame';
import LiquidTabs from './LiquidTabs';
import { useConstruction } from './motionTimeline';
import './BottomNav.css';

const BottomNav: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const navItems = [
    { id: 'home', icon: Home, label: 'Home', path: '/' },
    { id: 'orders', icon: ShoppingBag, label: 'My Orders', path: '/orders' },
    { id: 'profile', icon: User, label: 'Profile', path: '/profile' }
  ];

  // Only hide on standalone action/flow screens: login, checkout, cart, item detail, success, pin change
  const isExcluded = ['/login', '/checkout', '/cart', '/success', '/change-pin'].includes(location.pathname) ||
                     location.pathname.startsWith('/item/');

  const isItemActive = (item: typeof navItems[number]) =>
    item.path === '/'
      ? ['/', '/rating'].includes(location.pathname) || /^\/(category|stall|apps)\//.test(location.pathname)
      : location.pathname.startsWith(item.path) || (item.id === 'profile' && ['/preferences', '/wallet', '/topup'].includes(location.pathname));
  const activeIndex = navItems.findIndex(isItemActive);

  // The floating dock draws itself in once per session; the active tab is a spring-driven liquid blob.
  const ref = useConstruction<HTMLElement>('dock', !isExcluded);

  if (isExcluded) {
    return null;
  }

  return (
    <nav ref={ref} className="bottom-nav float-bar" aria-label="Main">
      <CutFrame cut={28} labelSide="above" />
      <LiquidTabs selector=".nav-item" activeIndex={activeIndex} variant="dock" />
      {navItems.map((item, index) => {
        const Icon = item.icon;
        const isActive = index === activeIndex;
        return (
          <button
            key={item.id}
            type="button"
            aria-current={isActive ? 'page' : undefined}
            className={`nav-item ${isActive ? 'active' : ''}`}
            onClick={() =>
              navigate(item.path, {
                state: {
                  routeDir: activeIndex >= 0 && index < activeIndex ? 'backward' : 'forward',
                },
              })
            }
          >
            <Icon size={22} className="nav-icon" />
            <span className="nav-label">{item.label}</span>
          </button>
        );
      })}
    </nav>
  );
};

export default BottomNav;
