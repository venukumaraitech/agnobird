/**
 * Runs the renderer in a normal browser with an in-memory host (src/renderer/src/host/web.ts).
 * Used for fast UI iteration and screenshots; the Electron app is the product.
 */
import { resolve } from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  root: resolve(__dirname, 'src/renderer'),
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': resolve(__dirname, 'src/renderer/src'),
      '@shared': resolve(__dirname, 'src/shared'),
    },
  },
  server: { port: 5199, strictPort: true },
})
