import fs from 'node:fs';
import path from 'node:path';
import { chromium, defineConfig, devices, type PlaywrightTestConfig } from '@playwright/test';

function stripTrailingSlash(value: string): string {
  return value.replace(/\/+$/, '');
}

function isTruthyFlag(value: string | undefined): boolean {
  if (!value) return false;
  const normalized = value.trim().toLowerCase();
  return normalized === '1' || normalized === 'true' || normalized === 'yes';
}

function resolveBrowserChannel(): { channel?: string } {
  const override = process.env.E2E_BROWSER_CHANNEL?.trim();
  if (override === 'bundled') {
    return {};
  }
  if (override) {
    return { channel: override };
  }

  try {
    if (fs.existsSync(chromium.executablePath())) {
      return {};
    }
  } catch {
    // Fall through to system browser channel detection.
  }

  if (process.platform === 'win32') {
    const chromeCandidates = [
      'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
      'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    ];
    if (chromeCandidates.some((candidate) => fs.existsSync(candidate))) {
      return { channel: 'chrome' };
    }

    const edgeCandidates = [
      'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
      'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
    ];
    if (edgeCandidates.some((candidate) => fs.existsSync(candidate))) {
      return { channel: 'msedge' };
    }
  }

  return { channel: 'chrome' };
}

const baseUrl = stripTrailingSlash(process.env.E2E_BASE_URL ?? 'http://127.0.0.1:5173');
const apiUrl = stripTrailingSlash(process.env.E2E_API_URL ?? 'http://127.0.0.1:4000');
const repoRoot = path.resolve(__dirname, process.env.E2E_REPO_ROOT ?? '..');

const skipWebServer = isTruthyFlag(process.env.E2E_SKIP_WEBSERVER);
const apiOnly = isTruthyFlag(process.env.E2E_API_ONLY);

const parsedApiUrl = new URL(apiUrl);
const apiPort = parsedApiUrl.port || (parsedApiUrl.protocol === 'https:' ? '443' : '80');

const parsedBaseUrl = new URL(baseUrl);
const basePort = parsedBaseUrl.port || (parsedBaseUrl.protocol === 'https:' ? '443' : '80');

const backendPrefix = path.resolve(repoRoot, 'backend');
const frontendPrefix = path.resolve(repoRoot, 'frontend');

const backendServer = {
  command: process.env.E2E_BE_CMD ?? `npm --prefix "${backendPrefix}" run dev`,
  url: `${apiUrl}/api/health`,
  reuseExistingServer: !process.env.CI,
  timeout: 60_000,
  stdout: 'pipe' as const,
  stderr: 'pipe' as const,
  env: {
    ...process.env,
    PORT: apiPort,
  },
};

const frontendServer = {
  command:
    process.env.E2E_FE_CMD ??
    `npm --prefix "${frontendPrefix}" run dev -- --host 127.0.0.1 --port ${basePort} --strictPort`,
  url: baseUrl,
  reuseExistingServer: !process.env.CI,
  timeout: 60_000,
  stdout: 'pipe' as const,
  stderr: 'pipe' as const,
  env: {
    ...process.env,
    BACKEND_PORT: apiPort,
  },
};

const webServer: PlaywrightTestConfig['webServer'] = skipWebServer
  ? undefined
  : apiOnly
    ? [backendServer]
    : [backendServer, frontendServer];

const browserLaunchOpts = resolveBrowserChannel();

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 2 : undefined,
  reporter: [
    ['list'],
    ['html', { open: 'never', outputFolder: 'playwright-report' }],
  ],
  outputDir: 'test-results',
  timeout: 30_000,
  expect: {
    timeout: 7_500,
  },
  use: {
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'off',
  },
  ...(webServer ? { webServer } : {}),
  projects: [
    {
      name: 'api',
      testMatch: /api\.spec\.ts/,
      use: {
        baseURL: apiUrl,
      },
    },
    {
      name: 'desktop-chromium',
      testMatch: /app\..*\.spec\.ts/,
      use: {
        ...devices['Desktop Chrome'],
        ...browserLaunchOpts,
        viewport: { width: 1280, height: 800 },
        baseURL: baseUrl,
      },
    },
    {
      name: 'mobile-chromium',
      testMatch: /app\..*\.spec\.ts/,
      use: {
        ...devices['Pixel 5'],
        ...browserLaunchOpts,
        viewport: { width: 375, height: 812 },
        isMobile: true,
        hasTouch: true,
        baseURL: baseUrl,
      },
    },
  ],
});
