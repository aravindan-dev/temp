/**
 * Utility to convert raw stored image URLs or base64 data into full, loadable URLs.
 * Handles:
 * - Full http:// or https:// URLs
 * - data:image base64 URLs
 * - Relative /uploads/ or uploads/ paths
 * - Raw base64 string payloads
 */
export const getDisplayImageUrl = (url?: string): string => {
  if (!url) return '';
  const trimmed = url.trim();
  if (!trimmed) return '';

  if (trimmed.startsWith('data:') || trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    return trimmed;
  }

  // Handle uploaded files (e.g. /uploads/food-images/...)
  if (trimmed.startsWith('/uploads/') || trimmed.startsWith('uploads/')) {
    const cleanPath = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
    if (typeof window !== 'undefined' && window.location.hostname.includes('rit-services.in')) {
      return `https://cmsapi.rit-services.in${cleanPath}`;
    }
    const host = typeof window !== 'undefined' ? window.location.hostname : 'localhost';
    return `http://${host}:8080${cleanPath}`;
  }

  // If it's pure base64 without the data URI scheme
  if (/^[A-Za-z0-9+/=]+$/.test(trimmed) && trimmed.length > 50) {
    return `data:image/png;base64,${trimmed}`;
  }

  // Fallback relative path handling
  const cleanPath = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  if (typeof window !== 'undefined' && window.location.hostname.includes('rit-services.in')) {
    return `https://cmsapi.rit-services.in${cleanPath}`;
  }
  const host = typeof window !== 'undefined' ? window.location.hostname : 'localhost';
  return `http://${host}:8080${cleanPath}`;
};
