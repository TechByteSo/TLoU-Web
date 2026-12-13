const { defineConfig } = require('@playwright/test');
const liveURL = process.env.TEST_BASE_URL;

module.exports = defineConfig({
  testDir: './tests',
  timeout: 30000,
  workers: 2,
  reporter: 'list',
  use: { baseURL: liveURL || 'http://127.0.0.1:4173/TLoU-Web/', headless: true, trace: 'retain-on-failure' },
  projects: [
    { name: 'chromium', use: { browserName: 'chromium' } },
    { name: 'firefox', use: { browserName: 'firefox' } }
  ],
  webServer: liveURL ? undefined : {
    command: process.env.TEST_DIST ? 'node tools/serve.cjs dist' : 'node tools/serve.cjs',
    url: 'http://127.0.0.1:4173/TLoU-Web/',
    reuseExistingServer: false
  }
});
