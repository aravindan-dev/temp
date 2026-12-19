import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Wallet,
  PlusCircle,
  RefreshCw,
  ExternalLink,
  ShieldCheck
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import Header from '../components/Header';
import BottomNav from '../components/BottomNav';
import tokenImage from '../assets/display_ritz.webp';
import './WalletScreen.css';
import './WalletMotion.css';
import { getApiBaseUrl } from '../utils/api';
import {
  fetchRitzBalance,
  openRitzRechargePortal,
  authHeaders
} from '../utils/ritz';

interface Transaction {
  id: number;
  amount: number;
  type: 'TOPUP' | 'SPEND' | 'REFUND';
  description: string;
  timestamp: string;
  referenceId: string;
}

const WalletScreen: React.FC = () => {
  const navigate = useNavigate();
  const { user, refreshUser } = useAuth();
  const [balance, setBalance] = useState<number>(0);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [balanceError, setBalanceError] = useState<string | null>(null);
  const [portalNotice, setPortalNotice] = useState<string | null>(null);

  // Coupon States
  const [couponCode, setCouponCode] = useState('');
  const [redeemStatus, setRedeemStatus] = useState<{ type: 'success' | 'error' | null; message: string }>({ type: null, message: '' });
  const [isRedeeming, setIsRedeeming] = useState(false);

  useEffect(() => {
    if (user) {
      fetchWalletData();
    }
  }, [user]);

  // When returning to tab, auto-refresh balance and transactions
  useEffect(() => {
    const syncOnReturn = () => {
      if (!user) return;
      fetchRitzBalance(user.mobileNumber || '', user.id)
        .then((b) => {
          setBalance(b);
          setBalanceError(null);
        })
        .catch(() => {});
      fetch(`${getApiBaseUrl()}/api/wallet/transactions/${user.id}`, {
        headers: authHeaders()
      })
        .then((res) => (res.ok ? res.json() : null))
        .then((txData) => {
          if (Array.isArray(txData)) setTransactions(txData);
        })
        .catch(() => {});
    };
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        syncOnReturn();
      }
    };
    window.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('focus', syncOnReturn);
    return () => {
      window.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('focus', syncOnReturn);
    };
  }, [user]);

  const fetchWalletData = async () => {
    if (!user) return;
    try {
      setIsLoading(true);
      setBalanceError(null);

      try {
        const liveBal = await fetchRitzBalance(user.mobileNumber || '', user.id);
        setBalance(liveBal);
      } catch {
        setBalanceError('Unable to sync live balance. Showing last known balance.');
      }

      // Fetch transactions from POS backend
      const txRes = await fetch(`${getApiBaseUrl()}/api/wallet/transactions/${user.id}`, {
        headers: authHeaders()
      });
      if (txRes.ok) {
        const txData = await txRes.json();
        setTransactions(Array.isArray(txData) ? txData : []);
      }
    } catch (error) {
      console.error('Error fetching wallet data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const refreshBalance = async () => {
    if (!user) return;
    setIsRefreshing(true);
    setBalanceError(null);
    try {
      const b = await fetchRitzBalance(user.mobileNumber || '', user.id);
      setBalance(b);
      await refreshUser();
    } catch (e) {
      console.error(e);
      setBalanceError('Could not refresh balance right now. Please try again.');
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleRedeemCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponCode.trim()) return;

    try {
      setIsRedeeming(true);
      setRedeemStatus({ type: null, message: '' });

      const response = await fetch(`${getApiBaseUrl()}/api/coupons/redeem`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({
          code: couponCode.trim(),
          userId: user?.id
        })
      });

      const data = await response.json();
      if (response.ok && data.success) {
        setRedeemStatus({
          type: 'success',
          message: data.message || `Successfully redeemed coupon code!`
        });
        setCouponCode('');
        await fetchWalletData();
        await refreshUser();
      } else {
        setRedeemStatus({
          type: 'error',
          message: data.message || 'Failed to redeem coupon.'
        });
      }
    } catch (error) {
      console.error('Error redeeming coupon:', error);
      setRedeemStatus({
        type: 'error',
        message: 'Something went wrong. Please try again.'
      });
    } finally {
      setIsRedeeming(false);
    }
  };

  const handleOpenRechargePortal = () => {
    if (!user) {
      navigate('/topup');
      return;
    }
    const result = openRitzRechargePortal(
      user.mobileNumber || '',
      user.name,
      user.collegeId || String(user.id)
    );
    if (result.openedInNewTab) {
      setPortalNotice('RITZ Recharge Portal opened in a new tab. Your balance will refresh automatically when you return.');
    }
  };

  return (
    <div className="container wallet-page">
      <Header title="My Wallet" showCart={false} />
      
      <main className="safe-area-bottom">
        {/* Balance Card */}
        <div className="wallet-balance-card">
          <div className="wallet-balance-header">
            <div className="wallet-balance-header-left">
              <span className="wallet-balance-label">Ritz Token Balance</span>
              <span className="wallet-status-pill">Active</span>
            </div>
            <button
              onClick={refreshBalance}
              className="wallet-refresh-btn"
              disabled={isRefreshing}
              aria-busy={isRefreshing}
              title="Refresh Balance"
            >
              <RefreshCw size={15} className={isRefreshing ? 'spin-animation' : ''} />
            </button>
          </div>

          <div className="wallet-balance-display" aria-live="polite" aria-atomic="true">
            <img src={tokenImage} alt="Ritz Token" className="wallet-token-image" />
            <span className="wallet-balance-symbol">₹</span>
            <span className="wallet-balance-value" key={balance}>
              {balance.toLocaleString()}
            </span>
          </div>

          <div className="wallet-balance-rate">
            Official Campus Digital Currency · 1 RITZ = ₹1.00
          </div>

          <div className="wallet-actions-row">
            <button 
              onClick={handleOpenRechargePortal}
              className="wallet-primary-btn"
            >
              <ExternalLink size={16} />
              <span>Recharge on RITZ</span>
            </button>
            <button 
              onClick={() => navigate('/topup')}
              className="wallet-secondary-btn"
            >
              <PlusCircle size={16} />
              <span>Details</span>
            </button>
          </div>
        </div>

        {/* Seamless Notice Card */}
        {(portalNotice || balanceError) && (
          <div
            className="wallet-notice-card"
            style={{
              marginBottom: '14px',
              borderColor: balanceError ? 'rgba(239, 68, 68, 0.35)' : undefined
            }}
          >
            <div className="wallet-notice-icon">
              <ShieldCheck size={20} />
            </div>
            <div className="wallet-notice-text">
              <strong>{balanceError ? 'Sync Notice' : 'Recharge In Progress'}</strong>
              {balanceError || portalNotice}
            </div>
          </div>
        )}

        <div className="wallet-notice-card">
          <div className="wallet-notice-icon">
            <ShieldCheck size={20} />
          </div>
          <div className="wallet-notice-text">
            <strong>Automatic balance updates</strong>
            Recharging on RITZ automatically syncs tokens directly with your student mobile number.
          </div>
        </div>

        {/* Redeem Coupon Card */}
        <div className="wallet-coupon-card">
          <h4>Redeem a coupon</h4>
          <p>Have an event or promotion code? Claim it to credit tokens instantly.</p>

          <form onSubmit={handleRedeemCoupon} className="coupon-form">
            <div className="coupon-input-row">
              <input
                type="text"
                aria-label="Coupon code"
                placeholder="Enter Code (e.g. FEST2026)"
                value={couponCode}
                onChange={(e) => setCouponCode(e.target.value)}
                disabled={isRedeeming}
                className="coupon-input"
              />
              <button
                type="submit"
                disabled={isRedeeming || !couponCode.trim()}
                className="coupon-apply-btn"
                aria-busy={isRedeeming}
              >
                {isRedeeming ? 'Applying...' : 'Apply'}
              </button>
            </div>

            {redeemStatus.message && (
              <div className={`coupon-status-msg ${redeemStatus.type}`} role="status">
                {redeemStatus.message}
              </div>
            )}
          </form>
        </div>

        {/* Transactions List */}
        <div className="wallet-transactions-section">
          <div className="wallet-transactions-header">
            <span>Recent Activity</span>
          </div>

          {isLoading ? (
            <div className="wallet-loading-state" role="status">
              Loading transactions...
            </div>
          ) : transactions.length === 0 ? (
            <div className="wallet-empty-state">
              No transactions yet. Recharge your wallet on RITZ to get started!
            </div>
          ) : (
            <div className="wallet-transactions-list">
              {transactions.map((tx) => {
                const isCredit = tx.type === 'TOPUP' || tx.type === 'REFUND';
                return (
                  <div key={tx.id} className="wallet-tx-card">
                    <div className="wallet-tx-left">
                      <div className={`wallet-tx-icon ${isCredit ? 'credit' : 'debit'}`}>
                        <Wallet size={16} />
                      </div>
                      <div className="wallet-tx-info">
                        <div className="wallet-tx-description">
                          {tx.description || (tx.type === 'TOPUP' ? 'Wallet Top Up' : tx.type === 'REFUND' ? 'Refund' : 'Order Payment')}
                        </div>
                        <div className="wallet-tx-meta">
                          <span>{new Date(tx.timestamp).toLocaleDateString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>
                          {tx.referenceId && <span className="wallet-tx-ref">• {tx.referenceId}</span>}
                        </div>
                      </div>
                    </div>
                    <div className={`wallet-tx-amount ${isCredit ? 'credit' : 'debit'}`}>
                      {isCredit ? '+' : '-'}₹{tx.amount.toLocaleString()}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </main>

      <BottomNav />
    </div>
  );
};

export default WalletScreen;
