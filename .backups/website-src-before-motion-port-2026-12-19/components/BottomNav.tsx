import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Home, ShoppingBag, User } from 'lucide-react';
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
  
  if (isExcluded) {
    return null;
  }

  return (
    <nav className="bottom-nav">
      {navItems.map((item) => {
        const Icon = item.icon;
        const isActive = item.path === '/' 
          ? location.pathname === '/' 
          : location.pathname.startsWith(item.path);
        return (
          <button
            key={item.id}
            className={`nav-item ${isActive ? 'active' : ''}`}
            onClick={() => navigate(item.path)}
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
