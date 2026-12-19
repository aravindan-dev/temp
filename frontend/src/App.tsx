import { BrowserRouter, HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import { lazy, Suspense } from 'react';
import { MotionConfig, useReducedMotion } from 'framer-motion';
import Layout from './components/Layout.tsx';

// Keep the entry screens eager. Split the heavier operational tools by route.
import Login from './pages/Login.tsx';
import NotFound from './pages/NotFound.tsx';

const Dashboard = lazy(() => import('./pages/Dashboard.tsx'));
const BaseMenu = lazy(() => import('./pages/BaseMenu.tsx'));
const Products = lazy(() => import('./pages/Products.tsx'));
const Orders = lazy(() => import('./pages/Orders.tsx'));
const ArchivedOrders = lazy(() => import('./pages/ArchivedOrders.tsx'));
const Customers = lazy(() => import('./pages/Customers.tsx'));
const Managers = lazy(() => import('./pages/Managers.tsx'));
const Stalls = lazy(() => import('./pages/Stalls.tsx'));
const Staff = lazy(() => import('./pages/Staff.tsx'));
const Terminals = lazy(() => import('./pages/Terminals.tsx'));
const Vendors = lazy(() => import('./pages/Vendors.tsx'));
const Purchases = lazy(() => import('./pages/Purchases.tsx'));
const VendorDashboard = lazy(() => import('./pages/VendorDashboard.tsx'));
const PurchaseAnalytics = lazy(() => import('./pages/PurchaseAnalytics.tsx'));
const Bills = lazy(() => import('./pages/Bills.tsx'));
const PurchaseSummary = lazy(() => import('./pages/PurchaseSummary.tsx'));
const IntentDashboard = lazy(() => import('./pages/IntentDashboard.tsx'));
const IntentList = lazy(() => import('./pages/IntentList.tsx'));
const NewArrivals = lazy(() => import('./pages/NewArrivals.tsx'));
const Reports = lazy(() => import('./pages/Reports.tsx'));
const Feedback = lazy(() => import('./pages/Feedback.tsx'));
const ManageCoupons = lazy(() => import('./pages/ManageCoupons.tsx'));
const Settings = lazy(() => import('./pages/Settings.tsx'));

const ProtectedRoute = ({ children }: { children: React.ReactNode }) => {
  const isLoggedIn = sessionStorage.getItem('isLoggedIn') === 'true';
  return isLoggedIn ? <>{children}</> : <Navigate to="/login" replace />;
};

const LoadingFallback = () => (
  <div className="min-h-screen bg-slate-50/50 flex">
    {/* Skeleton Sidebar */}
    <div className="w-64 border-r border-slate-100 bg-white p-6 hidden md:flex flex-col gap-6 shrink-0">
      <div className="h-8 w-28 bg-slate-200 rounded-lg animate-pulse" />
      <div className="flex-1 space-y-4">
        {[1, 2, 3, 4, 5, 6].map(i => (
          <div key={i} className="h-9 w-full bg-slate-100 rounded-lg animate-pulse" />
        ))}
      </div>
    </div>
    {/* Skeleton Content */}
    <div className="flex-1 p-8 space-y-8 overflow-hidden">
      <div className="flex justify-between items-center">
        <div className="space-y-2">
          <div className="h-3 w-24 bg-slate-200 rounded animate-pulse" />
          <div className="h-7 w-40 bg-slate-200 rounded-lg animate-pulse" />
        </div>
        <div className="h-10 w-28 bg-slate-200 rounded-xl animate-pulse" />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {[1, 2, 3].map(i => (
          <div key={i} className="h-32 bg-white border border-slate-100 rounded-3xl p-6 animate-pulse space-y-4">
            <div className="h-3 w-16 bg-slate-200 rounded" />
            <div className="h-6 w-20 bg-slate-200 rounded-lg" />
          </div>
        ))}
      </div>
      <div className="h-72 bg-white border border-slate-100 rounded-3xl animate-pulse" />
    </div>
  </div>
);

const showcase = import.meta.env.MODE === 'showcase';
const Router = showcase ? HashRouter : BrowserRouter;

function App() {
  const reduce = useReducedMotion();
  return (
    <MotionConfig reducedMotion="user" skipAnimations={!!reduce} transition={{duration:0.23,ease:'easeOut'}}>
      <Router>
        <Suspense fallback={<LoadingFallback />}>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/" element={
              showcase ? <Layout /> : <ProtectedRoute><Layout /></ProtectedRoute>
            }>
              <Route index element={<Navigate to="/dashboard" replace />} />
              <Route path="dashboard" element={<Dashboard />} />
              
              {/* Sale */}
              <Route path="sale/orders" element={<Orders />} />
              <Route path="sale/archived-bills" element={<ArchivedOrders />} />
              
              {/* Customers */}
              <Route path="customers/orders" element={<Customers />} />
              
              {/* Purchases */}
              <Route path="purchases/dashboard" element={<VendorDashboard />} />
              <Route path="purchases/orders" element={<Purchases />} />
              <Route path="purchases/summary" element={<PurchaseSummary />} />
              <Route path="purchases/bills" element={<Bills />} />
              <Route path="purchases/vendor" element={<Vendors />} />
              <Route path="purchases/analytics" element={<PurchaseAnalytics />} />
              
              {/* Intent */}
              <Route path="purchases/intent/orders-dashboard" element={<IntentDashboard title="Orders dashboard" />} />
              <Route path="purchases/intent/receives-dashboard" element={<IntentDashboard title="Receivables dashboard" />} />
              <Route path="purchases/intent/orders" element={<IntentList key="orders" title="Order list" />} />
              <Route path="purchases/intent/receives" element={<IntentList key="receives" title="Receives" />} />

              {/* Inventory */}
              <Route path="inventory/new-arrivals" element={<NewArrivals />} />
              <Route path="inventory/base" element={<BaseMenu />} />
              <Route path="inventory/products" element={<Products />} />
              <Route path="inventory/online" element={<Navigate to="/inventory/products" replace />} />
              
              {/* Others */}
              <Route path="reports" element={<Reports />} />
              <Route path="feedback" element={<Feedback />} />
              <Route path="coupons" element={<ManageCoupons />} />
              <Route path="ritz/coupons" element={<ManageCoupons />} />
              <Route path="ritz/*" element={<Navigate to="/dashboard" replace />} />
              <Route path="wallet/*" element={<Navigate to="/dashboard" replace />} />
              <Route path="wallets/*" element={<Navigate to="/dashboard" replace />} />

              {/* Stores */}
              <Route path="stores/terminals" element={<Terminals />} />
              <Route path="stores/managers" element={<Managers />} />
              <Route path="stores/staffs" element={<Staff />} />
              <Route path="stores/stalls" element={<Stalls />} />

              {/* Settings */}
              <Route path="settings" element={<Settings />} />
            </Route>
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </Router>
    </MotionConfig>
  );
}

export default App;
