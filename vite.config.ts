import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

// base relative : le site marche aussi dans un sous-dossier (GitHub Pages)
export default defineConfig({
  base: "./",
  plugins: [react()],
  test: {
    environment: "node",
    setupFiles: ["./src/test-setup.ts"],
  },
});
