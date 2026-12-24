import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

function pagesBase(): string {
  if (process.env.VITE_BASE_PATH) return process.env.VITE_BASE_PATH
  if (process.env.GITHUB_ACTIONS === 'true') return '/fgc-combo-lab/'
  return './'
}

export default defineConfig({
  base: pagesBase(),
  plugins: [react()],
  server: {
    host: '127.0.0.1',
    port: 5173,
  },
  preview: {
    host: '127.0.0.1',
    port: 4173,
  },
})
