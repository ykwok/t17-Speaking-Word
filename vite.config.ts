import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { asrProxyPlugin } from './server/vite-asr-plugin'

export default defineConfig({
  plugins: [react(), tailwindcss(), asrProxyPlugin()],
})
