import { defineConfig } from "@playwright/test"
import { join } from "node:path"

export default defineConfig({
  testDir: "./tests",
  workers: 1,
  use: { baseURL: "http://localhost:3101", channel: "msedge", headless: true },
  webServer: {
    command: "bun run dev --port 3101",
    url: "http://localhost:3101",
    reuseExistingServer: false,
    timeout: 120000,
    env: {
      TENVO_BUILD_DIR: ".next-test",
      TENVO_DATA_PATH: join(process.cwd(), ".data", "verification-" + process.pid + ".sqlite"),
    },
  },
})

