import { defineConfig } from "vite";
import * as react from "@vitejs/plugin-react";
import tsconfigPaths from "vite-tsconfig-paths";

export default defineConfig({
  plugins: [react.default(), tsconfigPaths()],
  server: { port: Number(process.env.PORT) || 5173 },
  build: {
    rollupOptions: {
      output: {
        // Sépare le vendor stable (React, Radix UI) de l'app : meilleur cache
        // navigateur entre déploiements, le vendor changeant rarement.
        manualChunks(id) {
          if (!id.includes("node_modules")) return undefined;
          if (id.includes("@radix-ui")) return "vendor-radix";
          if (/[\\/]react(-dom|-router-dom)?[\\/]/.test(id)) return "vendor-react";
          return undefined;
        },
      },
    },
  },
});