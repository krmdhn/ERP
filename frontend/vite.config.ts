import path from 'node:path'
import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  // Load env variables for the current mode
  const env = loadEnv(mode, process.cwd(), '')

  // Proxy target: use PROXY_TARGET env var (non-VITE prefix, readable by Node)
  // or fall back to 8001 (E2E) if APP_ENV=testing, else 8000 (dev)
  const proxyTarget =
    env['PROXY_TARGET'] ??
    (env['APP_ENV'] === 'testing' ? 'http://localhost:8001' : 'http://localhost:8000')

  return {
    plugins: [react()],
    resolve: {
      alias: {
        '@': path.resolve(fileURLToPath(new URL('.', import.meta.url)), './src'),
      },
    },
    server: {
      // Proxy /api and /sanctum to Laravel backend.
      // Makes browser treat all requests as same-origin → SameSite=Lax cookies work.
      proxy: {
        '/api': {
          target:              proxyTarget,
          changeOrigin:        true,
          secure:              false,
          cookieDomainRewrite: 'localhost',
        },
        '/sanctum': {
          target:              proxyTarget,
          changeOrigin:        true,
          secure:              false,
          cookieDomainRewrite: 'localhost',
        },
      },
    },
  }
})
