/* eslint-disable @typescript-eslint/no-explicit-any */
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Lock,
  UserRound,
  ArrowRight,
  ArrowLeft,
  Phone,
  IdCard,
  Mail,
  Eye,
  EyeOff,
  RotateCcw,
  LogIn,
  UserPlus,
  Coffee,
  UtensilsCrossed,
  Sun,
  Moon,
  ChevronDown,
  Info,
  BadgeCheck,
  KeyRound,
  CheckCircle2,
  Check,
  X,
} from 'lucide-react';
import { useAuth, type GeneralAccountType } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import ritOneEmblem from '../assets/rit-one-emblem.png';
import ritLogo from '../assets/RIT_Logo.webp';
import breakfast from '../assets/canteen-breakfast.webp';
import './LoginScreen.css';
import './AccountMotion.css';

declare global {
  interface Window {
    google: any;
  }
}

type AuthView = 'signin' | 'register' | 'forgot';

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

const SignInProgress = ({ label }: { label: string }) => (
  <span className="sign-in-progress" role="status">
    <span className="mobile-progress-label">{label}</span>
    <span className="loading-dots" aria-hidden="true">
      <span>.</span>
      <span>.</span>
      <span>.</span>
    </span>
  </span>
);

const GoogleGlyph: React.FC = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" style={{ flexShrink: 0 }}>
    <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z" />
    <path fill="#34A853" d="M12 24c3.3 0 6.08-1.09 8.1-2.96l-3.88-3.05c-1.1.74-2.51 1.18-4.22 1.18-3.25 0-6.01-2.2-7-5.16H1.01v3.14C3.05 21.2 7.2 24 12 24Z" />
    <path fill="#FBBC05" d="M5 14.01c-.25-.74-.39-1.54-.39-2.36 0-.82.14-1.62.39-2.36V6.15H1.01C.37 7.42 0 8.85 0 11.65s.37 4.23 1.01 5.5l3.99-3.14Z" />
    <path fill="#EA4335" d="M12 4.75c1.8 0 3.41.62 4.68 1.84l3.51-3.51C18.07 1.19 15.3 0 12 0 7.2 0 3.05 2.8 1.01 6.85l3.99 3.14c.99-2.96 3.75-5.24 7-5.24Z" />
  </svg>
);

const RitOneWordmark: React.FC = () => (
  <div className="rit-one-lockup">
    <div className="rit-one-wordmark" aria-label="RIT ONE">
      <span className="rit-one-letters">RIT</span>
      <span className="rit-one-letters">
        <span className="rit-one-power-o" aria-hidden="true">
          <span className="rit-one-power-ring" />
          <span className="rit-one-power-stem" />
        </span>
        <span className="sr-only">O</span>
        <span>N</span>
        <span className="rit-one-e">E</span>
      </span>
    </div>
    <span className="rit-one-tagline">Your Campus. One Platform.</span>
  </div>
);

const LoginScreen: React.FC = () => {
  const navigate = useNavigate();
  const {
    loginWithGoogle,
    loginAsGuest,
    signInWithCredentials,
    registerGeneralAccount,
    requestPasswordReset,
    resetPasswordWithCode,
  } = useAuth();
  const { theme, toggleTheme } = useTheme();

  const signInGoogleRef = useRef<HTMLDivElement>(null);
  const registerGoogleRef = useRef<HTMLDivElement>(null);
  const [gisLoaded, setGisLoaded] = useState(() => typeof window.google?.accounts?.id !== 'undefined');

  const [authView, setAuthView] = useState<AuthView>('signin');
  const [pending, setPending] = useState<'google' | 'guest' | 'register' | 'signin' | 'forgot' | null>(null);
  const isLoading = pending !== null;
  const [error, setError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [isSuspended, setIsSuspended] = useState(false);

  // Sign-In form states
  const [loginIdentifier, setLoginIdentifier] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [keepSignedIn, setKeepSignedIn] = useState(true);

  // Register form states (matching PSG iTech generalized pattern)
  const [regAccountType, setRegAccountType] = useState<GeneralAccountType>('student');
  const [accountTypeOpen, setAccountTypeOpen] = useState(false);
  const accountTypeRef = useRef<HTMLDivElement>(null);
  const [regName, setRegName] = useState('');
  const [regCollegeId, setRegCollegeId] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');
  const [showRegPassword, setShowRegPassword] = useState(false);
  const [showRegConfirm, setShowRegConfirm] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [policyModal, setPolicyModal] = useState<'terms' | 'privacy' | null>(null);

  // Forgot password states
  const [forgotStep, setForgotStep] = useState<'identify' | 'reset'>('identify');
  const [forgotIdentifier, setForgotIdentifier] = useState('');
  const [forgotCode, setForgotCode] = useState('');
  const [forgotDemoCode, setForgotDemoCode] = useState<string | null>(null);
  const [forgotTargetHint, setForgotTargetHint] = useState<string | null>(null);
  const [forgotNewPassword, setForgotNewPassword] = useState('');
  const [forgotConfirmPassword, setForgotConfirmPassword] = useState('');
  const [showForgotNew, setShowForgotNew] = useState(false);
  const [showForgotConfirm, setShowForgotConfirm] = useState(false);

  // Google first-time registration flow states
  const [showMobilePrompt, setShowMobilePrompt] = useState(false);
  const [pendingIdToken, setPendingIdToken] = useState('');
  const [pendingAccountType, setPendingAccountType] = useState<'student' | 'faculty' | 'other'>('other');
  const [mobileNumber, setMobileNumber] = useState('');
  const [collegeId, setCollegeId] = useState('');

  // Guest login flow states
  const [showGuestPrompt, setShowGuestPrompt] = useState(false);
  const [guestName, setGuestName] = useState('');
  const [guestMobile, setGuestMobile] = useState('');

  const switchAuthView = (nextView: AuthView) => {
    setAuthView(nextView);
    setShowMobilePrompt(false);
    setShowGuestPrompt(false);
    setError(null);
    setStatusMessage(null);
    if (nextView === 'forgot') {
      setForgotStep('identify');
      setForgotCode('');
      setForgotDemoCode(null);
      setForgotTargetHint(null);
      setForgotNewPassword('');
      setForgotConfirmPassword('');
    }
  };

  const handleGoogleCredentialResponse = useCallback(
    async (response: { credential?: string }) => {
      if (!response?.credential) {
        setError('Google Sign-In failed: no credential returned.');
        return;
      }

      setPending('google');
      setError(null);
      setStatusMessage(null);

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

        const backendResult = await loginWithGoogle(response.credential, undefined, undefined, keepSignedIn);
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
        setPending(null);
      }
    },
    [loginWithGoogle, navigate, keepSignedIn]
  );

  useEffect(() => {
    if (typeof window.google?.accounts?.id !== 'undefined') {
      setGisLoaded(true);
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = () => setGisLoaded(true);
    script.onerror = () => setError('Failed to load Google Sign-In. You can still sign in with your account or as a guest.');
    document.body.appendChild(script);

    return () => {
      if (document.body.contains(script)) {
        document.body.removeChild(script);
      }
    };
  }, []);

  const showGoogleHost = !showMobilePrompt && !showGuestPrompt && (authView === 'signin' || authView === 'register');

  useEffect(() => {
    if (!gisLoaded || !showGoogleHost) return;
    const activeRef = authView === 'register' ? registerGoogleRef : signInGoogleRef;
    if (!activeRef.current || typeof window.google?.accounts?.id === 'undefined') return;

    window.google.accounts.id.initialize({
      client_id:
        import.meta.env.VITE_GOOGLE_CLIENT_ID ||
        '210398161723-c9nlu11udf77sf5ehr4gkfiire6l4ikh.apps.googleusercontent.com',
      callback: handleGoogleCredentialResponse,
    });

    const renderGoogleBtn = () => {
      if (!activeRef.current || typeof window.google?.accounts?.id === 'undefined') return;
      const hostEl = activeRef.current.parentElement || activeRef.current;
      const parentWidth = Math.floor(hostEl.getBoundingClientRect().width || window.innerWidth - 48);
      if (parentWidth <= 0) return;
      const buttonWidth = Math.min(400, Math.max(200, parentWidth));
      activeRef.current.innerHTML = '';
      window.google.accounts.id.renderButton(activeRef.current, {
        type: 'standard',
        theme: theme === 'dark' ? 'filled_black' : 'outline',
        size: 'large',
        shape: 'rectangular',
        logo_alignment: 'center',
        text: authView === 'register' ? 'signup_with' : 'signin_with',
        width: buttonWidth,
      });
    };

    const rafId = window.requestAnimationFrame(renderGoogleBtn);

    let resizeObserver: ResizeObserver | undefined;
    let resizeTimer: number | undefined;
    const scheduleRender = () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(renderGoogleBtn, 120);
    };

    if (typeof ResizeObserver !== 'undefined' && activeRef.current?.parentElement) {
      resizeObserver = new ResizeObserver(scheduleRender);
      resizeObserver.observe(activeRef.current.parentElement);
    }
    window.addEventListener('resize', scheduleRender);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(resizeTimer);
      resizeObserver?.disconnect();
      window.removeEventListener('resize', scheduleRender);
    };
  }, [gisLoaded, showGoogleHost, authView, theme, handleGoogleCredentialResponse]);

  const handleCredentialsSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setStatusMessage(null);
    setPending('signin');

    try {
      const result = await signInWithCredentials(loginIdentifier, loginPassword, keepSignedIn);
      if (result.success) {
        navigate('/');
      } else if (result.isSuspended) {
        setIsSuspended(true);
      } else {
        setError(result.message);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to sign in');
    } finally {
      setPending(null);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setStatusMessage(null);

    if (regPassword !== regConfirmPassword) {
      setError('Passwords do not match. Please re-enter carefully.');
      return;
    }
    if (!acceptedTerms) {
      setError('Please accept the Terms & Conditions and Privacy Policy to continue.');
      return;
    }

    setPending('register');
    try {
      const result = await registerGeneralAccount({
        accountType: regAccountType,
        name: regName,
        collegeId: regAccountType === 'external' ? undefined : regCollegeId,
        email: regEmail,
        mobileNumber: regPhone,
        password: regPassword,
        keepSignedIn,
      });
      if (result.success) {
        navigate('/');
      } else if (result.isSuspended) {
        setIsSuspended(true);
      } else {
        setError(result.message);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Registration failed');
    } finally {
      setPending(null);
    }
  };

  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setStatusMessage(null);
    setPending('forgot');

    try {
      if (forgotStep === 'identify') {
        const res = await requestPasswordReset(forgotIdentifier);
        if (res.success) {
          setForgotDemoCode(res.verificationCode || null);
          setForgotTargetHint(res.targetHint || null);
          setForgotStep('reset');
        } else {
          setError(res.message);
        }
      } else {
        if (forgotNewPassword !== forgotConfirmPassword) {
          setError('New passwords do not match.');
          return;
        }
        const res = await resetPasswordWithCode(forgotIdentifier, forgotCode, forgotNewPassword);
        if (res.success) {
          const restoredId = forgotIdentifier.trim();
          switchAuthView('signin');
          setLoginIdentifier(restoredId);
          setLoginPassword('');
          setStatusMessage(res.message);
        } else {
          setError(res.message);
        }
      }
    } finally {
      setPending(null);
    }
  };

  const handleMobileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^[0-9]{10}$/.test(mobileNumber)) {
      setError('Please enter a valid 10-digit mobile number');
      return;
    }
    if (pendingAccountType === 'student' && !collegeId.trim()) {
      setError('Please enter your Roll Number');
      return;
    }
    if (pendingAccountType === 'faculty' && !collegeId.trim()) {
      setError('Please enter your Staff ID');
      return;
    }

    setPending('register');
    setError(null);
    try {
      const cleanedCollegeId = collegeId.trim().toUpperCase();
      const backendResult = await loginWithGoogle(
        pendingIdToken,
        mobileNumber,
        pendingAccountType !== 'other' ? cleanedCollegeId : undefined,
        keepSignedIn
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
      setPending(null);
    }
  };

  const handleGuestLogin = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();

    const cleanMobile = guestMobile.replace(/[^0-9]/g, '').slice(0, 10);
    if (cleanMobile.length !== 10) {
      setError('Please enter a valid 10-digit mobile number');
      return;
    }

    setPending('guest');
    setError(null);

    try {
      const finalName = guestName.trim();
      const finalMobile = cleanMobile;
      const result = await loginAsGuest(finalName || undefined, finalMobile || undefined, keepSignedIn);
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
      setPending(null);
    }
  };

  const handleQuickGuestClick = async () => {
    setError(null);
    const savedRaw = localStorage.getItem('saved_guest_profile');
    if (savedRaw) {
      try {
        const saved = JSON.parse(savedRaw) as { name?: string; mobileNumber?: string };
        if (saved?.mobileNumber && /^[0-9]{10}$/.test(saved.mobileNumber)) {
          setPending('guest');
          const result = await loginAsGuest(saved.name, saved.mobileNumber, keepSignedIn);
          setPending(null);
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
        setPending(null);
      }
    }
    setShowGuestPrompt(true);
  };

  const needsCollegeId = pendingAccountType !== 'other';

  const accountTypeOptions: { value: GeneralAccountType; label: string }[] = [
    { value: 'student', label: 'Student' },
    { value: 'faculty', label: 'Faculty / Staff' },
    { value: 'external', label: 'General / Visitor' },
  ];
  const activeAccountTypeLabel =
    accountTypeOptions.find((o) => o.value === regAccountType)?.label ?? 'Student';

  useEffect(() => {
    if (!accountTypeOpen) return;
    const handleOutsideClick = (event: MouseEvent) => {
      if (accountTypeRef.current && !accountTypeRef.current.contains(event.target as Node)) {
        setAccountTypeOpen(false);
      }
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setAccountTypeOpen(false);
    };
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [accountTypeOpen]);

  const handleThemeToggle = (event: React.MouseEvent<HTMLButtonElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    const endRadius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y)
    );

    const doc = document as Document & {
      startViewTransition?: (callback: () => void) => { ready: Promise<void> };
    };

    if (
      !doc.startViewTransition ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      toggleTheme();
      return;
    }

    const transition = doc.startViewTransition(() => {
      toggleTheme();
    });

    transition.ready
      .then(() => {
        document.documentElement.animate(
          {
            clipPath: [
              `circle(0px at ${x}px ${y}px)`,
              `circle(${endRadius}px at ${x}px ${y}px)`,
            ],
          },
          {
            duration: 520,
            easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
            pseudoElement: '::view-transition-new(root)',
          }
        );
      })
      .catch(() => {
        // Ignore aborted view transitions
      });
  };

  const isRegisterActive = authView === 'register' && !showMobilePrompt && !showGuestPrompt;
  const showSignInHeader = showMobilePrompt || showGuestPrompt || authView === 'forgot';
  const signInHeaderTitle = showMobilePrompt
    ? 'Complete Profile'
    : showGuestPrompt
    ? 'Guest Access'
    : authView === 'forgot'
    ? forgotStep === 'identify'
      ? 'Forgot Password'
      : 'Reset Password'
    : '';
  const signInHeaderSubtitle = showMobilePrompt
    ? 'Enter your details to finish setting up your RIT ONE account.'
    : showGuestPrompt
    ? 'Continue as a campus visitor with your mobile number.'
    : authView === 'forgot'
    ? forgotStep === 'identify'
      ? 'Enter your roll number or email to receive a reset code.'
      : 'Enter the 6-digit verification code and choose a new password.'
    : '';

  return (
    <div className="container login-page">
      <div className="mesh-gradient-bg" aria-hidden="true" />

      <div className="login-page-stage">
        <div className="login-border-shell">
          <div className={`login-desktop-shell ${isRegisterActive ? 'is-register' : ''}`}>
            {/* Dual Diagonal Curtain (Clean RIT ONE Blue gradient) */}
            <div className="curved-shape" aria-hidden="true" />
            <div className="curved-shape2" aria-hidden="true" />

            {/* Sign-In / Forgot / Guest / Mobile Auth Panel (LEFT side on desktop, matching Login-Page-3) */}
            <div
              className="login-auth-panel login-auth-panel--signin"
              inert={isRegisterActive}
              aria-hidden={isRegisterActive}
            >
          {/* Subtle decorative culinary watermarks */}
          <div className="auth-decorations" aria-hidden="true">
            <Coffee className="auth-deco-icon auth-deco-top" size={112} strokeWidth={1.1} />
            <UtensilsCrossed className="auth-deco-icon auth-deco-bottom" size={126} strokeWidth={1.1} />
          </div>

          <div
            className="login-content"
            data-entry={showMobilePrompt || showGuestPrompt || authView !== 'signin' ? 'details' : 'options'}
          >
            {/* Mobile-only top food photo banner */}
            <div className="login-hero">
              <img className="login-breakfast" src={breakfast} alt="" fetchPriority="high" />
              <div className="login-brand">
                <img src={ritOneEmblem} alt="" width="40" height="24" />
                <span>RIT ONE</span>
              </div>
            </div>

            <div className="login-card">
              <div className="login-header-logo curtain-anim" style={{ ['--D' as string]: 0, ['--S' as string]: 17 }}>
                <img src={ritOneEmblem} alt="RIT ONE Emblem" className="tillo-logo" />
                <RitOneWordmark />
              </div>

              <div
                className="login-header curtain-anim"
                style={{ ['--D' as string]: 1, ['--S' as string]: 18 }}
                key={showMobilePrompt ? 'mobile-prompt' : showGuestPrompt ? 'guest' : authView === 'forgot' ? 'forgot' : 'signin'}
                aria-live="polite"
              >
                <h2 className="login-title">{showSignInHeader ? signInHeaderTitle : 'Welcome Back'}</h2>
                {signInHeaderSubtitle && <p className="login-subtitle">{signInHeaderSubtitle}</p>}
                {!showSignInHeader && (
                  <p className="auth-switch-row">
                    Don&apos;t have an account?{' '}
                    <button
                      type="button"
                      className="auth-switch-link"
                      onClick={() => switchAuthView('register')}
                    >
                      Register Here
                    </button>
                  </p>
                )}
              </div>

              {!isRegisterActive && statusMessage && (
                <div role="status" className="status-message">
                  <CheckCircle2 size={16} aria-hidden="true" />
                  <span>{statusMessage}</span>
                </div>
              )}

              {!isRegisterActive && error && (
                <div role="alert" className="error-message">
                  {error}
                </div>
              )}

              {showMobilePrompt ? (
                <form onSubmit={handleMobileSubmit} className="login-form">
                  <div className="form-group">
                    <label htmlFor="registration-mobile">Mobile number</label>
                    <div className="input-wrapper">
                      <Phone size={18} className="input-icon" aria-hidden="true" />
                      <input
                        id="registration-mobile"
                        autoComplete="tel-national"
                        type="tel"
                        inputMode="numeric"
                        placeholder="10-digit mobile number"
                        value={mobileNumber}
                        onChange={(e) => setMobileNumber(e.target.value.replace(/[^0-9]/g, '').slice(0, 10))}
                        disabled={isLoading}
                      />
                      <span
                        aria-hidden="true"
                        className="mobile-digit-progress"
                        style={{ transform: `scaleX(${mobileNumber.length / 10})` }}
                      />
                    </div>
                  </div>
                  {needsCollegeId && (
                    <div className="form-group">
                      <label htmlFor="registration-college-id">
                        {pendingAccountType === 'student' ? 'Roll number' : 'Staff ID'}
                      </label>
                      <div className="input-wrapper">
                        <IdCard size={18} className="input-icon" aria-hidden="true" />
                        <input
                          id="registration-college-id"
                          type="text"
                          placeholder={pendingAccountType === 'student' ? 'e.g. 240308' : 'Enter your Staff ID'}
                          value={collegeId}
                          onChange={(e) => setCollegeId(e.target.value.toUpperCase())}
                          disabled={isLoading}
                          required
                        />
                      </div>
                    </div>
                  )}
                  <button
                    type="submit"
                    className="login-button w-full"
                    aria-busy={pending === 'register'}
                    disabled={isLoading || mobileNumber.length !== 10 || (needsCollegeId && !collegeId.trim())}
                  >
                    {pending === 'register' ? <SignInProgress label="Registering" /> : 'Register Account'}
                  </button>
                  <button
                    type="button"
                    className="back-to-mobile"
                    onClick={() => {
                      setShowMobilePrompt(false);
                      setError(null);
                    }}
                    disabled={isLoading}
                  >
                    Cancel
                  </button>
                </form>
              ) : showGuestPrompt ? (
                <form onSubmit={(e) => handleGuestLogin(e)} className="login-form">
                  <div className="form-group">
                    <label htmlFor="visitor-name">
                      Name <span className="login-optional">(optional)</span>
                    </label>
                    <div className="input-wrapper">
                      <UserRound size={18} className="input-icon" aria-hidden="true" />
                      <input
                        id="visitor-name"
                        autoComplete="name"
                        type="text"
                        placeholder="Your name"
                        value={guestName}
                        onChange={(e) => setGuestName(e.target.value)}
                        disabled={isLoading}
                      />
                    </div>
                  </div>

                  <div className="form-group">
                    <label htmlFor="visitor-mobile">Mobile number</label>
                    <div className="input-wrapper">
                      <Phone size={18} className="input-icon" aria-hidden="true" />
                      <input
                        id="visitor-mobile"
                        autoComplete="tel-national"
                        type="tel"
                        inputMode="numeric"
                        placeholder="10-digit mobile number"
                        value={guestMobile}
                        onChange={(e) => setGuestMobile(e.target.value.replace(/[^0-9]/g, '').slice(0, 10))}
                        disabled={isLoading}
                        required
                      />
                      <span
                        aria-hidden="true"
                        className="mobile-digit-progress"
                        style={{ transform: `scaleX(${guestMobile.length / 10})` }}
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="login-button w-full"
                    aria-busy={pending === 'guest'}
                    disabled={isLoading || guestMobile.length !== 10}
                  >
                    {pending === 'guest' ? (
                      <SignInProgress label="Signing in" />
                    ) : (
                      <span className="guest-continue-label">
                        <span>Continue to RIT ONE</span>
                        <ArrowRight size={16} />
                      </span>
                    )}
                  </button>

                  <button
                    type="button"
                    className="back-to-mobile"
                    onClick={() => {
                      setShowGuestPrompt(false);
                      setError(null);
                    }}
                    disabled={isLoading}
                  >
                    Back to sign in
                  </button>
                </form>
              ) : authView === 'forgot' ? (
                <form onSubmit={handleForgotSubmit} className="login-form">
                  {forgotStep === 'identify' ? (
                    <>
                      <div className="form-group">
                        <label htmlFor="forgot-identifier">Roll Number or Email</label>
                        <div className="input-wrapper">
                          <IdCard size={18} className="input-icon" aria-hidden="true" />
                          <input
                            id="forgot-identifier"
                            type="text"
                            autoComplete="username"
                            placeholder="e.g. 21172 or name@ritchennai.edu.in"
                            value={forgotIdentifier}
                            onChange={(e) => {
                              setForgotIdentifier(e.target.value);
                              setError(null);
                            }}
                            disabled={isLoading}
                            required
                          />
                        </div>
                      </div>

                      <button
                        type="submit"
                        className="login-button w-full"
                        aria-busy={pending === 'forgot'}
                        disabled={isLoading || !forgotIdentifier.trim()}
                      >
                        {pending === 'forgot' ? (
                          <SignInProgress label="Sending" />
                        ) : (
                          <>
                            <KeyRound size={17} aria-hidden="true" />
                            <span>Send Reset Code</span>
                          </>
                        )}
                      </button>
                    </>
                  ) : (
                    <>
                      {forgotDemoCode && (
                        <div className="reset-code-banner" role="status">
                          <Info size={16} aria-hidden="true" />
                          <div>
                            <strong>Verification code for {forgotTargetHint || 'your account'}:</strong>{' '}
                            <span className="reset-code-pill">{forgotDemoCode}</span>
                          </div>
                        </div>
                      )}

                      <div className="form-group">
                        <label htmlFor="forgot-code">Verification Code</label>
                        <div className="input-wrapper">
                          <KeyRound size={18} className="input-icon" aria-hidden="true" />
                          <input
                            id="forgot-code"
                            type="text"
                            inputMode="numeric"
                            placeholder="6-digit verification code"
                            value={forgotCode}
                            onChange={(e) => {
                              setForgotCode(e.target.value.replace(/[^0-9]/g, '').slice(0, 6));
                              setError(null);
                            }}
                            disabled={isLoading}
                            required
                          />
                        </div>
                      </div>

                      <div className="form-group">
                        <label htmlFor="forgot-new-password">New Password</label>
                        <div className="input-wrapper">
                          <Lock size={18} className="input-icon" aria-hidden="true" />
                          <input
                            id="forgot-new-password"
                            type={showForgotNew ? 'text' : 'password'}
                            autoComplete="new-password"
                            placeholder="At least 6 characters"
                            value={forgotNewPassword}
                            onChange={(e) => {
                              setForgotNewPassword(e.target.value);
                              setError(null);
                            }}
                            disabled={isLoading}
                            required
                            className="has-trailing-toggle"
                          />
                          <button
                            type="button"
                            className="password-toggle-btn"
                            onClick={() => setShowForgotNew((prev) => !prev)}
                            aria-label={showForgotNew ? 'Hide password' : 'Show password'}
                          >
                            {showForgotNew ? <EyeOff size={18} /> : <Eye size={18} />}
                          </button>
                        </div>
                      </div>

                      <div className="form-group">
                        <label htmlFor="forgot-confirm-password">Confirm New Password</label>
                        <div className="input-wrapper">
                          <Lock size={18} className="input-icon" aria-hidden="true" />
                          <input
                            id="forgot-confirm-password"
                            type={showForgotConfirm ? 'text' : 'password'}
                            autoComplete="new-password"
                            placeholder="Re-enter new password"
                            value={forgotConfirmPassword}
                            onChange={(e) => {
                              setForgotConfirmPassword(e.target.value);
                              setError(null);
                            }}
                            disabled={isLoading}
                            required
                            className="has-trailing-toggle"
                          />
                          <button
                            type="button"
                            className="password-toggle-btn"
                            onClick={() => setShowForgotConfirm((prev) => !prev)}
                            aria-label={showForgotConfirm ? 'Hide password' : 'Show password'}
                          >
                            {showForgotConfirm ? <EyeOff size={18} /> : <Eye size={18} />}
                          </button>
                        </div>
                      </div>

                      <button
                        type="submit"
                        className="login-button w-full"
                        aria-busy={pending === 'forgot'}
                        disabled={
                          isLoading ||
                          forgotCode.length !== 6 ||
                          forgotNewPassword.length < 6 ||
                          forgotConfirmPassword.length < 6
                        }
                      >
                        {pending === 'forgot' ? <SignInProgress label="Updating" /> : 'Reset Password'}
                      </button>
                    </>
                  )}

                  <button
                    type="button"
                    className="back-to-mobile back-inline"
                    onClick={() => switchAuthView('signin')}
                    disabled={isLoading}
                  >
                    <ArrowLeft size={15} aria-hidden="true" />
                    <span>Back to Sign In</span>
                  </button>
                </form>
              ) : (
                <div className="login-options-wrapper">
                  <div className="login-divider curtain-anim" style={{ ['--D' as string]: 2, ['--S' as string]: 19 }}>
                    <span>OR</span>
                  </div>

                  <form onSubmit={handleCredentialsSignIn} className="login-form">
                    <div className="form-group curtain-anim" style={{ ['--D' as string]: 3, ['--S' as string]: 20 }}>
                      <label htmlFor="login-identifier">Roll Number or Email</label>
                      <div className="input-wrapper">
                        <IdCard size={18} className="input-icon" aria-hidden="true" />
                        <input
                          id="login-identifier"
                          type="text"
                          autoComplete="username"
                          placeholder="e.g. 21172 or name@ritchennai.edu.in"
                          value={loginIdentifier}
                          onChange={(e) => {
                            setLoginIdentifier(e.target.value);
                            setError(null);
                          }}
                          disabled={isLoading}
                          required
                        />
                      </div>
                    </div>

                    <div className="form-group curtain-anim" style={{ ['--D' as string]: 4, ['--S' as string]: 21 }}>
                      <label htmlFor="login-password">Password</label>
                      <div className="input-wrapper">
                        <Lock size={18} className="input-icon" aria-hidden="true" />
                        <input
                          id="login-password"
                          type={showLoginPassword ? 'text' : 'password'}
                          autoComplete="current-password"
                          placeholder="••••••••"
                          value={loginPassword}
                          onChange={(e) => {
                            setLoginPassword(e.target.value);
                            setError(null);
                          }}
                          disabled={isLoading}
                          required
                          className="has-trailing-toggle"
                        />
                        <button
                          type="button"
                          className="password-toggle-btn"
                          onClick={() => setShowLoginPassword((prev) => !prev)}
                          aria-label={showLoginPassword ? 'Hide password' : 'Show password'}
                        >
                          {showLoginPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                        </button>
                      </div>
                    </div>

                    <div className="login-meta-row curtain-anim" style={{ ['--D' as string]: 4, ['--S' as string]: 21 }}>
                      <div className="keep-signed-row">
                        <input
                          id="remember-me"
                          type="checkbox"
                          checked={keepSignedIn}
                          onChange={(e) => setKeepSignedIn(e.target.checked)}
                          disabled={isLoading}
                        />
                        <label htmlFor="remember-me">Keep me signed in</label>
                      </div>
                      <button
                        type="button"
                        className="forgot-pill-btn"
                        onClick={() => switchAuthView('forgot')}
                        disabled={isLoading}
                      >
                        Forgot Password
                      </button>
                    </div>

                    <button
                      type="submit"
                      className="login-button w-full curtain-anim"
                      style={{ ['--D' as string]: 5, ['--S' as string]: 22 }}
                      aria-busy={pending === 'signin'}
                      disabled={isLoading}
                    >
                      {pending === 'signin' ? (
                        <SignInProgress label="Signing in" />
                      ) : (
                        <>
                          <LogIn size={18} aria-hidden="true" />
                          <span>Sign In</span>
                        </>
                      )}
                    </button>
                  </form>

                  <div className="login-divider login-divider-secondary curtain-anim" style={{ ['--D' as string]: 5, ['--S' as string]: 22 }}>
                    <span>OR SIGN IN WITH</span>
                  </div>

                  <div className="google-signin-wrapper google-custom-shell curtain-anim" style={{ ['--D' as string]: 6, ['--S' as string]: 23 }}>
                    <button type="button" className="google-login-btn google-custom-btn" disabled={isLoading}>
                      {pending === 'google' ? (
                        <SignInProgress label="Signing in" />
                      ) : (
                        <>
                          <GoogleGlyph />
                          <span>Continue with Google</span>
                        </>
                      )}
                    </button>
                    <div ref={signInGoogleRef} className="gis-button-host gis-overlay-host" hidden={pending === 'google'} />
                  </div>
                </div>
              )}
            </div>

            <div className="login-merchant-card">
              <div className="merchant-info">
                <span className="merchant-label">Merchant Partner</span>
              </div>
              <img src={ritLogo} alt="Rajalakshmi Institute of Technology" className="merchant-rit-logo" />
            </div>
          </div>
        </div>

        {/* Register Auth Panel (LEFT side on desktop, stays mounted for smooth curtain motion) */}
        <div
          className="login-auth-panel login-auth-panel--register"
          inert={!isRegisterActive}
          aria-hidden={!isRegisterActive}
        >
          <div className="auth-decorations" aria-hidden="true">
            <Coffee className="auth-deco-icon auth-deco-top auth-deco-left" size={112} strokeWidth={1.1} />
            <UtensilsCrossed className="auth-deco-icon auth-deco-bottom auth-deco-left-bottom" size={126} strokeWidth={1.1} />
          </div>

          <div className="login-content" data-entry="details">
            {/* Mobile-only top food photo banner */}
            <div className="login-hero">
              <img className="login-breakfast" src={breakfast} alt="" fetchPriority="high" />
              <div className="login-brand">
                <img src={ritOneEmblem} alt="" width="40" height="24" />
                <span>RIT ONE</span>
              </div>
            </div>

            <div className="login-card">
              <div className="login-header-logo curtain-anim" style={{ ['--D' as string]: 17, ['--S' as string]: 0 }}>
                <img src={ritOneEmblem} alt="RIT ONE Emblem" className="tillo-logo" />
                <RitOneWordmark />
              </div>

              <div
                className="login-header curtain-anim"
                style={{ ['--D' as string]: 18, ['--S' as string]: 1 }}
                aria-live="polite"
              >
                <h2 className="login-title">Create Account</h2>
                <p className="login-subtitle">Join the Rajalakshmi Institute of Technology community</p>
              </div>

              {isRegisterActive && statusMessage && (
                <div role="status" className="status-message">
                  <CheckCircle2 size={16} aria-hidden="true" />
                  <span>{statusMessage}</span>
                </div>
              )}

              {isRegisterActive && error && (
                <div role="alert" className="error-message">
                  {error}
                </div>
              )}

              <div className="login-options-wrapper">
                {/* Quick Google Sign-Up */}
                <div className="google-signin-wrapper google-custom-shell curtain-anim" style={{ ['--D' as string]: 19, ['--S' as string]: 2 }}>
                  <button type="button" className="google-login-btn google-custom-btn" disabled={isLoading}>
                    {pending === 'google' ? (
                      <SignInProgress label="Signing up" />
                    ) : (
                      <>
                        <GoogleGlyph />
                        <span>Sign up with Google</span>
                      </>
                    )}
                  </button>
                  <div ref={registerGoogleRef} className="gis-button-host gis-overlay-host" hidden={pending === 'google'} />
                </div>

                <div className="login-divider curtain-anim" style={{ ['--D' as string]: 19, ['--S' as string]: 2 }}>
                  <span>OR CREATE MANUALLY</span>
                </div>

                <form onSubmit={handleRegisterSubmit} className="login-form">
                  <div className="reg-form-row reg-top-row curtain-anim" style={{ ['--D' as string]: 20, ['--S' as string]: 3 }}>
                    <div className="form-group" ref={accountTypeRef}>
                      <label htmlFor="reg-account-type">Account Type *</label>
                      <div className="custom-select-shell">
                        <IdCard size={18} className="input-icon" aria-hidden="true" />
                        <button
                          id="reg-account-type"
                          type="button"
                          className={`custom-select-trigger ${accountTypeOpen ? 'is-open' : ''}`}
                          aria-haspopup="listbox"
                          aria-expanded={accountTypeOpen}
                          disabled={isLoading}
                          onClick={() => setAccountTypeOpen((prev) => !prev)}
                        >
                          <span>{activeAccountTypeLabel}</span>
                          <ChevronDown
                            size={16}
                            className={`custom-select-chevron ${accountTypeOpen ? 'is-open' : ''}`}
                            aria-hidden="true"
                          />
                        </button>
                        {accountTypeOpen && (
                          <ul className="custom-select-menu" role="listbox" aria-label="Account Type">
                            {accountTypeOptions.map((opt) => {
                              const isSelected = opt.value === regAccountType;
                              return (
                                <li key={opt.value} role="option" aria-selected={isSelected}>
                                  <button
                                    type="button"
                                    className={`custom-select-option ${isSelected ? 'is-selected' : ''}`}
                                    onClick={() => {
                                      setRegAccountType(opt.value);
                                      if (opt.value === 'external') setRegCollegeId('');
                                      setError(null);
                                      setAccountTypeOpen(false);
                                    }}
                                  >
                                    <span>{opt.label}</span>
                                    {isSelected && <Check size={15} aria-hidden="true" />}
                                  </button>
                                </li>
                              );
                            })}
                          </ul>
                        )}
                      </div>
                    </div>

                    <div className="form-group">
                      <label htmlFor="reg-name">Full Name *</label>
                      <div className="input-wrapper">
                        <UserRound size={18} className="input-icon" aria-hidden="true" />
                        <input
                          id="reg-name"
                          type="text"
                          autoComplete="name"
                          placeholder="Aarav Kumar"
                          value={regName}
                          onChange={(e) => {
                            setRegName(e.target.value);
                            setError(null);
                          }}
                          disabled={isLoading}
                          required
                        />
                      </div>
                    </div>
                  </div>

                  {regAccountType !== 'external' && (
                    <div className="form-group curtain-anim" style={{ ['--D' as string]: 21, ['--S' as string]: 4 }}>
                      <label htmlFor="reg-college-id">
                        {regAccountType === 'faculty' ? 'Faculty / Staff ID *' : 'Roll Number *'}
                      </label>
                      <div className="input-wrapper">
                        <IdCard size={18} className="input-icon" aria-hidden="true" />
                        <input
                          id="reg-college-id"
                          type="text"
                          autoComplete="username"
                          placeholder={regAccountType === 'faculty' ? 'RITF104' : '211724001001'}
                          value={regCollegeId}
                          onChange={(e) => {
                            setRegCollegeId(e.target.value.toUpperCase());
                            setError(null);
                          }}
                          disabled={isLoading}
                          required
                        />
                      </div>
                    </div>
                  )}

                  <div className="form-group curtain-anim" style={{ ['--D' as string]: 21, ['--S' as string]: 4 }}>
                    <label htmlFor="reg-email">Email Address *</label>
                    <div className="input-wrapper">
                      <Mail size={18} className="input-icon" aria-hidden="true" />
                      <input
                        id="reg-email"
                        type="email"
                        autoComplete="email"
                        placeholder="you@ritchennai.edu.in"
                        value={regEmail}
                        onChange={(e) => {
                          setRegEmail(e.target.value);
                          setError(null);
                        }}
                        disabled={isLoading}
                        required
                      />
                    </div>
                    {regAccountType !== 'external' && (
                      <>
                        <p className="reg-verified-line">
                          <BadgeCheck size={14} aria-hidden="true" />
                          <span>Auto-verified via Google signup</span>
                        </p>
                        <div className="reg-email-tip">
                          <Info size={15} aria-hidden="true" />
                          <span>
                            <strong>Tip:</strong> Use your college email (<strong>@ritchennai.edu.in</strong>) to get discounted prices on all menu items!
                          </span>
                        </div>
                      </>
                    )}
                  </div>

                  <div className="form-group curtain-anim" style={{ ['--D' as string]: 22, ['--S' as string]: 5 }}>
                    <label htmlFor="reg-phone">Phone Number *</label>
                    <div className="input-wrapper">
                      <Phone size={18} className="input-icon" aria-hidden="true" />
                      <input
                        id="reg-phone"
                        type="tel"
                        inputMode="numeric"
                        autoComplete="tel-national"
                        placeholder="10-digit mobile"
                        value={regPhone}
                        onChange={(e) => {
                          setRegPhone(e.target.value.replace(/[^0-9]/g, '').slice(0, 10));
                          setError(null);
                        }}
                        disabled={isLoading}
                        required
                      />
                    </div>
                  </div>

                  <div className="reg-form-row curtain-anim" style={{ ['--D' as string]: 22, ['--S' as string]: 5 }}>
                    <div className="form-group">
                      <label htmlFor="reg-password">Password *</label>
                      <div className="input-wrapper">
                        <Lock size={18} className="input-icon" aria-hidden="true" />
                        <input
                          id="reg-password"
                          type={showRegPassword ? 'text' : 'password'}
                          autoComplete="new-password"
                          placeholder="Min. 6 chars"
                          value={regPassword}
                          onChange={(e) => {
                            setRegPassword(e.target.value);
                            setError(null);
                          }}
                          disabled={isLoading}
                          required
                          className="has-trailing-toggle"
                        />
                        <button
                          type="button"
                          className="password-toggle-btn"
                          onClick={() => setShowRegPassword((prev) => !prev)}
                          aria-label={showRegPassword ? 'Hide password' : 'Show password'}
                        >
                          {showRegPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                        </button>
                      </div>
                    </div>

                    <div className="form-group">
                      <label htmlFor="reg-confirm-password">Confirm Password *</label>
                      <div className="input-wrapper">
                        <Lock size={18} className="input-icon" aria-hidden="true" />
                        <input
                          id="reg-confirm-password"
                          type={showRegConfirm ? 'text' : 'password'}
                          autoComplete="new-password"
                          placeholder="Re-enter"
                          value={regConfirmPassword}
                          onChange={(e) => {
                            setRegConfirmPassword(e.target.value);
                            setError(null);
                          }}
                          disabled={isLoading}
                          required
                          className="has-trailing-toggle"
                        />
                        <button
                          type="button"
                          className="password-toggle-btn"
                          onClick={() => setShowRegConfirm((prev) => !prev)}
                          aria-label={showRegConfirm ? 'Hide password' : 'Show password'}
                        >
                          {showRegConfirm ? <EyeOff size={18} /> : <Eye size={18} />}
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="auth-terms-row curtain-anim" style={{ ['--D' as string]: 23, ['--S' as string]: 6 }}>
                    <input
                      id="reg-terms"
                      type="checkbox"
                      checked={acceptedTerms}
                      onChange={(e) => {
                        setAcceptedTerms(e.target.checked);
                        setError(null);
                      }}
                      disabled={isLoading}
                    />
                    <label htmlFor="reg-terms">
                      I have read and agree to the{' '}
                      <button type="button" className="inline-policy-btn" onClick={() => setPolicyModal('terms')}>
                        Terms &amp; Conditions
                      </button>{' '}
                      and{' '}
                      <button type="button" className="inline-policy-btn" onClick={() => setPolicyModal('privacy')}>
                        Privacy Policy
                      </button>
                    </label>
                  </div>

                  <button
                    type="submit"
                    className="login-button w-full curtain-anim"
                    style={{ ['--D' as string]: 23, ['--S' as string]: 6 }}
                    aria-busy={pending === 'register'}
                    disabled={isLoading}
                  >
                    {pending === 'register' ? (
                      <SignInProgress label="Creating account" />
                    ) : (
                      <>
                        <UserPlus size={18} aria-hidden="true" />
                        <span>Create Account</span>
                      </>
                    )}
                  </button>

                  <p className="auth-switch-row reg-bottom-switch curtain-anim" style={{ ['--D' as string]: 23, ['--S' as string]: 6 }}>
                    Already have an account?{' '}
                    <button
                      type="button"
                      className="auth-switch-link"
                      onClick={() => switchAuthView('signin')}
                    >
                      Sign In
                    </button>
                  </p>
                </form>
              </div>
            </div>

            <div className="login-merchant-card">
              <div className="merchant-info">
                <span className="merchant-label">Merchant Partner</span>
              </div>
              <img src={ritLogo} alt="Rajalakshmi Institute of Technology" className="merchant-rit-logo" />
            </div>
          </div>
        </div>

            <button
              type="button"
              className="login-theme-toggle"
              onClick={handleThemeToggle}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
            >
              {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
            </button>
          </div>
        </div>
      </div>

      {policyModal && (
        <div className="suspension-overlay" onClick={() => setPolicyModal(null)}>
          <div
            className="suspension-modal policy-modal animate-zoomIn"
            role="dialog"
            aria-modal="true"
            aria-labelledby="policy-title"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="policy-close-x"
              onClick={() => setPolicyModal(null)}
              aria-label="Close"
            >
              <X size={18} />
            </button>
            <h2 id="policy-title">{policyModal === 'terms' ? 'Terms & Conditions' : 'Privacy Policy'}</h2>
            <p>
              {policyModal === 'terms'
                ? 'By registering for RIT ONE, you agree to use campus ordering and connected digital services responsibly with accurate student, faculty, or visitor details.'
                : 'Your name, identifier, email, and mobile number are used solely for RIT ONE sign-in, order tokens, and campus portal access.'}
            </p>
            <button type="button" className="suspension-close-btn" onClick={() => setPolicyModal(null)}>
              Got it
            </button>
          </div>
        </div>
      )}

      {isSuspended && (
        <div className="suspension-overlay">
          <div className="suspension-modal animate-zoomIn" role="alertdialog" aria-modal="true" aria-labelledby="suspension-title">
            <div className="suspension-icon">
              <Lock size={40} />
            </div>
            <h2 id="suspension-title">Account Suspended</h2>
            <p>Your access to the RIT ONE platform has been restricted by an administrator.</p>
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
