import { NavLink, useNavigate } from 'react-router-dom';
import { LogOut, X } from 'lucide-react';
import { visiblePages } from './navigation';
import collegeLogo from '../assets/college-logo.png';

export default function Sidebar({ close }: { close?: () => void }) {
  const navigate = useNavigate();
  const entries = visiblePages();
  const groups = Array.from(new Set(entries.map(entry => entry[2])));
  const logout = () => {
    for (const key of ['isLoggedIn', 'userRole', 'userPermissions']) sessionStorage.removeItem(key);
    localStorage.removeItem('systemUser');
    localStorage.removeItem('cached_dashboard_stats');
    close?.();
    navigate('/login', { replace: true });
  };
  return (
    <aside className="desk-side">
      <div className="desk-logo"><img src={collegeLogo} alt="" width="36" height="36" />
        <div>RIT Canteen<small>{import.meta.env.MODE === 'showcase' ? 'Admin preview' : 'Administration'}</small></div>
        {close && <button aria-label="Close navigation" onClick={close}><X size={21}/></button>}
      </div>
      <nav aria-label="Dashboard pages">
        {groups.map(group => <section key={group}>
          <h2>{group}</h2>
          {entries.filter(page => page[2] === group).map(([name, path, , Icon]) =>
            <NavLink key={path} to={path} onClick={close}><Icon size={18} strokeWidth={1.8} />{name}</NavLink>
          )}
        </section>)}
      </nav>
      <button onClick={logout} className="desk-out"><LogOut size={18}/>{import.meta.env.MODE === 'showcase' ? 'Exit preview' : 'Sign out'}</button>
    </aside>
  );
}
