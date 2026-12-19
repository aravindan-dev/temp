export const getApiBaseUrl = (): string => {
  const host = window.location.hostname;
  if (window.location.protocol === 'http:' && (host === 'localhost' || host === '127.0.0.1')) {
    return `http://${host}:8080`;
  }
  return 'https://cmsapi.rit-services.in';
};

export const formatImageUrl = (rawImg?: string): string => {
  if (!rawImg) return '';
  const trimmed = rawImg.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('data:') || trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    return trimmed;
  }
  if (trimmed.startsWith('/uploads/') || trimmed.startsWith('uploads/')) {
    const cleanPath = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
    return `${getApiBaseUrl()}${cleanPath}`;
  }
  // Otherwise treat as base64 string
  return `data:image/png;base64,${trimmed}`;
};

