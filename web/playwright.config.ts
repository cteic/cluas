import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  use: { baseURL: 'http://localhost:5181', screenshot: 'only-on-failure' },
  projects: [
    { name: 'chrome', use: { ...devices['Desktop Chrome'], channel: process.env.PW_CHANNEL ?? 'chrome' } },
  ],
  webServer: [
    {
      command: 'cd .. && ./mvnw -q -pl keys-service spring-boot:run',
      port: 8093,
      timeout: 120_000,
      reuseExistingServer: !process.env.CI,
    },
    {
      command: 'cd .. && ./mvnw -q -pl marking-service spring-boot:run',
      port: 8094,
      timeout: 120_000,
      reuseExistingServer: !process.env.CI,
    },
    {
      command: 'npm run dev',
      port: 5181,
      timeout: 60_000,
      reuseExistingServer: !process.env.CI,
    },
  ],
});
