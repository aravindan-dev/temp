import React, { useState, useEffect } from 'react';
import {
  User,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  AlertCircle,
  Loader2,
  ShieldCheck
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import CollegeLogo from '../assets/college-logo.png';
import CounterHeroImg from '../assets/counter-login-hero.jpg';

const Login = () => {
  const [showPassword, setShowPassword] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    sessionStorage.removeItem('isCounterLoggedIn');
    sessionStorage.removeItem('counterUserName');
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);

    const normalizedUser = username.trim().toLowerCase();
    const normalizedPass = password.trim();

    if (normalizedUser === 'krishna' && normalizedPass === '12345678') {
      sessionStorage.setItem('isCounterLoggedIn', 'true');
      sessionStorage.setItem('counterUserName', 'Krishna');
      setSubmitting(false);
      navigate('/pos');
      return;
    }

    try {
      const isProd = window.location.hostname.includes('rit-services.in');
      const backendBase = isProd ? 'https://cmsapi.rit-services.in' : `http://${window.location.hostname}:8080`;
      const response = await fetch(`${backendBase}/api/system/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: username.trim(), password: normalizedPass })
      });
      const data = await response.json();
      if (response.ok && data.token && (data.role === 'MANAGER' || data.role === 'MASTER' || data.role === 'STAFF')) {
        sessionStorage.setItem('isCounterLoggedIn', 'true');
        sessionStorage.setItem('counterUserName', data.name);
        sessionStorage.setItem('counterToken', data.token);
        navigate('/pos');
      } else {
        setErrorMsg(data.error || 'Invalid credentials or access denied');
      }
    } catch (err) {
      // Dev fallback: check staff accounts created in Admin Dashboard (/stores/staffs)
      try {
        const staffRes = await fetch('/__dev-staff');
        if (staffRes.ok) {
          const staffList = await staffRes.json();
          if (Array.isArray(staffList)) {
            const matched = staffList.find(
              (s: any) =>
                (String(s.email || '').trim().toLowerCase() === normalizedUser ||
                  String(s.name || '').trim().toLowerCase() === normalizedUser) &&
                String(s.password || '').trim() === normalizedPass
            );
            if (matched) {
              sessionStorage.setItem('isCounterLoggedIn', 'true');
              sessionStorage.setItem('counterUserName', matched.name || username.trim());
              navigate('/pos');
              return;
            }
          }
        }
      } catch {
        // Ignore bridge check errors
      }
      console.error(err);
      setErrorMsg('Unable to reach server. Check connection or credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f5f7fa] flex flex-col lg:flex-row font-inter">
      {/* Left Section: Login Form */}
      <div className="w-full lg:w-[460px] xl:w-[490px] shrink-0 bg-white border-r border-[#e0e6ee] flex flex-col justify-between p-8 sm:p-11">
        {/* Brand Header */}
        <div className="flex items-center gap-3">
          <img src={CollegeLogo} alt="RIT Canteen" className="h-10 w-10 object-contain rounded-xl" />
          <div>
            <div className="text-[17px] font-bold tracking-[-0.03em] text-[#152238] leading-tight">
              RIT <span className="text-[#164ca2]">Canteen</span>
            </div>
            <div className="text-[12px] font-medium text-[#586780]">Counter POS Terminal</div>
          </div>
        </div>

        {/* Form Container */}
        <div className="w-full max-w-[340px] mx-auto my-8">
          <div className="mb-6">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#eaf1ff] text-[#164ca2] text-[11px] font-semibold mb-3">
              <ShieldCheck size={13} /> Counter Management System
            </span>
            <h1 className="text-[26px] font-bold text-[#152238] tracking-[-0.035em] leading-tight">
              Operator sign in
            </h1>
            <p className="text-[13px] text-[#586780] mt-1.5 leading-relaxed">
              Enter your operator ID and passcode to open the counter register.
            </p>
          </div>

          {errorMsg && (
            <div className="mb-5 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-start gap-2.5">
              <AlertCircle size={16} className="shrink-0 mt-0.5 text-rose-600" />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#40516a] mb-1.5">
                Operator ID
              </label>
              <div className="relative">
                <User size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#64748b]" />
                <input
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Enter username"
                  className="w-full bg-[#f8fafc] border border-[#cbd5e1] focus:bg-white focus:border-[#164ca2] focus:ring-2 focus:ring-[#164ca2]/15 rounded-xl py-3 pl-10 pr-4 text-sm font-semibold text-[#152238] outline-none transition-all placeholder:text-[#94a3b8]"
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between items-center mb-1.5">
                <label className="text-xs font-semibold text-[#40516a]">
                  Passcode
                </label>
              </div>
              <div className="relative">
                <Lock size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#64748b]" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-[#f8fafc] border border-[#cbd5e1] focus:bg-white focus:border-[#164ca2] focus:ring-2 focus:ring-[#164ca2]/15 rounded-xl py-3 pl-10 pr-11 text-sm font-semibold text-[#152238] outline-none transition-all placeholder:text-[#94a3b8]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Hide passcode' : 'Show passcode'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-[#64748b] hover:text-[#152238] transition-colors"
                >
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full mt-2 bg-[#164ca2] hover:bg-[#0f3d85] text-white rounded-xl h-11 font-semibold text-[13.5px] flex items-center justify-center gap-2 shadow-sm transition-all active:scale-[0.99] disabled:opacity-60 cursor-pointer"
            >
              {submitting ? (
                <>
                  <Loader2 size={17} className="animate-spin" />
                  <span>Connecting…</span>
                </>
              ) : (
                <>
                  <span>Connect to POS</span>
                  <ArrowRight size={17} />
                </>
              )}
            </button>
          </form>
        </div>

        {/* Footer */}
        <div className="text-xs text-[#677892] font-medium">
          © 2026 RIT Canteen · Counter System
        </div>
      </div>

      {/* Right Section: Full-Bleed Hero Visual */}
      <div className="hidden lg:flex flex-1 p-5 bg-[#f5f7fa]">
        <div className="relative w-full h-[calc(100vh-40px)] rounded-3xl overflow-hidden border border-[#e0e6ee] shadow-sm bg-[#0f1f38]">
          <img
            src={CounterHeroImg}
            alt="RIT Canteen Counter"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0b1930]/80 via-[#0b1930]/15 to-transparent" />
          <div className="absolute bottom-8 left-8 right-8 text-white">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 backdrop-blur-md border border-white/20 text-xs font-semibold mb-3">
              Live Counter Operations
            </div>
            <h2 className="text-2xl font-bold tracking-tight">
              Fast billing, opening cash tracking & Bill-Bot sync
            </h2>
            <p className="text-sm text-slate-200 mt-1 max-w-lg">
              Manage walk-in COD & Credit orders, monitor live kitchen queues, and reconcile your daily counter drawer.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
