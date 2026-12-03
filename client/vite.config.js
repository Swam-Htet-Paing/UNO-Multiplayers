import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
  ],
  server: {
    host: true, // listen on all interfaces, not just localhost
    // Vite rejects unknown Host headers. Add your tunnel domain(s) here.
    allowedHosts: ['.devtunnels.ms'],
    proxy: {
      // REST API (auth, avatar upload, stats)
      '/api': { target: 'http://127.0.0.1:5000', changeOrigin: true },
      // Socket.IO (polling + websocket upgrade)
      '/socket.io': { target: 'http://127.0.0.1:5000', ws: true, changeOrigin: true },
    },
  },
})