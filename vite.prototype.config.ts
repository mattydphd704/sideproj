import { defineConfig } from "vite";
import tailwindcss from "@tailwindcss/vite";

// Builds the clickable prototype (src/prototype) as one JS and one CSS file,
// which scripts/build-prototype.mjs inlines into a single HTML page. No Worker, no server.
export default defineConfig({
  plugins: [tailwindcss()],
  define: { __APP_VERSION__: JSON.stringify("prototype"), __PREVIEW_SAMPLES__: "true" }, // scenarios use the samples
  oxc: { jsx: { runtime: "automatic" } },
  build: {
    outDir: "dist/prototype",
    emptyOutDir: true,
    cssCodeSplit: false,
    modulePreload: false,
    assetsInlineLimit: 100_000, // inline the heading font (AR-11) so the prototype stays one file
    rollupOptions: { input: "prototype.html" },
  },
});
