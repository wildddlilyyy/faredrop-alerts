import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import path from "node:path";
import { defineConfig } from "vite";

// Plain Vite + React SPA. `vite build` emits a static site to dist/; vercel.json
// rewrites every path to index.html so deep links like /app resolve client-side.
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: { "@": path.resolve(__dirname, "./src") },
    dedupe: ["react", "react-dom"],
  },
  build: {
    outDir: "dist",
  },
});
