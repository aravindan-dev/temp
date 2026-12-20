import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'

if (import.meta.env.MODE === 'showcase') {
  const { useSampleData } = await import('./showcase');
  useSampleData();
} else if (import.meta.env.DEV && localStorage.getItem('useMockData') !== 'false') {
  const { enableMockDataFromMarkdown } = await import('./data/mockServer');
  enableMockDataFromMarkdown();
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
