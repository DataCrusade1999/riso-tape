import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // The core package's ./three build imports three from outside this folder; resolve it from here so the bundle has one copy.
  resolve: { dedupe: ['three'] },
})
