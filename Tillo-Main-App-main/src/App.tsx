import { BrowserRouter as Router, Routes, Route, Navigate, useLocation, useNavigationType } from 'react-router-dom';
import { Suspense, type ReactNode } from 'react';
import { CartProvider } from './contexts/CartContext';
import { AuthProvider } from './contexts/AuthContext';
import { WALLET_ENABLED } from './config/features';
import { FoodProvider } from './contexts/FoodContext';
import { ThemeProvider } from './contexts/ThemeContext';
import ProtectedRoute from './components/ProtectedRoute';
import StockAlert from './components/StockAlert';
import MorningSplash from './components/MorningSplash';
import './App.css';
import './campus.css';

// Keep navigation and the payment overlay anchored while the page content changes.
// data-navigation (PUSH / POP / REPLACE) picks the direction of the page-enter motion.
function RouteSurface({ children }: { children: ReactNode }) {
  const action = useNavigationType();
  const { pathname, state } = useLocation();
  const routeState = state as { routeDir?: 'forward' | 'backward' } | null;
  const dir = routeState?.routeDir ?? (action === 'POP' ? 'backward' : 'forward');
  // No key: pages remount on their own when the route changes, while directional spring physics sweeps the content.
  return (
    <div className="route-surface" data-navigation={action} data-dir={dir} data-path={pathname}>
      {children}
    </div>
  );
}

// Static imports for instant page navigation
import HomeScreen from './pages/HomeScreen';
import CategoryScreen from './pages/CategoryScreen';
import ItemDetailScreen from './pages/ItemDetailScreen';
import CartScreen from './pages/CartScreen';
import CheckoutScreen from './pages/CheckoutScreen';
import SuccessScreen from './pages/SuccessScreen';
import MyOrdersScreen from './pages/MyOrdersScreen';
import LoginScreen from './pages/LoginScreen';
import ProfileScreen from './pages/ProfileScreen';
import ChangePinScreen from './pages/ChangePinScreen';
import StallDetailScreen from './pages/StallDetailScreen';
import WalletScreen from './pages/WalletScreen';
import TopUpScreen from './pages/TopUpScreen';
import PreferencesScreen from './pages/PreferencesScreen';
import NotFoundScreen from './pages/NotFoundScreen';

const LoadingFallback = () => (
  <div className="container" style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '20px', minHeight: '100vh', backgroundColor: 'var(--bg)' }}>
    {/* Header Skeleton */}
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%', gap: '16px' }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', flex: 1 }}>
        <div className="skeleton-pulse" style={{ height: '14px', width: '80px', backgroundColor: 'var(--border)', borderRadius: '4px' }} />
        <div className="skeleton-pulse" style={{ height: '24px', width: '140px', backgroundColor: 'var(--surface-secondary)', borderRadius: '6px' }} />
      </div>
      <div className="skeleton-pulse" style={{ height: '36px', width: '36px', borderRadius: '50%', backgroundColor: 'var(--surface-secondary)' }} />
    </div>
    
    {/* Search Bar Skeleton */}
    <div className="skeleton-pulse" style={{ height: '44px', width: '100%', backgroundColor: 'var(--surface)', borderRadius: '999px' }} />
    
    {/* Categories Skeleton */}
    <div style={{ display: 'flex', gap: '16px', overflow: 'hidden' }}>
      {[1, 2, 3, 4, 5].map(i => (
        <div key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
          <div className="skeleton-pulse" style={{ height: '56px', width: '56px', borderRadius: '18px', backgroundColor: 'var(--surface)' }} />
          <div className="skeleton-pulse" style={{ height: '10px', width: '40px', backgroundColor: 'var(--border)', borderRadius: '3px' }} />
        </div>
      ))}
    </div>

    {/* Food Cards Grid Skeleton */}
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '16px' }}>
      {[1, 2, 3, 4].map(i => (
        <div key={i} style={{ backgroundColor: 'var(--surface)', borderRadius: '20px', padding: '12px', display: 'flex', flexDirection: 'column', gap: '10px', border: '1px solid var(--border)' }}>
          <div className="skeleton-pulse" style={{ height: '110px', width: '100%', backgroundColor: 'var(--surface-secondary)', borderRadius: '14px' }} />
          <div className="skeleton-pulse" style={{ height: '14px', width: '80%', backgroundColor: 'var(--border)', borderRadius: '4px' }} />
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div className="skeleton-pulse" style={{ height: '16px', width: '50px', backgroundColor: 'var(--border)', borderRadius: '4px' }} />
            <div className="skeleton-pulse" style={{ height: '28px', width: '28px', backgroundColor: 'var(--accent-soft)', borderRadius: '50%' }} />
          </div>
        </div>
      ))}
    </div>
  </div>
);

function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <FoodProvider>
          <CartProvider>
            <StockAlert />
            <Router>
              <MorningSplash />
              <RouteSurface>
                <Suspense fallback={<LoadingFallback />}>
                  <Routes>
                    <Route path="/login" element={<LoginScreen />} />
                    
                    <Route path="/" element={
                      <ProtectedRoute>
                        <HomeScreen />
                      </ProtectedRoute>
                    } />
                    <Route path="/apps/:appId" element={
                      <ProtectedRoute>
                        <HomeScreen />
                      </ProtectedRoute>
                    } />
                    <Route path="/orders" element={
                      <ProtectedRoute>
                        <MyOrdersScreen />
                      </ProtectedRoute>
                    } />
                    <Route path="/category/:categoryId" element={
                      <ProtectedRoute>
                        <CategoryScreen />
                      </ProtectedRoute>
                    } />
                    <Route path="/item/:itemId" element={
                      <ProtectedRoute>
                        <ItemDetailScreen />
                      </ProtectedRoute>
                    } />
                    <Route path="/stall/:id" element={
                      <ProtectedRoute>
                        <StallDetailScreen />
                      </ProtectedRoute>
                    } />
                    
                    <Route path="/cart" element={
                      <ProtectedRoute>
                        <CartScreen />
                      </ProtectedRoute>
                    } />
                    <Route path="/checkout" element={
                      <ProtectedRoute>
                        <CheckoutScreen />
                      </ProtectedRoute>
                    } />
                    <Route path="/success" element={
                      <ProtectedRoute>
                        <SuccessScreen />
                      </ProtectedRoute>
                    } />
                    <Route path="/profile" element={
                      <ProtectedRoute>
                        <ProfileScreen />
                      </ProtectedRoute>
                    } />
                    <Route path="/change-pin" element={
                      <ProtectedRoute>
                        <ChangePinScreen />
                      </ProtectedRoute>
                    } />
                    <Route path="/wallet" element={
                      WALLET_ENABLED ? (
                        <ProtectedRoute>
                          <WalletScreen />
                        </ProtectedRoute>
                      ) : (
                        <Navigate to="/" replace />
                      )
                    } />
                    <Route path="/topup" element={
                      WALLET_ENABLED ? (
                        <ProtectedRoute>
                          <TopUpScreen />
                        </ProtectedRoute>
                      ) : (
                        <Navigate to="/" replace />
                      )
                    } />
                    <Route path="/preferences" element={
                      <ProtectedRoute>
                        <PreferencesScreen />
                      </ProtectedRoute>
                    } />
                    <Route path="*" element={<NotFoundScreen />} />
                  </Routes>
                </Suspense>
              </RouteSurface>
              </Router>
          </CartProvider>
        </FoodProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
