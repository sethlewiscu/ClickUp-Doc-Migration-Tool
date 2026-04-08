import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    proxy: {
      '/clickup-api': {
        target: 'https://api.clickup-stg.com',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/clickup-api/, '/api'),
      },
    },
  },
})
