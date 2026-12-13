import { defineConfig } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const port = Number(process.env.PORT ?? 3006);
const baseURL = process.env.BASE_URL ?? `http://localhost:${port}`;

function resolveChromiumExecutable(): string | undefined {
  if (process.env.CHROMIUM_PATH && fs.existsSync(process.env.CHROMIUM_PATH)) {
    return process.env.CHROMIUM_PATH;
  }
  const localAppData = process.env.LOCALAPPDATA;
  if (!localAppData) return undefined;
  const msPlaywright = path.join(localAppData, 'ms-playwright');
  if (!fs.existsSync(msPlaywright)) return undefined;

  for (const entry of fs.readdirSync(msPlaywright).sort().reverse()) {
    const fullCandidate = path.join(msPlaywright, entry, 'chrome-win64', 'chrome.exe');
    if (fs.existsSync(fullCandidate)) return fullCandidate;
    const headlessCandidate = path.join(
      msPlaywright,
      entry,
      'chrome-headless-shell-win64',
      'chrome-headless-shell.exe'
    );
    if (fs.existsSync(headlessCandidate)) return headlessCandidate;
  }
  return undefined;
}

const executablePath = resolveChromiumExecutable();

export default defineConfig({
  testDir: './tests',
  timeout: 120_000,
  workers: process.env.CI ? 2 : 2,
  use: {
    baseURL,
    ...(executablePath ? { launchOptions: { executablePath } } : {}),
  },
  webServer: {
    command: process.env.PLAYWRIGHT_START_CMD ?? `node ./node_modules/next/dist/bin/next dev -p ${port}`,
    port,
    reuseExistingServer: process.env.PW_REUSE_SERVER === '1',
    timeout: 120_000,
    env: {
      ...process.env,
      PORT: String(port),
      CT_DEV_OTP_CODE: process.env.CT_DEV_OTP_CODE ?? '123456',
      CT_SESSION_SECRET: process.env.CT_SESSION_SECRET ?? 'v2-local-test-secret-do-not-use-in-prod',
      CT_BOOTSTRAP_ADMIN_PHONES:
        process.env.CT_BOOTSTRAP_ADMIN_PHONES ??
        '9999900001,9999900002,9999900003,9999900004,9999900005',
    },
  },
});
