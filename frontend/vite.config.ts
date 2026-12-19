import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    host: true,
    port: 5175,
    strictPort: true,
    allowedHosts: [
      'cmsadmin.rit-services.in'
    ],
    proxy: {
      '/api': {
        target: 'https://cmsapi.rit-services.in',
        changeOrigin: true,
        secure: false,
      }
    }
  }
})
