import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig, loadEnv } from 'vite'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd())

  return {
    devtools: {
      apply: 'serve',
    },
    plugins: [react(), tailwindcss()],
    server: {
      // Le backend n'active pas CORS : en développement, Vite relaie /api vers Express.
      proxy: {
        '/api': env.VITE_API_PROXY_TARGET || 'http://localhost:3000',
      },
    },
    // Tests (Vitest + Testing Library) : npm test
    test: {
      environment: 'jsdom',
      setupFiles: ['./src/test/setup.js'],
    },
  }
})
