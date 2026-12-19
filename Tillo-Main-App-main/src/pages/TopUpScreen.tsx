import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ExternalLink,
  RefreshCw,
  Clock,
  ShieldCheck,
  CheckCircle,
  Zap
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import Header from '../components/Header';
import tokenImage from '../assets/display_ritz.webp';
import {
  fetchRitzBalance,
  openRitzRechargePortal,
} from '../utils/ritz';
import './TopUpScreen.css';
import './WalletMotion.css';

const TopUpScreen: React.FC = () => {
  const navigate = useNavigate();
  const { user, refreshUser } = useAuth();
  const [balance, setBalance] = useState<number>(0);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date());
  const [notice, setNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const presets = [50, 100, 200, 500];

  useEffect(() => {
    loadBalance();
  }, [user]);

  // When returning to this tab after recharging on the Ritz portal, auto-refresh balance
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        loadBalance(true);
      }
    };
    const handleFocus = () => loadBalance(true);
    window.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('focus', handleFocus);
    return () => {
      window.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('focus', handleFocus);
    };
  }, [user]);

  const loadBalance = async (silent = false) => {
    if (!user) return;
    if (!silent) {
      setIsRefreshing(true);
      setErrorMsg(null);
    }
    try {
      const liveBalance = await fetchRitzBalance(user.mobileNumber || '', user.id);
      setBalance(liveBalance);
      setLastUpdated(new Date());
      if (!silent) {
        await refreshUser();
      }
    } catch (err) {
      console.error('Failed to refresh Ritz balance:', err);
      if (!silent) {
        setErrorMsg('Unable to sync live balance right now. Please try again in a moment.');
      }
    } finally {
      if (!silent) setIsRefreshing(false);
    }
  };

  const handleOpenRecharge = (amountPreset?: number) => {
    const result = openRitzRechargePortal(
      user?.mobileNumber || '',
      user?.name,
      user ? (user.collegeId || String(user.id)) : undefined,
      amountPreset
    );
    if (result.openedInNewTab) {
      setNotice('RITZ Recharge Portal opened in a new tab. After completing payment, return here and tap "Refresh Balance".');
    }
  };

  return (
    <div className="container topup-page">
      <Header title="Ritz Token Wallet" showCart={false} />

      <main className="safe-area-bottom">
        <button onClick={() => navigate(-1)} className="topup-back-btn">
          <ArrowLeft size={16} />
          <span>Back to Menu</span>
        </button>

        {/* Hero Balance Card */}
        <div className="topup-balance-card">
          <div className="topup-balance-header">
            <span className="balance-label">Current Balance</span>
            <button
              onClick={() => loadBalance(false)}
              className="refresh-balance-icon-btn"
              disabled={isRefreshing}
              aria-busy={isRefreshing}
              title="Refresh Balance"
            >
              <RefreshCw size={15} className={isRefreshing ? 'spin-animation' : ''} />
            </button>
          </div>

          <div className="balance-amount" aria-live="polite" aria-atomic="true">
            <img src={tokenImage} alt="Ritz Token" style={{ width: 38, height: 38, objectFit: 'contain' }} />
            <span key={balance}>₹{balance.toLocaleString()}</span>
          </div>

          <div className="balance-meta-row" key={lastUpdated.getTime()}>
            <Clock size={12} />
            <span>Last synchronized: {lastUpdated.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
          </div>
        </div>

        {/* Seamless Info Card */}
        <div className="topup-info-box">
          <div className="info-icon">
            <Zap size={20} />
          </div>
          <div className="info-content">
            <span className="info-title">Recharge on RITZ</span>
            <span className="info-desc">
              Recharge with UPI, cards, or netbanking on RITZ. Your phone number auto-authenticates without passwords.
            </span>
          </div>
        </div>

        {errorMsg && (
          <div
            style={{
              padding: '12px 14px',
              borderRadius: '14px',
              background: 'rgba(239, 68, 68, 0.08)',
              border: '1px solid rgba(239, 68, 68, 0.25)',
              color: '#dc2626',
              fontSize: '0.82rem',
              marginBottom: '16px',
              lineHeight: 1.45
            }}
          >
            {errorMsg}
          </div>
        )}

        {notice && (
          <div
            className="topup-portal-notice"
            role="status"
            style={{
              padding: '12px 14px',
              borderRadius: '14px',
              background: 'var(--accent-soft)',
              border: '1px solid var(--accent-border)',
              color: 'var(--text-dark)',
              fontSize: '0.82rem',
              marginBottom: '16px',
              display: 'flex',
              alignItems: 'flex-start',
              gap: '10px',
              lineHeight: 1.45
            }}
          >
            <CheckCircle size={16} style={{ flexShrink: 0, marginTop: 2, color: 'var(--accent-dark)' }} />
            <span>{notice}</span>
          </div>
        )}

        {/* Quick Amount Suggestion Card */}
        <div className="topup-presets-card">
          <span className="presets-label">Popular Top Up Amounts</span>
          <div className="presets-grid">
            {presets.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => handleOpenRecharge(preset)}
                className="preset-chip"
              >
                +₹{preset}
              </button>
            ))}
          </div>
        </div>

        {/* Action Buttons */}
        <button
          type="button"
          onClick={() => handleOpenRecharge()}
          className="topup-primary-action"
        >
          <ExternalLink size={18} />
          <span>Open RITZ Recharge Portal</span>
        </button>

        <button
          type="button"
          onClick={() => loadBalance(false)}
          className="topup-verify-action"
          disabled={isRefreshing}
          aria-busy={isRefreshing}
        >
          <RefreshCw size={15} className={isRefreshing ? 'spin-animation' : ''} />
          <span>{isRefreshing ? 'Checking balance...' : 'I completed payment, refresh balance'}</span>
        </button>

        <div className="topup-security-footer">
          <ShieldCheck size={14} color="var(--primary)" />
          <span>1 RITZ token = ₹1.00</span>
        </div>
      </main>
    </div>
  );
};

export default TopUpScreen;
