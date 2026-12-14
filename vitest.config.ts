import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import tsconfigPaths from "vite-tsconfig-paths";

export default defineConfig({
  plugins: [react(), tsconfigPaths()],
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./vitest.setup.ts"],
    // Newer Node versions (seen on 26) define their own localStorage global,
    // undefined without --localstorage-file. Vitest won't replace an existing
    // global with jsdom's, so turn Node's off. No effect on Node 24 (CI).
    execArgv: ["--no-experimental-webstorage"],
    // E2E lives in tests/e2e/ and is run by Playwright, not Vitest
    exclude: ["**/node_modules/**", "**/tests/e2e/**", "**/.open-next/**", "**/waf-demo-app/**"],
    coverage: {
      provider: "v8",
      reporter: ["text", "lcov"],
      include: ["src/lib/**", "src/components/**"],
    },
  },
});
