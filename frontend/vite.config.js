import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      // Any request to /api gets forwarded to the backend — this means the
      // browser sees everything as same-origin, so we don't need to deal
      // with CORS configuration on the Spring Boot side at all.
      '/api': {
        target: 'http://localhost:8080',
        changeOrigin: true
      }
    }
  }
})