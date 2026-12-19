import { Suspense, useEffect, useRef } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Sidebar from './Sidebar';
import Header from './Header';
import ritDtLogo from '../assets/rit-dt-logo.png';
import './Workspace.css';

export default function Layout() {
  const drawer = useRef<HTMLDialogElement>(null);
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
    drawer.current?.close();
  }, [pathname]);
  return (
    <div className="desk-frame">
      <Sidebar />
      <dialog aria-label="Navigation" className="desk-drawer" ref={drawer}
        onClick={e => { if (e.target === drawer.current) drawer.current.close(); }}>
        <Sidebar close={() => drawer.current?.close()} />
      </dialog>
      <main className="desk-main">
        <Header openMenu={() => drawer.current?.showModal()} />
        <div key={pathname} className="admin-page" data-section={pathname.split('/')[1]}>
          <Suspense fallback={<div className="desk-loading" role="status">Loading page…</div>}>
            <Outlet />
          </Suspense>
        </div>
        <footer className="desk-footer">
          <span>Brought to you by</span>
          <div><img src={ritDtLogo} alt="RIT Digital Transformations" /></div>
        </footer>
      </main>
    </div>
  );
}
