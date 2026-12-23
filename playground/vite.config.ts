import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // The core package's builds import these from outside this folder; resolve them from here so the bundle has one copy of each.
  resolve: { dedupe: ['three', 'react', 'react-dom', 'radix-ui', 'cmdk'] },
  build: {
    // scripts/check-scene-budget.mjs reads it to add up what each scene loads.
    manifest: true,
    rolldownOptions: { input: ['index.html', 'bands/index.html', 'gazette/index.html'] },
  },
})
