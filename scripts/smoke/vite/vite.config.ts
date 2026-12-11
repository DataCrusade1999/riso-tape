import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// Two pages: the app with riso-tape's CSS, and a bare page without it, so the check can
// prove a plain <button> looks the same on both (no styles leak outside the components).
export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: { input: { main: "index.html", bare: "bare.html" } },
  },
});
