import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// vite.config.js - EcoCode
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
  },
})
