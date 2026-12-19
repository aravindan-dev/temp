/**
 * Temporary feature flags.
 * Set WALLET_ENABLED to true to restore the Ritz Digital Wallet system.
 */
export const WALLET_ENABLED = true;

/**
 * Razorpay live Key ID (public key).
 * The backend /api/payments/create response also returns keyId dynamically.
 */
export const RAZORPAY_KEY_ID =
  import.meta.env?.VITE_RAZORPAY_KEY_ID || '';
