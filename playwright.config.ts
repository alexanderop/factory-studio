import { defineConfig } from "@playwright/test";
const production = process.env.TEST_BUILD === "1";
const port = production ? 5188 : 5183;
const baseURL = "http://127.0.0.1:" + port;
export default defineConfig({
  testDir: "e2e",
  use: {
    baseURL,
    channel: "chrome",
    viewport: { width: 1366, height: 840 },
  },
  webServer: {
    reuseExistingServer: !production,
    command: `${production ? "pnpm exec vite preview" : "pnpm dev"} --port ${port} --strictPort --host 127.0.0.1`,
    url: baseURL,
  },
  expect: { timeout: 3500 },
  timeout: 20000,
});
