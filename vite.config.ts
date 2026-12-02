import { defineConfig } from "vite";
import { cloudflare } from "@cloudflare/vite-plugin";
import tailwindcss from "@tailwindcss/vite";
import { execSync } from "node:child_process";

// The commit the app is built from, recorded with each review comment (docs/DEV_REVIEW.md).
const version = (() => { try { return execSync("git rev-parse --short HEAD", { encoding: "utf8" }).trim(); } catch { return "unknown"; } })();

// Builds the web app (src/web) and runs the Worker (src/worker) together.
// JSX is handled by Vite itself; @vitejs/plugin-react isn't needed (ADR-13).
// Sample lists in the preview screens: on for local runs and tests (`vite dev`), off in builds deployed to
// Cloudflare dev, so the TPM sees only what people actually add (TPM, 2026-12-02: "clear all test data").
export default defineConfig(({ command }) => ({
  define: { __APP_VERSION__: JSON.stringify(version), __PREVIEW_SAMPLES__: JSON.stringify(command === "serve") },
  plugins: [
    tailwindcss(),
    // E2E tests point the local database at a throwaway folder (see test/e2e).
    cloudflare(process.env.E2E_STATE_DIR ? { persistState: { path: process.env.E2E_STATE_DIR } } : {}),
  ],
  oxc: { jsx: { runtime: "automatic" } },
}));
