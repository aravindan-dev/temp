export function getCounterToken(): string | null {
  return sessionStorage.getItem('counterToken');
}

export async function apiFetch(url: string, options: RequestInit = {}): Promise<Response> {
  const token = getCounterToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const isProd = window.location.hostname.includes('rit-services.in');
  const backendBase = isProd ? 'https://cmsapi.rit-services.in' : '';

  let cleanUrl = url;
  if (url.startsWith('/api')) {
    cleanUrl = `${backendBase}${url}`;
  } else {
    cleanUrl = url.replace(/^http:\/\/(localhost|[^:/]+):8080\/api/, `${backendBase}/api`);
  }

  const response = await fetch(cleanUrl, { ...options, headers });

  if (response.status === 401 || response.status === 403) {
    sessionStorage.removeItem('isCounterLoggedIn');
    sessionStorage.removeItem('counterToken');
    window.location.href = '/login';
  }

  return response;
}
