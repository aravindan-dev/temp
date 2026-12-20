import fs from 'node:fs'
import path from 'node:path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

function jsonBridgeMiddleware(server: any, route: string, fileName: string, mode: 'array' | 'object') {
  const filePath = path.resolve(__dirname, '..', fileName)
  server.middlewares.use(route, (req: any, res: any) => {
    res.setHeader('Content-Type', 'application/json')
    if (req.method === 'GET') {
      try {
        const raw = fs.existsSync(filePath) ? fs.readFileSync(filePath, 'utf-8') : (mode === 'array' ? '[]' : '{}')
        res.end(raw)
      } catch {
        res.end(mode === 'array' ? '[]' : '{}')
      }
      return
    }
    if (req.method === 'POST') {
      let body = ''
      req.on('data', (chunk: any) => { body += chunk })
      req.on('end', () => {
        try {
          const incoming = JSON.parse(body)
          if (mode === 'array') {
            if (Array.isArray(incoming)) {
              fs.writeFileSync(filePath, JSON.stringify(incoming, null, 2))
            } else {
              const existing = fs.existsSync(filePath) ? JSON.parse(fs.readFileSync(filePath, 'utf-8')) : []
              const list = Array.isArray(existing) ? existing : []
              const idx = list.findIndex((o: any) => o.id === incoming.id)
              if (idx >= 0) list[idx] = { ...list[idx], ...incoming }
              else list.unshift(incoming)
              fs.writeFileSync(filePath, JSON.stringify(list, null, 2))
            }
          } else {
            const existing = fs.existsSync(filePath) ? JSON.parse(fs.readFileSync(filePath, 'utf-8')) : {}
            const merged = { ...(typeof existing === 'object' && existing ? existing : {}), ...incoming }
            fs.writeFileSync(filePath, JSON.stringify(merged, null, 2))
          }
          res.end(JSON.stringify({ ok: true }))
        } catch {
          res.statusCode = 400
          res.end(JSON.stringify({ ok: false }))
        }
      })
      return
    }
    res.end(mode === 'array' ? '[]' : '{}')
  })
}

function devOrdersBridge() {
  return {
    name: 'dev-orders-bridge',
    configureServer(server: any) {
      jsonBridgeMiddleware(server, '/__dev-orders', '.dev-counter-orders.json', 'array')
      jsonBridgeMiddleware(server, '/__dev-pos-state', '.dev-pos-state.json', 'object')
      jsonBridgeMiddleware(server, '/__dev-inventory', '.dev-inventory.json', 'object')
      jsonBridgeMiddleware(server, '/__dev-staff', '.dev-staff.json', 'array')
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    devOrdersBridge(),
  ],
  server: {
    port: 5172,
    strictPort: true,
    host: true,
    proxy: {
      '/api': {
        target: 'https://cmsapi.rit-services.in',
        changeOrigin: true,
        secure: false,
      }
    }
  },
})
