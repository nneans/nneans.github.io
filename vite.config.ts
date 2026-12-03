import { defineConfig } from "vite";

export default defineConfig({
  build: {
    target: "es2020",
    outDir: "dist",
    sourcemap: false,
    // Country flags stay separate files so only the flags a visitor list shows get downloaded.
    assetsInlineLimit: (file) => (file.includes("flag-icons") ? false : undefined),
  },
});
