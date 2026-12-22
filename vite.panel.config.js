import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { resolve } from 'path'

function panelSpaRewritePlugin() {
  return {
    name: 'panel-spa-rewrite',
    configureServer(server) {
      server.middlewares.use((req, _res, next) => {
        const url = req.url || '/'
        const isAsset =
          url.startsWith('/api') ||
          url.startsWith('/uploads') ||
          url.startsWith('/src') ||
          url.startsWith('/node_modules') ||
          url.startsWith('/@') ||
          url.includes('.')

        if (!isAsset) {
          req.url = '/panel.html'
        }
        next()
      })
    },
  }
}

// Vercel'de panel ana sitenin içinde /panel/ altında yayınlanır (PANEL_BASE=/panel/).
// O durumda public/ klasörü zaten sitenin kökünde olduğundan ikinci kez kopyalanmaz.
const panelBase = process.env.PANEL_BASE || '/'

export default defineConfig({
  base: panelBase,
  publicDir: panelBase === '/' ? 'public' : false,
  cacheDir: 'node_modules/.vite-panel',
  plugins: [react(), panelSpaRewritePlugin()],
  server: {
    port: 5174,
    strictPort: true,
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:5005',
        changeOrigin: true,
      },
      '/uploads': {
        target: 'http://127.0.0.1:5005',
        changeOrigin: true,
      },
    },
  },
  build: {
    outDir: 'dist-panel',
    emptyOutDir: true,
    rollupOptions: {
      input: resolve(import.meta.dirname, 'panel.html'),
    },
  },
})
