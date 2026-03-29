import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const springTarget = process.env.VITE_DOCKER_SPRING_API_URL || process.env.VITE_SPRING_API_URL || 'http://localhost:8080';
const pythonTarget = process.env.VITE_DOCKER_PYTHON_API_URL || process.env.VITE_PYTHON_API_URL || 'http://localhost:8000';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 3000,
    host: true,
    proxy: {
      '/api': {
        target: springTarget,
        changeOrigin: true,
      },
      '/agent': {
        target: pythonTarget,
        changeOrigin: true,
      },
      '/oauth2': {
        target: springTarget,
        changeOrigin: true,
        xfwd: true,
      },
      '/login': {
        target: springTarget,
        changeOrigin: true,
        xfwd: true,
      },
    },
  },
})
