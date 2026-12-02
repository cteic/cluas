import { defineConfig, devices } from '@playwright/test';

// Set BASE_URL to run the suite against a deployed copy instead of local servers.
const deployedUrl = process.env.BASE_URL;

export default defineConfig({
  testDir: './e2e',
  timeout: deployedUrl ? 120_000 : 30_000,
  // A sleeping container takes several seconds to start, so allow for it on a deployed copy.
  expect: { timeout: deployedUrl ? 30_000 : 5_000 },
  use: {
    baseURL: deployedUrl ?? 'http://localhost:5181',
    screenshot: 'only-on-failure',
    // Axe checks run straight after a step changes. Reduced motion keeps fading text from
    // reading as low contrast. A separate test checks the motion itself.
    reducedMotion: 'reduce',
  },
  projects: [
    {
      name: 'chrome',
      use: { ...devices['Desktop Chrome'], channel: process.env.PW_CHANNEL ?? 'chrome' },
    },
  ],
  webServer: deployedUrl
    ? []
    : [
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
          // CI serves the production bundle, so a production-only break fails the suite.
          command: process.env.CI ? 'npx webpack serve --mode production' : 'npm run dev',
          port: 5181,
          timeout: 60_000,
          reuseExistingServer: !process.env.CI,
        },
      ],
});
