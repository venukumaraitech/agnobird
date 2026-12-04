import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Served from https://venukumaraitech.github.io/agnobird/ (see .github/workflows/pages.yml).
export default defineConfig({
  base: '/agnobird/',
  plugins: [react(), tailwindcss()],
})
