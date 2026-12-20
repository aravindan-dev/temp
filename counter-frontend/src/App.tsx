import React, { lazy, Suspense } from 'react';
import { MotionConfig } from 'framer-motion';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';

// Lazy load pages to decrease initial bundle size
const Login = lazy(() => import('./pages/Login'));
const POS = lazy(() => import('./pages/POS'));
const Orders = lazy(() => import('./pages/Orders'));
const BillBots = lazy(() => import('./pages/BillBots'));
const CreditDues = lazy(() => import('./pages/CreditDues'));
const Workers = lazy(() => import('./pages/Workers'));
const Categories = lazy(() => import('./pages/Categories'));
const Products = lazy(() => import('./pages/Products'));

const ProtectedRoute = ({ children }: { children: React.ReactNode }) => {
  const isLoggedIn = sessionStorage.getItem('isCounterLoggedIn') === 'true';
  return isLoggedIn ? <>{children}</> : <Navigate to="/login" replace />;
};

const LoadingFallback = () => (
  <div className="min-h-screen flex items-center justify-center bg-[#f4fbf7]">
    <div className="text-primary font-black uppercase tracking-widest text-sm animate-pulse">
      Loading...
    </div>
  </div>
);

function App() {
  return (
    <MotionConfig skipAnimations={true}>
      <Router>
        <Suspense fallback={<LoadingFallback />}>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/" element={
              <ProtectedRoute>
                <Layout />
              </ProtectedRoute>
            }>
              <Route index element={<Navigate to="/pos" replace />} />
              <Route path="pos" element={<POS />} />
              <Route path="orders" element={<Orders />} />
              <Route path="bill-bots" element={<BillBots />} />
              <Route path="credit-dues" element={<CreditDues />} />
              <Route path="workers" element={<Workers />} />
              <Route path="categories" element={<Categories />} />
              <Route path="products" element={<Products />} />
            </Route>
          </Routes>
        </Suspense>
      </Router>
    </MotionConfig>
  );
}

export default App;
