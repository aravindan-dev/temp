/**
 * RITZ Wallet Client Integration Utility
 *
 * Communicates with the RITZ Wallet Service (hosted at https://ritz.rit-services.in or custom host)
 * via the POS backend proxy (/api/ritz/*) with automatic fallback to POS wallet endpoints (/api/wallet/*, /api/auth/me).
 */

import { getApiBaseUrl } from './api';

// Configurable via Vite environment variables or defaults (used for portal redirect URL)
export const RITZ_API_BASE_URL =
  import.meta.env?.VITE_RITZ_API_URL || 'https://ritz.rit-services.in';

export interface RitzBalanceResponse {
  student_id?: string;
  student_name?: string;
  mobile_number?: string;
  balance: number;
  currency?: string;
  can_transact?: boolean;
  status?: string;
}

export interface RitzValidationResponse {
  valid: boolean;
  student_id?: string;
  available_balance: number;
  required_amount: number;
  wallet_status?: string;
  error?: string;
  skipped?: boolean;
}

export interface RitzDebitResponse {
  success: boolean;
  transaction_id?: string;
  reference_id?: string;
  amount?: number;
  previous_balance?: number;
  current_balance?: number;
  status?: string;
  error?: string;
}

export interface RitzRefundResponse {
  success: boolean;
  transaction_id?: string;
  reference_id?: string;
  amount?: number;
  previous_balance?: number;
  current_balance?: number;
  status?: string;
  error?: string;
}

export interface RitzPortalOpenResult {
  openedInNewTab: boolean;
  url: string;
}

/**
 * Standard headers required for Ritz Wallet REST API calls.
 */
function ritzHeaders(idempotencyKey?: string): HeadersInit {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (idempotencyKey) {
    headers['Idempotency-Key'] = idempotencyKey;
  }
  return headers;
}

/**
 * Normalizes phone number into clean 10-digit format.
 */
export function normalizePhoneNumber(phone: string): string {
  if (!phone) return '';
  const digits = phone.replace(/\D/g, '');
  if (digits.length > 10) {
    // If starts with country code e.g. 91
    return digits.slice(-10);
  }
  return digits;
}

/**
 * Generates the seamless RITZ Wallet student recharge portal URL.
 * Format: https://ritz.rit-services.in/?phone=9876543210&name=Rahul+Verma
 */
export function getRitzRechargeUrl(
  phoneNumber: string,
  name?: string,
  studentId?: string,
  amount?: number
): string {
  const normalizedPhone = normalizePhoneNumber(phoneNumber);
  const params = new URLSearchParams();
  if (normalizedPhone) params.set('phone', normalizedPhone);
  if (name && name.trim()) params.set('name', name.trim());
  if (studentId && studentId.trim()) params.set('student_id', studentId.trim());
  if (amount !== undefined && Number.isFinite(amount) && amount > 0) {
    params.set('amount', Math.ceil(amount).toString());
  }
  const qs = params.toString();
  const base = RITZ_API_BASE_URL.replace(/\/+$/, '');
  return qs ? `${base}/?${qs}` : base;
}

/**
 * Redirects to the RITZ Wallet recharge portal in the same tab.
 */
export function openRitzRechargePortal(
  phoneNumber: string,
  name?: string,
  studentId?: string,
  amount?: number,
  _fallbackSameTab = true
): RitzPortalOpenResult {
  void _fallbackSameTab;
  const url = getRitzRechargeUrl(phoneNumber, name, studentId, amount);
  window.location.assign(url);
  return { openedInNewTab: false, url };
}

/**
 * Fetch wallet balance strictly from the RITZ Wallet server (no local POS DB fallback).
 */
export async function fetchRitzBalance(
  phoneNumber: string,
  _userId?: number | string
): Promise<number> {
  void _userId;
  const phone = normalizePhoneNumber(phoneNumber);
  if (!phone) {
    throw new Error('Mobile number is required to fetch RITZ wallet balance');
  }

  const baseUrl = getApiBaseUrl();
  const ritzOrigin = (() => {
    try {
      return new URL(RITZ_API_BASE_URL).origin;
    } catch {
      return RITZ_API_BASE_URL.replace(/\/+$/, '');
    }
  })();

  const balanceUrls = [
    `${ritzOrigin}/api/v1/recharge/balance?phone=${encodeURIComponent(phone)}`,
    `${baseUrl}/api/ritz/students/phone/${phone}/balance`,
  ];

  for (const url of balanceUrls) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 6000);
    try {
      const res = await fetch(url, {
        method: 'GET',
        signal: controller.signal,
      });

      if (res.ok) {
        const data: RitzBalanceResponse = await res.json();
        return typeof data.balance === 'number' ? data.balance : Number(data.balance || 0);
      }
      console.warn(`Ritz balance check (${url}) returned status ${res.status}`);
    } catch (err) {
      console.warn(`Ritz balance check (${url}) failed:`, err);
    } finally {
      clearTimeout(timeoutId);
    }
  }

  throw new Error('Unable to fetch wallet balance from RITZ server');
}

/**
 * Validates if the user has sufficient tokens without debiting.
 * Falls back gracefully if the RITZ proxy endpoint is unavailable so backend /api/orders remains authoritative.
 */
export async function validateRitzBalance(
  phoneNumber: string,
  amount: number
): Promise<RitzValidationResponse> {
  const phone = normalizePhoneNumber(phoneNumber);
  if (!phone) {
    return {
      valid: true,
      available_balance: amount,
      required_amount: amount,
      skipped: true,
    };
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 6000);

  try {
    const res = await fetch(`${getApiBaseUrl()}/api/ritz/transactions/validate`, {
      method: 'POST',
      headers: ritzHeaders(),
      body: JSON.stringify({
        phone_number: phone,
        amount,
      }),
      signal: controller.signal,
    });

    if (res.status === 404 || res.status === 405 || res.status >= 500) {
      return {
        valid: true,
        available_balance: amount,
        required_amount: amount,
        skipped: true,
      };
    }

    const data = await res.json();
    return data;
  } catch (err: unknown) {
    console.warn('Ritz balance pre-validation unavailable, deferring to backend order check:', err);
    return {
      valid: true,
      available_balance: amount,
      required_amount: amount,
      skipped: true,
    };
  } finally {
    clearTimeout(timeoutId);
  }
}

/**
 * Deduct / spend tokens directly on the Ritz Server with idempotency key.
 * POST /api/v1/transactions/debit
 */
export async function debitRitzTokens(params: {
  phoneNumber: string;
  amount: number;
  referenceId: string;
  description?: string;
  merchantId?: string;
  idempotencyKey?: string;
}): Promise<RitzDebitResponse> {
  const phone = normalizePhoneNumber(params.phoneNumber);
  const idemKey = params.idempotencyKey || `IDEM-${params.referenceId}-${Date.now()}`;

  const res = await fetch(`${getApiBaseUrl()}/api/ritz/transactions/debit`, {
    method: 'POST',
    headers: ritzHeaders(idemKey),
    body: JSON.stringify({
      phone_number: phone,
      amount: params.amount,
      reference_id: params.referenceId,
      merchant_id: params.merchantId || 'TILLO',
      description: params.description || 'Canteen Food Order',
    }),
  });

  const data = await res.json();
  if (!res.ok) {
    return {
      success: false,
      error: data.error || data.message || `Ritz transaction failed (${res.status})`,
    };
  }

  return data;
}

/**
 * Standard app auth headers for local POS backend endpoints (cookies sent automatically).
 */
export function authHeaders(): HeadersInit {
  return {
    'Content-Type': 'application/json',
  };
}
