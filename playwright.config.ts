import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "./tests/browser",
  timeout: 90000,
  expect: { timeout: 12000 },
  workers: 1,
  use: {
    baseURL: process.env.PLANNER_WEB_URL || "http://localhost:3000",
    viewport: { width: 1280, height: 900 },
    trace: "off",
  },
  reporter: "list",
});
