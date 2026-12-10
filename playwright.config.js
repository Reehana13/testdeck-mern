import { defineConfig, devices } from '@playwright/test';

const API_PORT = 5055;
const WEB_PORT = 5180;

export default defineConfig({
  testDir: './e2e',
  timeout: 60_000,
  fullyParallel: false,
  workers: 1,
  reporter: [['list'], ['html', { open: 'never', outputFolder: 'e2e-report' }]],
  use: {
    baseURL: `http://localhost:${WEB_PORT}`,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: [
    {
      // Isolated API with a fresh in-memory MongoDB and the demo seed.
      command: `PORT=${API_PORT} CLIENT_ORIGIN=http://localhost:${WEB_PORT} node server/src/dev-memory.js`,
      url: `http://localhost:${API_PORT}/api/health`,
      timeout: 120_000,
      reuseExistingServer: false,
    },
    {
      // E2E runs against the production build, served by vite preview.
      command: `npm --prefix client run build && API_URL=http://localhost:${API_PORT} npm --prefix client run preview -- --port ${WEB_PORT} --strictPort`,
      url: `http://localhost:${WEB_PORT}`,
      timeout: 60_000,
      reuseExistingServer: false,
    },
  ],
});
