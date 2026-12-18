import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
export default defineConfig(({ mode }) => ({
  plugins: [react()],
  build: { copyPublicDir: mode !== 'site' },
  server: { proxy: { '/api': 'http://127.0.0.1:3100' } },
}))
