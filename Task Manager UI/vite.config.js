// vite.config.js
// ============================================================
// Vite is a fast build tool & dev server for frontend apps.
// It serves your files during development and bundles for prod.
// ============================================================

import { defineConfig } from "vite";

export default defineConfig({
  server: {
    proxy: {
      "/api": {
        target: "http://localhost:8000",
        changeOrigin: true,
        secure: false,
        rewrite: (path) => path.replace(/^\/api/, ""),
      },
    },
  },
});
