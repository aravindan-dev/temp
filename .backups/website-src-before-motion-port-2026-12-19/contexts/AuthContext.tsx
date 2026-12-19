/* eslint-disable react-refresh/only-export-components */
import React, { createContext, useContext, useState, useEffect } from 'react';
import type { User, ProfileChangeRequest } from '../types';

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  checkUserExists: (mobileNumber: string) => Promise<{ success: boolean; userExists: boolean; message: string }>;
  checkEmailExists: (email: string) => Promise<{ exists: boolean }>;
  login: (mobileNumber: string, pin: string) => Promise<{ success: boolean; message: string; isSuspended?: boolean }>;
  register: (mobileNumber: string, name: string, pin: string) => Promise<{ success: boolean; message: string }>;
  loginWithGoogle: (idToken: string, mobileNumber?: string, collegeId?: string) => Promise<{ success: boolean; message: string; isSuspended?: boolean; needsMobileNumber?: boolean }>;
  loginAsGuest: (name?: string, mobileNumber?: string) => Promise<{ success: boolean; message: string; isSuspended?: boolean }>;
  logout: () => void;
  changePin: (currentPin: string, newPin: string) => Promise<{ success: boolean; message: string }>;
  updateProfile: (name: string, mobileNumber: string) => Promise<{ success: boolean; message: string }>;
  requestProfileChange: (name: string, mobileNumber: string, email: string, collegeId?: string) => Promise<{ success: boolean; message: string; request?: ProfileChangeRequest }>;
  getMyProfileChangeRequest: () => Promise<{ pendingRequest: ProfileChangeRequest | null; latestRequest: ProfileChangeRequest | null }>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

import { getApiBaseUrl } from '../utils/api';

const API_BASE_URL = getApiBaseUrl() + '/api/auth';

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);


  const checkUserExists = async (mobileNumber: string) => {
    try {
      const response = await fetch(`${API_BASE_URL}/check`, { cache: 'no-store',
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mobileNumber }),
      });
      return await response.json();
    } catch {
      return { success: false, userExists: false, message: 'Network error. Please try again.' };
    }
  };

  const login = async (mobileNumber: string, pin: string) => {
    try {
      const response = await fetch(`${API_BASE_URL}/login`, { cache: 'no-store',
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mobileNumber, pin }),
      });
      const data = await response.json();
      if (data.success && data.user) {
        setUser(data.user);
        localStorage.setItem('user', JSON.stringify(data.user));
        if (data.token) {
          // Session is stored in HttpOnly cookie; never persist JWT in localStorage
        }
        return { success: true, message: data.message };
      }
      return { success: false, message: data.message || 'Login failed', isSuspended: data.suspended || data.isSuspended };
    } catch {
      return { success: false, message: 'Network error. Please try again.' };
    }
  };

  const register = async (mobileNumber: string, name: string, pin: string) => {
    try {
      const response = await fetch(`${API_BASE_URL}/register`, { cache: 'no-store',
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mobileNumber, name, pin }),
      });
      const data = await response.json();
      if (data.success && data.user) {
        setUser(data.user);
        localStorage.setItem('user', JSON.stringify(data.user));
        if (data.token) {
          // Session is stored in HttpOnly cookie; never persist JWT in localStorage
        }
        return { success: true, message: data.message };
      }
      return { success: false, message: data.message || 'Registration failed' };
    } catch {
      return { success: false, message: 'Network error. Please try again.' };
    }
  };

  const checkEmailExists = async (email: string) => {
    try {
      const response = await fetch(`${API_BASE_URL}/check-email`, { cache: 'no-store',
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      return await response.json();
    } catch {
      return { exists: false };
    }
  };

  const loginWithGoogle = async (idToken: string, mobileNumber?: string, collegeId?: string) => {
    try {
      const payloadBody: Record<string, string> = { idToken };
      if (mobileNumber) payloadBody.mobileNumber = mobileNumber;
      if (collegeId) payloadBody.collegeId = collegeId;
      const response = await fetch(`${API_BASE_URL}/firebase-login`, { cache: 'no-store',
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
          collegeId: data.user.collegeId
        };
        setUser(mappedUser);
        localStorage.setItem('user', JSON.stringify(mappedUser));
        if (data.token) {
          // Session is stored in HttpOnly cookie; never persist JWT in localStorage
        }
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

  const loginAsGuest = async (name?: string, mobileNumber?: string) => {
    try {
      const response = await fetch(`${API_BASE_URL}/guest-login`, {
        cache: 'no-store',
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name && name.trim() ? name.trim() : undefined,
          mobileNumber: mobileNumber && mobileNumber.trim() ? mobileNumber.trim() : undefined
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
          membership: data.user.membership || 'Guest Visitor'
        };
        setUser(mappedUser);
        localStorage.setItem('user', JSON.stringify(mappedUser));
        if (data.token) {
          // Session is stored in HttpOnly cookie; never persist JWT in localStorage
        }
        return { success: true, message: data.message };
      }
      return { success: false, message: data.message || 'Guest Login failed', isSuspended: data.suspended || data.isSuspended };
    } catch {
      return { success: false, message: 'Network error. Please try again.' };
    }
  };

  const logout = () => {
    if (user) {
      const token = localStorage.getItem('token');
      fetch(`${API_BASE_URL}/logout`, { cache: 'no-store',
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          ...(token ? { 'Authorization': `Bearer ${token}` } : {})
        },
        body: JSON.stringify({ mobileNumber: user.mobileNumber }),
      });
    }
    setUser(null);
    localStorage.removeItem('user');
    localStorage.removeItem('token');
    localStorage.removeItem('saved_guest_profile');
  };

  const changePin = async (currentPin: string, newPin: string) => {
    if (!user) return { success: false, message: 'Not logged in' };
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_BASE_URL}/change-pin`, { cache: 'no-store',
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          ...(token ? { 'Authorization': `Bearer ${token}` } : {})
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
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_BASE_URL}/users/${user.id}`, { cache: 'no-store',
        method: 'PUT',
        headers: { 
          'Content-Type': 'application/json',
          ...(token ? { 'Authorization': `Bearer ${token}` } : {})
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
          membership: updatedUserDto.membership
        };
        setUser(updatedUser);
        localStorage.setItem('user', JSON.stringify(updatedUser));
        return { success: true, message: 'Profile updated successfully' };
      } else {
        const errorData = await response.json();
        return { success: false, message: errorData.message || 'Failed to update profile' };
      }
    } catch {
      return { success: false, message: 'Network error. Please try again.' };
    }
  };

  const refreshUser = async (userOverride?: User | null) => {
    const targetUser = userOverride || user;
    if (!targetUser) return;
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
          collegeId: data.collegeId
        };

        // Update state and localStorage
        if (updatedUser.isSuspended) {
          logout();
        } else {
          setUser(updatedUser);
          localStorage.setItem('user', JSON.stringify(updatedUser));
        }
      } else if (response.status === 404 || response.status === 401 || response.status === 403) {
        logout();
      }
    } catch (error) {
      console.error('Error refreshing user data:', error);
    }
  };

  const requestProfileChange = async (name: string, mobileNumber: string, email: string, collegeId?: string) => {
    if (!user) return { success: false, message: 'Not logged in' };
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_BASE_URL}/profile-change-requests`, {
        cache: 'no-store',
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { 'Authorization': `Bearer ${token}` } : {})
        },
        body: JSON.stringify({ name, mobileNumber, email, ...(collegeId ? { collegeId } : {}) }),
      });
      const data = await response.json();
      if (response.ok && data.success) {
        return { success: true, message: data.message || 'Submitted for admin approval.', request: data.request };
      }
      return { success: false, message: data.message || 'Failed to submit profile change request' };
    } catch {
      return { success: false, message: 'Network error. Please try again.' };
    }
  };

  const getMyProfileChangeRequest = async (): Promise<{ pendingRequest: ProfileChangeRequest | null; latestRequest: ProfileChangeRequest | null }> => {
    try {
      if (!user) return { pendingRequest: null, latestRequest: null };
      const response = await fetch(`${API_BASE_URL}/profile-change-requests/me`, {
        cache: 'no-store',
      });
      if (!response.ok) return { pendingRequest: null, latestRequest: null };
      const data = await response.json();
      return {
        pendingRequest: data.pendingRequest || null,
        latestRequest: data.latestRequest || null
      };
    } catch {
      return { pendingRequest: null, latestRequest: null };
    }
  };

  useEffect(() => {
    const initAuth = async () => {
      try {
        const savedUser = localStorage.getItem('user');
        if (savedUser) {
          const parsedUser = JSON.parse(savedUser);
          setUser(parsedUser);
          await refreshUser(parsedUser);
        }
      } catch (error) {
        console.error('Error during initial auth load:', error);
      } finally {
        setIsLoading(false);
      }
    };
    initAuth();
  }, []);

  // Background status and balance sync
  useEffect(() => {
    if (!user?.id) return;

    const syncUserStatus = async () => {
      await refreshUser();
    };

    const intervalId = setInterval(syncUserStatus, 30000); // Sync every 30 seconds
    return () => clearInterval(intervalId);
  }, [user?.id]);

  return (
    <AuthContext.Provider value={{ user, isLoading, checkUserExists, checkEmailExists, login, register, loginWithGoogle, loginAsGuest, logout, changePin, updateProfile, requestProfileChange, getMyProfileChangeRequest, refreshUser }}>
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
