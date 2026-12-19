import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  cacheDir: 'node_modules/.vite-customer',
  plugins: [react()],
  server: {
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:5005',
        changeOrigin: true
      },
      '/uploads': {
        target: 'http://127.0.0.1:5005',
        changeOrigin: true
      }
    }
  }
})
