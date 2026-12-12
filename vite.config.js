import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
// Sadece bilgisayarda test için (npm run dev): CORS'u proxy ile aşar
export default defineConfig({
  plugins: [react()],
  server: { proxy: { '/mgm': {
    target: 'https://servis.mgm.gov.tr', changeOrigin: true,
    rewrite: p => p.replace(/^\/mgm/, ''),
    headers: { Origin: 'https://www.mgm.gov.tr' } } } }
})
