import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const apiTarget = String(env.VITE_API_URL || '').trim().replace(/\/$/, '')

  return {
    plugins: [react(), tailwindcss()],
    server: {
      host: true,
      allowedHosts: [
        '.ngrok-free.app',
        '.ngrok-free.dev',
        '.ngrok.app',
        '.ngrok.io',
      ],
      proxy: apiTarget
        ? {
            '/api': {
              target: apiTarget,
              changeOrigin: true,
              xfwd: true,
            },
          }
        : undefined,
    },
  }
})
