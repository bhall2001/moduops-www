/// <reference types="vitest" />

import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// Docusaurus resolves `@docusaurus/*`, `@theme/*`, and `@site/*` at build time.
// Under Vitest those aliases must be stubbed so component modules import cleanly
// in isolation. Tests that need real behavior should mock these explicitly.
const stub = fileURLToPath(new URL("./src/test/stubs/empty.ts", import.meta.url));

export default defineConfig({
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./src/test/setup.ts"],
    include: ["src/**/*.{test,spec}.{ts,tsx}"],
  },
  resolve: {
    alias: [
      { find: /^@docusaurus\/.*/, replacement: stub },
      { find: /^@theme\/.*/, replacement: stub },
      { find: /^@site\/.*/, replacement: stub },
    ],
  },
});
