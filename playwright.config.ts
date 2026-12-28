import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { defineConfig } from "@playwright/test";

const baseURL = process.env.BASE_URL ?? "http://localhost:3690";

// A new private folder for each run. The test workers read this file too, and get the same folder from the environment.
process.env.BROWSER_TEST_FILES ??= fs.mkdtempSync(path.join(os.tmpdir(), "browser-tests-"));

export default defineConfig({
  testDir: "./tests/e2e",
  // Outside the project: the dev server watches this folder, and freezes when tests write many files in it.
  outputDir: process.env.BROWSER_TEST_FILES,
  testMatch: "**/*.e2e.ts",
  // A failed step should show quickly, not after 30 seconds.
  timeout: 15_000,
  expect: { timeout: 5_000 },
  retries: process.env.CI ? 1 : 0,
  // So many failures mean that the site itself is down. The run fails either way, only sooner.
  maxFailures: 40,
  forbidOnly: true,
  reporter: "line",
  use: { baseURL },
  projects: [
    { name: "phone", use: { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true } },
    { name: "desktop", use: { viewport: { width: 1440, height: 900 } } },
  ],
  webServer: process.env.BASE_URL ? undefined : { command: "bun run dev", url: baseURL, reuseExistingServer: true, timeout: 120_000 },
});
