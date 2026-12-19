/* eslint-disable @typescript-eslint/no-explicit-any */
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Lock, UserCheck, ArrowRight } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import ritSpotLogo from '../assets/rit-spot-logo.png';
import ritLogo from '../assets/RIT_Logo.webp';
import './LoginScreen.css';

declare global {
  interface Window {
    google: any;
  }
}

const decodeJwtPayload = (token: string): { email?: string; name?: string } | null => {
  try {
    const base64Url = token.split('.')[1];
    if (!base64Url) return null;
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
    const json = decodeURIComponent(
      atob(padded)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    return JSON.parse(json);
  } catch {
    return null;
  }
};

const LoginScreen: React.FC = () => {
  const navigate = useNavigate();
  const { loginWithGoogle, loginAsGuest } = useAuth();

  const googleButtonRef = useRef<HTMLDivElement>(null);
  const [gisLoaded, setGisLoaded] = useState(() => typeof window.google?.accounts?.id !== 'undefined');

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSuspended, setIsSuspended] = useState(false);

  // First-time registration flow states
  const [showMobilePrompt, setShowMobilePrompt] = useState(false);
  const [pendingIdToken, setPendingIdToken] = useState('');
  const [pendingAccountType, setPendingAccountType] = useState<'student' | 'faculty' | 'other'>('other');
  const [mobileNumber, setMobileNumber] = useState('');
  const [collegeId, setCollegeId] = useState('');

  // Guest login flow states
  const [showGuestPrompt, setShowGuestPrompt] = useState(false);
  const [guestName, setGuestName] = useState('');
  const [guestMobile, setGuestMobile] = useState('');

  const handleGoogleCredentialResponse = useCallback(
    async (response: { credential?: string }) => {
      if (!response?.credential) {
        setError('Google Sign-In failed: no credential returned.');
        return;
      }

      setIsLoading(true);
      setError(null);

      try {
        const payload = decodeJwtPayload(response.credential);
        if (!payload?.email) {
          setError('No email found in Google Account.');
          return;
        }

        const cleanEmail = payload.email.trim().toLowerCase();
        const domain = cleanEmail.split('@')[1] || '';
        const detectedType: 'student' | 'faculty' | 'other' =
          domain === 'ritchennai.edu.in'
            ? 'faculty'
            : domain.endsWith('.ritchennai.edu.in')
            ? 'student'
            : 'other';

        const backendResult = await loginWithGoogle(response.credential);
        if (backendResult.success) {
          navigate('/');
        } else if (backendResult.needsMobileNumber) {
          setPendingIdToken(response.credential);
          setPendingAccountType(detectedType);
          setCollegeId('');
          setShowMobilePrompt(true);
        } else if (backendResult.isSuspended) {
          setIsSuspended(true);
        } else {
          setError(backendResult.message);
        }
      } catch (err: any) {
        console.error(err);
        setError(err.message || 'Failed to authenticate with Google');
      } finally {
        setIsLoading(false);
      }
    },
    [loginWithGoogle, navigate]
  );

  useEffect(() => {
    if (typeof window.google?.accounts?.id !== 'undefined') {
      setGisLoaded(true);
      return;
    }

    // Dynamically load Google Identity Services SDK
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = () => setGisLoaded(true);
    script.onerror = () => setError('Failed to load Google Sign-In. Please refresh and try again.');
    document.body.appendChild(script);

    return () => {
      if (document.body.contains(script)) {
        document.body.removeChild(script);
      }
    };
  }, []);

  useEffect(() => {
    if (!gisLoaded || showMobilePrompt || showGuestPrompt) return;
    if (!googleButtonRef.current || typeof window.google?.accounts?.id === 'undefined') return;

    window.google.accounts.id.initialize({
      client_id:
        import.meta.env.VITE_GOOGLE_CLIENT_ID ||
        '210398161723-c9nlu11udf77sf5ehr4gkfiire6l4ikh.apps.googleusercontent.com',
      callback: handleGoogleCredentialResponse,
    });

    const renderGoogleBtn = () => {
      if (!googleButtonRef.current || typeof window.google?.accounts?.id === 'undefined') return;
      const parentWidth = googleButtonRef.current.parentElement?.clientWidth || window.innerWidth - 64;
      const buttonWidth = Math.min(320, Math.max(200, Math.floor(parentWidth)));
      googleButtonRef.current.innerHTML = '';
      window.google.accounts.id.renderButton(googleButtonRef.current, {
        type: 'standard',
        theme: 'outline',
        size: 'large',
        shape: 'pill',
        text: 'signin_with',
        width: buttonWidth,
      });
    };

    renderGoogleBtn();

    let resizeTimer: number | undefined;
    const handleResize = () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(renderGoogleBtn, 150);
    };
    window.addEventListener('resize', handleResize);
    return () => {
      window.clearTimeout(resizeTimer);
      window.removeEventListener('resize', handleResize);
    };
  }, [gisLoaded, showMobilePrompt, showGuestPrompt, handleGoogleCredentialResponse]);

  const handleMobileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^[0-9]{10}$/.test(mobileNumber)) {
      setError('Please enter a valid 10-digit mobile number');
      return;
    }
    if (pendingAccountType === 'student' && !collegeId.trim()) {
      setError('Please enter your RIT Roll Number');
      return;
    }
    if (pendingAccountType === 'faculty' && !collegeId.trim()) {
      setError('Please enter your Staff ID');
      return;
    }

    setIsLoading(true);
    setError(null);
    try {
      const cleanedCollegeId = collegeId.trim().toUpperCase();
      const backendResult = await loginWithGoogle(
        pendingIdToken,
        mobileNumber,
        pendingAccountType !== 'other' ? cleanedCollegeId : undefined
      );
      if (backendResult.success) {
        if (pendingAccountType !== 'other' && cleanedCollegeId) {
          localStorage.setItem('tillo_roll_number', cleanedCollegeId);
        } else {
          localStorage.removeItem('tillo_roll_number');
        }
        navigate('/');
      } else if (backendResult.isSuspended) {
        setIsSuspended(true);
      } else {
        setError(backendResult.message);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Registration failed');
    } finally {
      setIsLoading(false);
    }
  };

  const handleGuestLogin = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();

    const cleanMobile = guestMobile.replace(/[^0-9]/g, '').slice(0, 10);
    if (cleanMobile.length !== 10) {
      setError('Please enter a valid 10-digit mobile number');
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const finalName = guestName.trim();
      const finalMobile = cleanMobile;
      const result = await loginAsGuest(finalName || undefined, finalMobile || undefined);
      if (result.success) {
        navigate('/');
      } else if (result.isSuspended) {
        setIsSuspended(true);
      } else {
        setError(result.message);
      }
    } catch (err: any) {
      setError(err.message || 'Guest login failed');
    } finally {
      setIsLoading(false);
    }
  };

  const handleQuickGuestClick = async () => {
    setError(null);
    const savedRaw = localStorage.getItem('saved_guest_profile');
    if (savedRaw) {
      try {
        const saved = JSON.parse(savedRaw) as { name?: string; mobileNumber?: string };
        if (saved?.mobileNumber && /^[0-9]{10}$/.test(saved.mobileNumber)) {
          setIsLoading(true);
          const result = await loginAsGuest(saved.name, saved.mobileNumber);
          setIsLoading(false);
          if (result.success) {
            navigate('/');
            return;
          }
          if (result.isSuspended) {
            setIsSuspended(true);
            return;
          }
        }
      } catch {
        // Fallback to prompt if saved data is malformed
      }
    }
    setShowGuestPrompt(true);
  };

  return (
    <div className="container login-page">
      <div className="mesh-gradient-bg"></div>

      <div className="login-desktop-shell">
        <div className="login-content">
          <div className="login-card animate-slideUp">
          <div className="login-header-logo flex flex-col items-center justify-center">
            <img src={ritSpotLogo} alt="RIT Spot Logo" className="tillo-logo" style={{ borderRadius: '16px' }} />
          </div>

          <div className="login-header">
            <h1 className="login-title">
              {showMobilePrompt ? 'Almost Done!' : showGuestPrompt ? 'Visitor Access' : 'Welcome to RIT Canteen'}
            </h1>
            <p className="login-subtitle">
              {showMobilePrompt
                ? 'Enter your mobile number to complete registration'
                : showGuestPrompt
                ? 'Visiting RIT Campus? Order food seamlessly without college credentials'
                : 'Sign in to your canteen account using Google Auth'}
            </p>
          </div>

          {error && <div className="error-message">{error}</div>}

          {showMobilePrompt ? (
            <form onSubmit={handleMobileSubmit} className="login-form">
              <div className="form-group">
                <label>Mobile Number</label>
                <div className="input-wrapper">
                  <input
                    type="tel"
                    placeholder="10-digit mobile number"
                    value={mobileNumber}
                    onChange={(e) => setMobileNumber(e.target.value.replace(/[^0-9]/g, '').slice(0, 10))}
                    disabled={isLoading}
                    style={{ paddingLeft: '16px' }}
                  />
                </div>
              </div>
              {pendingAccountType === 'student' && (
                <div className="form-group">
                  <label>Roll Number *</label>
                  <div className="input-wrapper">
                    <input
                      type="text"
                      placeholder="e.g. 240308"
                      value={collegeId}
                      onChange={(e) => setCollegeId(e.target.value.toUpperCase())}
                      disabled={isLoading}
                      required
                      style={{ paddingLeft: '16px' }}
                    />
                  </div>
                </div>
              )}
              {pendingAccountType === 'faculty' && (
                <div className="form-group">
                  <label>Staff ID *</label>
                  <div className="input-wrapper">
                    <input
                      type="text"
                      placeholder="Enter your Staff ID"
                      value={collegeId}
                      onChange={(e) => setCollegeId(e.target.value.toUpperCase())}
                      disabled={isLoading}
                      required
                      style={{ paddingLeft: '16px' }}
                    />
                  </div>
                </div>
              )}
              <button 
                type="submit" 
                className="login-button w-full"
                disabled={
                  isLoading ||
                  mobileNumber.length !== 10 ||
                  (pendingAccountType !== 'other' && !collegeId.trim())
                }
              >
                {isLoading ? <div className="loading-dots"><span>.</span><span>.</span><span>.</span></div> : 'Register Account'}
              </button>
              <button 
                type="button" 
                className="back-to-mobile"
                onClick={() => { setShowMobilePrompt(false); setError(null); }}
                disabled={isLoading}
                style={{ background: 'none', border: 'none', cursor: 'pointer' }}
              >
                Cancel
              </button>
            </form>
          ) : showGuestPrompt ? (
            <form onSubmit={(e) => handleGuestLogin(e)} className="login-form">
              <div className="form-group">
                <label>Visitor Name (Optional)</label>
                <div className="input-wrapper">
                  <input
                    type="text"
                    placeholder="Your Name (e.g. Visitor)"
                    value={guestName}
                    onChange={(e) => setGuestName(e.target.value)}
                    disabled={isLoading}
                    style={{ paddingLeft: '16px' }}
                  />
                </div>
              </div>

              <div className="form-group">
                <label>Mobile Number *</label>
                <div className="input-wrapper">
                  <input
                    type="tel"
                    placeholder="Enter 10-digit mobile number"
                    value={guestMobile}
                    onChange={(e) => setGuestMobile(e.target.value.replace(/[^0-9]/g, '').slice(0, 10))}
                    disabled={isLoading}
                    required
                    style={{ paddingLeft: '16px' }}
                  />
                </div>
                <span className="guest-input-hint">
                  Your mobile number is used to save and track your orders.
                </span>
              </div>

              <button
                type="submit"
                className="login-button w-full"
                disabled={isLoading || guestMobile.length !== 10}
              >
                {isLoading ? (
                  <div className="loading-dots"><span>.</span><span>.</span><span>.</span></div>
                ) : (
                  <span className="flex items-center justify-center gap-2">
                    <span>Continue as Guest</span>
                    <ArrowRight size={16} />
                  </span>
                )}
              </button>

              <button
                type="button"
                className="back-to-mobile"
                onClick={() => { setShowGuestPrompt(false); setError(null); }}
                disabled={isLoading}
                style={{ background: 'none', border: 'none', cursor: 'pointer' }}
              >
                Back to Sign In
              </button>
            </form>
          ) : (
            <div className="login-options-wrapper">
              <div className="google-signin-wrapper">
                {isLoading && (
                  <button className="google-login-btn" disabled>
                    <div className="loading-dots">
                      <span>.</span><span>.</span><span>.</span>
                    </div>
                  </button>
                )}
                <div
                  ref={googleButtonRef}
                  style={{ display: isLoading ? 'none' : 'flex', justifyContent: 'center' }}
                />
              </div>

              <div className="login-divider">
                <span>OR</span>
              </div>

              <button
                type="button"
                className="guest-login-btn"
                onClick={handleQuickGuestClick}
                disabled={isLoading}
              >
                <UserCheck size={18} className="guest-btn-icon" />
                <span>Log in as guest</span>
              </button>
            </div>
          )}
        </div>

        <div className="login-merchant-card animate-slideUp">
          <div className="merchant-info">
            <span className="merchant-label">Merchant Partner</span>
          </div>
          <img src={ritLogo} alt="RIT Logo" className="merchant-rit-logo" />
        </div>

        <div className="login-footer-info">
          <p>© 2026 Rajalakshmi Institute of Technology</p>
          <p>RIT Canteen · Campus Dining</p>
        </div>
        </div>
      </div>

      {isSuspended && (
        <div className="suspension-overlay">
          <div className="suspension-modal animate-zoomIn">
            <div className="suspension-icon">
              <Lock size={40} />
            </div>
            <h2>Account Suspended</h2>
            <p>Your access to the RIT Canteen platform has been restricted by an administrator.</p>
            <div className="suspension-details">
              <span>Please contact the Admin or Manager to resolve this issue.</span>
            </div>
            <button className="suspension-close-btn" onClick={() => setIsSuspended(false)}>
              Back to Login
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default LoginScreen;
