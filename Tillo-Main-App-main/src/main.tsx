import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import './mobileMotion.css'
import './webMotion.css'
import './webLayout.css'
import './floatingBars.css'
import { getApiBaseUrl } from './utils/api'

// Ensure HttpOnly session cookies are sent on all API requests and clear any legacy token
localStorage.removeItem('token');
const originalFetch = window.fetch.bind(window);
window.fetch = (input: RequestInfo | URL, init?: RequestInit) => {
  const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
  if (url.startsWith(getApiBaseUrl())) {
    return originalFetch(input, { credentials: 'include', ...init });
  }
  return originalFetch(input, init);
};

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
