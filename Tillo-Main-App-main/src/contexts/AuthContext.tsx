/* eslint-disable react-refresh/only-export-components */
import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import type { User, ProfileChangeRequest } from '../types';
import { getApiBaseUrl } from '../utils/api';

export type GeneralAccountType = 'student' | 'faculty' | 'external';

interface StoredGeneralAccount {
  id: number;
  accountType: GeneralAccountType;
  name: string;
  collegeId?: string;
  email: string;
  mobileNumber: string;
  passwordHash: string;
  membership: string;
  createdAt: string;
}

interface ResetSessionState {
  accountId: number;
  code: string;
  expiresAt: number;
}

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  checkUserExists: (mobileNumber: string) => Promise<{ success: boolean; userExists: boolean; message: string }>;
  checkEmailExists: (email: string) => Promise<{ exists: boolean }>;
  login: (mobileNumber: string, pin: string) => Promise<{ success: boolean; message: string; isSuspended?: boolean }>;
  register: (mobileNumber: string, name: string, pin: string) => Promise<{ success: boolean; message: string }>;
  loginWithGoogle: (
    idToken: string,
    mobileNumber?: string,
    collegeId?: string,
    keepSignedIn?: boolean
  ) => Promise<{ success: boolean; message: string; isSuspended?: boolean; needsMobileNumber?: boolean }>;
  loginAsGuest: (
    name?: string,
    mobileNumber?: string,
    keepSignedIn?: boolean
  ) => Promise<{ success: boolean; message: string; isSuspended?: boolean }>;
  signInWithCredentials: (
    identifier: string,
    password: string,
    keepSignedIn?: boolean
  ) => Promise<{ success: boolean; message: string; isSuspended?: boolean }>;
  registerGeneralAccount: (params: {
    accountType: GeneralAccountType;
    name: string;
    collegeId?: string;
    email: string;
    mobileNumber: string;
    password: string;
    keepSignedIn?: boolean;
  }) => Promise<{ success: boolean; message: string; isSuspended?: boolean }>;
  requestPasswordReset: (
    identifier: string
  ) => Promise<{ success: boolean; message: string; verificationCode?: string; targetHint?: string }>;
  resetPasswordWithCode: (
    identifier: string,
    code: string,
    newPassword: string
  ) => Promise<{ success: boolean; message: string }>;
  logout: () => void;
  changePin: (currentPin: string, newPin: string) => Promise<{ success: boolean; message: string }>;
  updateProfile: (name: string, mobileNumber: string) => Promise<{ success: boolean; message: string }>;
  requestProfileChange: (
    name: string,
    mobileNumber: string,
    email: string,
    collegeId?: string
  ) => Promise<{ success: boolean; message: string; request?: ProfileChangeRequest }>;
  getMyProfileChangeRequest: () => Promise<{
    pendingRequest: ProfileChangeRequest | null;
    latestRequest: ProfileChangeRequest | null;
  }>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const API_BASE_URL = getApiBaseUrl() + '/api/auth';
const ACCOUNTS_STORAGE_KEY = 'rit_one_accounts';
const AUTH_MODE_KEY = 'rit_one_auth_mode';
const RESET_SESSION_KEY = 'rit_one_reset_state';

type AuthMode = 'backend' | 'local';

function normalizeMobile(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  return digits.length > 10 ? digits.slice(-10) : digits;
}

function maskTarget(email: string, mobile: string): string {
  if (email && email.includes('@')) {
    const [local, domain] = email.split('@');
    const head = local.slice(0, Math.min(2, local.length));
    return `${head}***@${domain}`;
  }
  if (mobile && mobile.length >= 4) {
    return `******${mobile.slice(-4)}`;
  }
  return 'your account';
}

// Pure-JS fallback SHA-256 when Web Crypto subtle is unavailable (e.g. non-HTTPS LAN URLs)
function fallbackSha256Hex(message: string): string {
  const rightRotate = (value: number, amount: number) => (value >>> amount) | (value << (32 - amount));
  const mathPow = Math.pow;
  const maxWord = mathPow(2, 32);
  let result = '';
  const words: number[] = [];
  const asciiBitLength = message.length * 8;
  const hash: number[] = [];
  const k: number[] = [];
  let primeCounter = 0;

  const isComposite: Record<number, boolean> = {};
  for (let candidate = 2; primeCounter < 64; candidate++) {
    if (!isComposite[candidate]) {
      for (let i = 0; i < 313; i += candidate) {
        isComposite[i] = true;
      }
      hash[primeCounter] = (mathPow(candidate, 0.5) * maxWord) | 0;
      k[primeCounter++] = (mathPow(candidate, 1 / 3) * maxWord) | 0;
    }
  }

  let msg = message + '\x80';
  while ((msg.length % 64) - 56) msg += '\x00';
  for (let i = 0; i < msg.length; i++) {
    const j = msg.charCodeAt(i);
    words[i >> 2] |= j << (((3 - i) % 4) * 8);
  }
  words[words.length] = (asciiBitLength / maxWord) | 0;
  words[words.length] = asciiBitLength;

  for (let j = 0; j < words.length; ) {
    const w = words.slice(j, (j += 16));
    const oldHash = hash.slice(0);
    for (let i = 0; i < 64; i++) {
      const w15 = w[i - 15];
      const w2 = w[i - 2];
      const a = hash[0];
      const e = hash[4];
      const temp1 =
        hash[7] +
        (rightRotate(e, 6) ^ rightRotate(e, 11) ^ rightRotate(e, 25)) +
        ((e & hash[5]) ^ (~e & hash[6])) +
        k[i] +
        (w[i] =
          i < 16
            ? w[i]
            : (w[i - 16] +
                (rightRotate(w15, 7) ^ rightRotate(w15, 18) ^ (w15 >>> 3)) +
                w[i - 7] +
                (rightRotate(w2, 17) ^ rightRotate(w2, 19) ^ (w2 >>> 10))) |
              0);
      const temp2 =
        (rightRotate(a, 2) ^ rightRotate(a, 13) ^ rightRotate(a, 22)) +
        ((a & hash[1]) ^ (a & hash[2]) ^ (hash[1] & hash[2]));
      hash[7] = hash[6];
      hash[6] = hash[5];
      hash[5] = hash[4];
      hash[4] = (hash[3] + temp1) | 0;
      hash[3] = hash[2];
      hash[2] = hash[1];
      hash[1] = hash[0];
      hash[0] = (temp1 + temp2) | 0;
    }
    for (let i = 0; i < 8; i++) {
      hash[i] = (hash[i] + oldHash[i]) | 0;
    }
  }

  for (let i = 0; i < 8; i++) {
    for (let j = 3; j + 1; j--) {
      const b = (hash[i] >> (j * 8)) & 255;
      result += (b < 16 ? '0' : '') + b.toString(16);
    }
  }
  return result;
}

async function hashPassword(raw: string): Promise<string> {
  const input = `rit-one-auth:${raw}`;
  if (typeof window !== 'undefined' && window.crypto?.subtle) {
    try {
      const bytes = new TextEncoder().encode(input);
      const digest = await window.crypto.subtle.digest('SHA-256', bytes);
      return Array.from(new Uint8Array(digest))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
    } catch {
      // Fall through to pure JS SHA-256
    }
  }
  const utf8 = unescape(encodeURIComponent(input));
  return fallbackSha256Hex(utf8);
}

function generateOtpCode(): string {
  if (typeof window !== 'undefined' && window.crypto?.getRandomValues) {
    const arr = new Uint32Array(1);
    window.crypto.getRandomValues(arr);
    return String(100000 + (arr[0] % 900000));
  }
  return String(100000 + Math.floor(Math.random() * 900000));
}

function readAccounts(): StoredGeneralAccount[] {
  try {
    const raw = localStorage.getItem(ACCOUNTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeAccounts(accounts: StoredGeneralAccount[]): void {
  localStorage.setItem(ACCOUNTS_STORAGE_KEY, JSON.stringify(accounts));
}

function findAccountByIdentifier(accounts: StoredGeneralAccount[], rawIdentifier: string): StoredGeneralAccount | undefined {
  const cleaned = rawIdentifier.trim();
  if (!cleaned) return undefined;
  const lower = cleaned.toLowerCase();
  const upper = cleaned.toUpperCase();
  const mobile = normalizeMobile(cleaned);

  return accounts.find(
    (acc) =>
      acc.email.toLowerCase() === lower ||
      (acc.collegeId && acc.collegeId.toUpperCase() === upper) ||
      (mobile.length === 10 && acc.mobileNumber === mobile)
  );
}

function persistSession(userObj: User, mode: AuthMode, keepSignedIn: boolean): void {
  const serialized = JSON.stringify(userObj);
  if (keepSignedIn) {
    localStorage.setItem('user', serialized);
    localStorage.setItem(AUTH_MODE_KEY, mode);
    sessionStorage.removeItem('user');
    sessionStorage.removeItem(AUTH_MODE_KEY);
  } else {
    sessionStorage.setItem('user', serialized);
    sessionStorage.setItem(AUTH_MODE_KEY, mode);
    localStorage.removeItem('user');
    localStorage.removeItem(AUTH_MODE_KEY);
  }
}

function loadActiveSession(): { user: User | null; mode: AuthMode; keepSignedIn: boolean } {
  try {
    const sessionRaw = sessionStorage.getItem('user');
    if (sessionRaw) {
      const mode = (sessionStorage.getItem(AUTH_MODE_KEY) as AuthMode) || 'backend';
      return { user: JSON.parse(sessionRaw) as User, mode, keepSignedIn: false };
    }
    const localRaw = localStorage.getItem('user');
    if (localRaw) {
      const mode = (localStorage.getItem(AUTH_MODE_KEY) as AuthMode) || 'backend';
      return { user: JSON.parse(localRaw) as User, mode, keepSignedIn: true };
    }
  } catch {
    // Ignore malformed storage
  }
  return { user: null, mode: 'backend', keepSignedIn: true };
}

function getActiveAuthMode(): { mode: AuthMode; keepSignedIn: boolean } {
  if (sessionStorage.getItem('user')) {
    return {
      mode: (sessionStorage.getItem(AUTH_MODE_KEY) as AuthMode) || 'backend',
      keepSignedIn: false,
    };
  }
  return {
    mode: (localStorage.getItem(AUTH_MODE_KEY) as AuthMode) || 'backend',
    keepSignedIn: true,
  };
}

function toUserModel(acc: StoredGeneralAccount): User {
  return {
    id: acc.id,
    name: acc.name,
    mobileNumber: acc.mobileNumber,
    isLoggedIn: true,
    isSuspended: false,
    ritzTokenBalance: 0,
    membership: acc.membership,
    email: acc.email,
    collegeId: acc.collegeId,
  };
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const clearSessionState = useCallback(() => {
    setUser(null);
    localStorage.removeItem('user');
    localStorage.removeItem('token');
    localStorage.removeItem(AUTH_MODE_KEY);
    localStorage.removeItem('saved_guest_profile');
    sessionStorage.removeItem('user');
    sessionStorage.removeItem(AUTH_MODE_KEY);
  }, []);

  const logout = useCallback(() => {
    const { mode } = getActiveAuthMode();
    if (user && mode === 'backend') {
      const token = localStorage.getItem('token');
      fetch(`${API_BASE_URL}/logout`, {
        cache: 'no-store',
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ mobileNumber: user.mobileNumber }),
      }).catch(() => {});
    }
    clearSessionState();
  }, [user, clearSessionState]);

  const checkUserExists = async (mobileNumber: string) => {
    try {
      const response = await fetch(`${API_BASE_URL}/check`, {
        cache: 'no-store',
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mobileNumber }),
      });
      return await response.json();
    } catch {
      return { success: false, userExists: false, message: 'Network error. Please try again.' };
    }
  };

  const login = async (mobileNumber: string, pin: string, keepSignedIn = true) => {
    try {
      const response = await fetch(`${API_BASE_URL}/login`, {
        cache: 'no-store',
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mobileNumber, pin }),
      });
      const data = await response.json();
      if (data.success && data.user) {
        setUser(data.user);
        persistSession(data.user, 'backend', keepSignedIn);
        return { success: true, message: data.message };
      }
      return {
        success: false,
        message: data.message || 'Login failed',
        isSuspended: data.suspended || data.isSuspended,
      };
    } catch {
      return { success: false, message: 'Network error. Please try again.' };
    }
  };

  const register = async (mobileNumber: string, name: string, pin: string, keepSignedIn = true) => {
    try {
      const response = await fetch(`${API_BASE_URL}/register`, {
        cache: 'no-store',
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mobileNumber, name, pin }),
      });
      const data = await response.json();
      if (data.success && data.user) {
        setUser(data.user);
        persistSession(data.user, 'backend', keepSignedIn);
        return { success: true, message: data.message };
      }
      return { success: false, message: data.message || 'Registration failed' };
    } catch {
      return { success: false, message: 'Network error. Please try again.' };
    }
  };

  const checkEmailExists = async (email: string) => {
    try {
      const response = await fetch(`${API_BASE_URL}/check-email`, {
        cache: 'no-store',
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      return await response.json();
    } catch {
      return { exists: false };
    }
  };

  const loginWithGoogle = async (
    idToken: string,
    mobileNumber?: string,
    collegeId?: string,
    keepSignedIn = true
  ) => {
    try {
      const payloadBody: Record<string, string> = { idToken };
      if (mobileNumber) payloadBody.mobileNumber = mobileNumber;
      if (collegeId) payloadBody.collegeId = collegeId;
      const response = await fetch(`${API_BASE_URL}/firebase-login`, {
        cache: 'no-store',
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payloadBody),
      });
      const data = await response.json();
      if (data.success && data.user) {
        const mappedUser: User = {
          id: data.user.id,
          name: data.user.name,
          mobileNumber: data.user.mobileNumber,
          isLoggedIn: data.user.isLoggedIn || data.user.loggedIn || true,
          isSuspended: data.user.isSuspended || data.user.suspended || false,
          ritzTokenBalance: data.user.ritzTokenBalance,
          membership: data.user.membership,
          email: data.user.email,
          collegeId: data.user.collegeId,
        };
        setUser(mappedUser);
        persistSession(mappedUser, 'backend', keepSignedIn);
        return { success: true, message: data.message };
      }
      return {
        success: false,
        message: data.message || 'Google Login failed',
        isSuspended: data.suspended || data.isSuspended,
        needsMobileNumber: data.needsMobileNumber,
      };
    } catch {
      return { success: false, message: 'Network error. Please try again.' };
    }
  };

  const loginAsGuest = async (name?: string, mobileNumber?: string, keepSignedIn = true) => {
    const cleanName = name && name.trim() ? name.trim() : 'Campus Guest';
    const cleanMobile = mobileNumber && mobileNumber.trim() ? mobileNumber.trim().replace(/\D/g, '').slice(-10) : '';
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 4500);

    try {
      const response = await fetch(`${API_BASE_URL}/guest-login`, {
        cache: 'no-store',
        signal: controller.signal,
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: cleanName,
          mobileNumber: cleanMobile || undefined,
        }),
      });
      const data = await response.json();
      if (data.success && data.user) {
        const mappedUser: User = {
          id: data.user.id,
          name: data.user.name,
          mobileNumber: data.user.mobileNumber,
          isLoggedIn: data.user.isLoggedIn || data.user.loggedIn || true,
          isSuspended: data.user.isSuspended || data.user.suspended || false,
          ritzTokenBalance: data.user.ritzTokenBalance,
          membership: data.user.membership || 'Guest Visitor',
        };
        setUser(mappedUser);
        persistSession(mappedUser, 'backend', keepSignedIn);
        return { success: true, message: data.message };
      }
      return {
        success: false,
        message: data.message || 'Guest Login failed',
        isSuspended: data.suspended || data.isSuspended,
      };
    } catch {
      // Fall back to a local guest portal session when the backend API is unreachable
      const guestUser: User = {
        id: Date.now(),
        name: cleanName,
        mobileNumber: cleanMobile || '9999999999',
        isLoggedIn: true,
        isSuspended: false,
        ritzTokenBalance: 0,
        membership: 'Guest Visitor',
      };
      setUser(guestUser);
      persistSession(guestUser, 'local', keepSignedIn);
      return { success: true, message: 'Signed in as Guest' };
    } finally {
      window.clearTimeout(timeoutId);
    }
  };

  const signInWithCredentials = async (identifier: string, password: string, keepSignedIn = true) => {
    const cleaned = identifier.trim();
    if (!cleaned || !password) {
      return { success: false, message: 'Please enter your Roll Number / Email / Phone and Password.' };
    }

    const accounts = readAccounts();
    const matched = findAccountByIdentifier(accounts, cleaned);

    if (matched) {
      const candidateHash = await hashPassword(password);
      if (candidateHash !== matched.passwordHash) {
        return { success: false, message: 'Incorrect password. Please try again or use Forgot Password.' };
      }

      // If password happens to be a 6-digit PIN, optionally sync backend HttpOnly session when reachable
      if (/^[0-9]{6}$/.test(password) && matched.mobileNumber) {
        const backendRes = await login(matched.mobileNumber, password, keepSignedIn);
        if (backendRes.success) {
          return backendRes;
        }
        if (backendRes.isSuspended) {
          return backendRes;
        }
      }

      const localUser = toUserModel(matched);
      if (matched.collegeId) {
        localStorage.setItem('tillo_roll_number', matched.collegeId);
      } else {
        localStorage.removeItem('tillo_roll_number');
      }
      setUser(localUser);
      persistSession(localUser, 'local', keepSignedIn);
      return { success: true, message: 'Signed in successfully' };
    }

    // Fallback: direct 10-digit mobile + 6-digit PIN login against backend
    const normalizedPhone = normalizeMobile(cleaned);
    if (/^[0-9]{10}$/.test(normalizedPhone) && /^[0-9]{6}$/.test(password)) {
      return login(normalizedPhone, password, keepSignedIn);
    }

    return {
      success: false,
      message: 'No account found for those details. Click "Register here" to create an account.',
    };
  };

  const registerGeneralAccount: AuthContextType['registerGeneralAccount'] = async ({
    accountType,
    name,
    collegeId,
    email,
    mobileNumber,
    password,
    keepSignedIn = true,
  }) => {
    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();
    const cleanMobile = normalizeMobile(mobileNumber);
    const cleanCollegeId = accountType === 'external' ? undefined : collegeId?.trim().toUpperCase();

    if (cleanName.length < 2) {
      return { success: false, message: 'Please enter your full name.' };
    }
    if (accountType !== 'external' && !cleanCollegeId) {
      return {
        success: false,
        message: accountType === 'faculty' ? 'Please enter your Faculty / Staff ID.' : 'Please enter your Roll Number.',
      };
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return { success: false, message: 'Please enter a valid email address.' };
    }
    if (!/^[0-9]{10}$/.test(cleanMobile)) {
      return { success: false, message: 'Please enter a valid 10-digit mobile number.' };
    }
    if (password.length < 6) {
      return { success: false, message: 'Password must be at least 6 characters long.' };
    }

    const accounts = readAccounts();
    if (accounts.some((acc) => acc.email.toLowerCase() === cleanEmail)) {
      return { success: false, message: 'An account with this email already exists. Please sign in.' };
    }
    if (accounts.some((acc) => acc.mobileNumber === cleanMobile)) {
      return { success: false, message: 'An account with this phone number already exists. Please sign in.' };
    }
    if (cleanCollegeId && accounts.some((acc) => acc.collegeId?.toUpperCase() === cleanCollegeId)) {
      return { success: false, message: 'An account with this ID already exists. Please sign in.' };
    }

    const passwordHash = await hashPassword(password);
    const membership =
      accountType === 'faculty' ? 'Faculty' : accountType === 'student' ? 'Student' : 'Member';

    let assignedId = Date.now();
    let mode: AuthMode = 'local';

    // If the password is a 6-digit PIN, register on the backend as well when available
    if (/^[0-9]{6}$/.test(password)) {
      const backendReg = await register(cleanMobile, cleanName, password, keepSignedIn);
      if (backendReg.success) {
        const active = loadActiveSession();
        if (active.user?.id) assignedId = active.user.id;
        mode = 'backend';
      }
    }

    const newAccount: StoredGeneralAccount = {
      id: assignedId,
      accountType,
      name: cleanName,
      collegeId: cleanCollegeId,
      email: cleanEmail,
      mobileNumber: cleanMobile,
      passwordHash,
      membership,
      createdAt: new Date().toISOString(),
    };

    writeAccounts([...accounts, newAccount]);

    if (cleanCollegeId) {
      localStorage.setItem('tillo_roll_number', cleanCollegeId);
    } else {
      localStorage.removeItem('tillo_roll_number');
    }

    const userObj = toUserModel(newAccount);
    setUser(userObj);
    persistSession(userObj, mode, keepSignedIn);
    return { success: true, message: 'Account created successfully!' };
  };

  const requestPasswordReset = async (identifier: string) => {
    const cleaned = identifier.trim();
    if (!cleaned) {
      return { success: false, message: 'Please enter your registered Roll Number, Email, or Phone.' };
    }

    const accounts = readAccounts();
    const matched = findAccountByIdentifier(accounts, cleaned);
    if (!matched) {
      return {
        success: false,
        message: 'No registered account matches that Roll Number, Email, or Phone.',
      };
    }

    const code = generateOtpCode();
    const resetState: ResetSessionState = {
      accountId: matched.id,
      code,
      expiresAt: Date.now() + 10 * 60 * 1000,
    };
    sessionStorage.setItem(RESET_SESSION_KEY, JSON.stringify(resetState));

    return {
      success: true,
      message: 'Verification code generated.',
      verificationCode: code,
      targetHint: maskTarget(matched.email, matched.mobileNumber),
    };
  };

  const resetPasswordWithCode = async (identifier: string, code: string, newPassword: string) => {
    if (newPassword.length < 6) {
      return { success: false, message: 'New password must be at least 6 characters long.' };
    }

    const rawReset = sessionStorage.getItem(RESET_SESSION_KEY);
    if (!rawReset) {
      return { success: false, message: 'No active reset request. Please request a new code.' };
    }

    let parsedReset: ResetSessionState;
    try {
      parsedReset = JSON.parse(rawReset) as ResetSessionState;
    } catch {
      return { success: false, message: 'Reset session expired. Please request a new code.' };
    }

    if (Date.now() > parsedReset.expiresAt) {
      sessionStorage.removeItem(RESET_SESSION_KEY);
      return { success: false, message: 'Verification code expired. Please request a new code.' };
    }

    if (code.trim() !== parsedReset.code) {
      return { success: false, message: 'Invalid verification code. Please double-check and try again.' };
    }

    const accounts = readAccounts();
    const matched =
      accounts.find((acc) => acc.id === parsedReset.accountId) ||
      findAccountByIdentifier(accounts, identifier);

    if (!matched) {
      return { success: false, message: 'Account not found.' };
    }

    const newHash = await hashPassword(newPassword);
    const updatedAccounts = accounts.map((acc) =>
      acc.id === matched.id ? { ...acc, passwordHash: newHash } : acc
    );
    writeAccounts(updatedAccounts);
    sessionStorage.removeItem(RESET_SESSION_KEY);

    return { success: true, message: 'Password reset successfully! You can now sign in.' };
  };

  const changePin = async (currentPin: string, newPin: string) => {
    if (!user) return { success: false, message: 'Not logged in' };
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_BASE_URL}/change-pin`, {
        cache: 'no-store',
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ mobileNumber: user.mobileNumber, currentPin, newPin }),
      });
      const data = await response.json();
      return { success: data.success, message: data.message };
    } catch {
      return { success: false, message: 'Network error. Please try again.' };
    }
  };

  const updateProfile = async (name: string, mobileNumber: string) => {
    if (!user) return { success: false, message: 'Not logged in' };
    const { mode, keepSignedIn } = getActiveAuthMode();

    if (mode === 'local') {
      const updatedUser: User = { ...user, name: name.trim(), mobileNumber: normalizeMobile(mobileNumber) };
      const accounts = readAccounts();
      writeAccounts(
        accounts.map((acc) =>
          acc.id === user.id
            ? { ...acc, name: updatedUser.name, mobileNumber: updatedUser.mobileNumber }
            : acc
        )
      );
      setUser(updatedUser);
      persistSession(updatedUser, 'local', keepSignedIn);
      return { success: true, message: 'Profile updated successfully' };
    }

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_BASE_URL}/users/${user.id}`, {
        cache: 'no-store',
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ name, mobileNumber }),
      });

      if (response.ok) {
        const updatedUserDto = await response.json();
        const updatedUser: User = {
          id: updatedUserDto.id,
          name: updatedUserDto.name,
          mobileNumber: updatedUserDto.mobileNumber,
          isLoggedIn: updatedUserDto.loggedIn,
          isSuspended: updatedUserDto.suspended,
          ritzTokenBalance: updatedUserDto.ritzTokenBalance,
          membership: updatedUserDto.membership,
        };
        setUser(updatedUser);
        persistSession(updatedUser, 'backend', keepSignedIn);
        return { success: true, message: 'Profile updated successfully' };
      } else {
        const errorData = await response.json();
        return { success: false, message: errorData.message || 'Failed to update profile' };
      }
    } catch {
      return { success: false, message: 'Network error. Please try again.' };
    }
  };

  const refreshUser = useCallback(
    async (userOverride?: User | null) => {
      const targetUser = userOverride || user;
      if (!targetUser) return;
      const { mode, keepSignedIn } = getActiveAuthMode();
      if (mode === 'local') return;

      try {
        const url = `${API_BASE_URL}/me`;
        const response = await fetch(url, {
          cache: 'no-store',
        });
        if (response.ok) {
          const data = await response.json();
          const updatedUser: User = {
            id: data.id,
            name: data.name,
            mobileNumber: data.mobileNumber,
            isLoggedIn: data.isLoggedIn || data.loggedIn || true,
            isSuspended: data.isSuspended || data.suspended,
            ritzTokenBalance: data.ritzTokenBalance,
            membership: data.membership,
            email: data.email,
            collegeId: data.collegeId,
          };

          if (updatedUser.isSuspended) {
            clearSessionState();
          } else {
            setUser(updatedUser);
            persistSession(updatedUser, 'backend', keepSignedIn);
          }
        } else if (response.status === 404 || response.status === 401 || response.status === 403) {
          clearSessionState();
        }
      } catch (error) {
        console.error('Error refreshing user data:', error);
      }
    },
    [user, clearSessionState]
  );

  const requestProfileChange = async (name: string, mobileNumber: string, email: string, collegeId?: string) => {
    if (!user) return { success: false, message: 'Not logged in' };
    const { mode, keepSignedIn } = getActiveAuthMode();

    if (mode === 'local') {
      const cleanCollegeId = collegeId?.trim().toUpperCase();
      const updatedUser: User = {
        ...user,
        name: name.trim(),
        mobileNumber: normalizeMobile(mobileNumber),
        email: email.trim().toLowerCase(),
        collegeId: cleanCollegeId || user.collegeId,
      };
      const accounts = readAccounts();
      writeAccounts(
        accounts.map((acc) =>
          acc.id === user.id
            ? {
                ...acc,
                name: updatedUser.name,
                mobileNumber: updatedUser.mobileNumber,
                email: updatedUser.email || acc.email,
                collegeId: updatedUser.collegeId,
              }
            : acc
        )
      );
      if (updatedUser.collegeId) {
        localStorage.setItem('tillo_roll_number', updatedUser.collegeId);
      }
      setUser(updatedUser);
      persistSession(updatedUser, 'local', keepSignedIn);
      return { success: true, message: 'Profile updated successfully.' };
    }

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_BASE_URL}/profile-change-requests`, {
        cache: 'no-store',
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ name, mobileNumber, email, ...(collegeId ? { collegeId } : {}) }),
      });
      const data = await response.json();
      if (response.ok && data.success) {
        return {
          success: true,
          message: data.message || 'Submitted for admin approval.',
          request: data.request,
        };
      }
      return { success: false, message: data.message || 'Failed to submit profile change request' };
    } catch {
      return { success: false, message: 'Network error. Please try again.' };
    }
  };

  const getMyProfileChangeRequest = async (): Promise<{
    pendingRequest: ProfileChangeRequest | null;
    latestRequest: ProfileChangeRequest | null;
  }> => {
    try {
      const { mode } = getActiveAuthMode();
      if (!user || mode === 'local') return { pendingRequest: null, latestRequest: null };
      const response = await fetch(`${API_BASE_URL}/profile-change-requests/me`, {
        cache: 'no-store',
      });
      if (!response.ok) return { pendingRequest: null, latestRequest: null };
      const data = await response.json();
      return {
        pendingRequest: data.pendingRequest || null,
        latestRequest: data.latestRequest || null,
      };
    } catch {
      return { pendingRequest: null, latestRequest: null };
    }
  };

  useEffect(() => {
    const initAuth = async () => {
      try {
        const { user: storedUser, mode } = loadActiveSession();
        if (storedUser) {
          setUser(storedUser);
          if (mode === 'backend') {
            await refreshUser(storedUser);
          }
        }
      } catch (error) {
        console.error('Error during initial auth load:', error);
      } finally {
        setIsLoading(false);
      }
    };
    initAuth();
  }, []);

  // Background status and balance sync (backend sessions only)
  useEffect(() => {
    if (!user?.id) return;
    const { mode } = getActiveAuthMode();
    if (mode === 'local') return;

    const syncUserStatus = async () => {
      await refreshUser();
    };

    const intervalId = setInterval(syncUserStatus, 30000);
    return () => clearInterval(intervalId);
  }, [user?.id, refreshUser]);

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        checkUserExists,
        checkEmailExists,
        login,
        register,
        loginWithGoogle,
        loginAsGuest,
        signInWithCredentials,
        registerGeneralAccount,
        requestPasswordReset,
        resetPasswordWithCode,
        logout,
        changePin,
        updateProfile,
        requestProfileChange,
        getMyProfileChangeRequest,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
