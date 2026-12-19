import { defineConfig } from "vite";
import * as react from "@vitejs/plugin-react";
import tsconfigPaths from "vite-tsconfig-paths";

export default defineConfig({
  plugins: [react.default(), tsconfigPaths()],
  server: { port: Number(process.env.PORT) || 5173 },
  build: {
    rollupOptions: {
      output: {
        // Sépare le vendor stable (React + Radix UI) de l'app : meilleur cache
        // navigateur entre déploiements, le vendor changeant rarement.
        // Radix et React doivent rester dans le même chunk : Radix utilise
        // React.forwardRef au chargement du module, donc un chunk séparé qui
        // s'exécute avant celui de React casse l'app (page blanche).
        manualChunks(id) {
          if (!id.includes("node_modules")) return undefined;
          if (id.includes("@radix-ui") || /[\\/]react(-dom|-router-dom)?[\\/]/.test(id)) {
            return "vendor-react";
          }
          return undefined;
        },
      },
    },
  },
});