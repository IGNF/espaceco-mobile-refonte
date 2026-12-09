import { expect, type Page } from '@playwright/test';

import { COMMUNITY_ID, testCommunity, testUser } from './testData';

// Must match VITE_BASE_API_URL in .env.e2e.
export const API_URL = 'https://espacecollaboratif.test/gcms/api';

// Must match VITE_OAUTH_BASE_URL in .env.e2e. The app renews its tokens at SSO_URL/token.
export const SSO_URL = 'https://sso.test/realms/ign/protocol/openid-connect';

const APP_URL = 'http://127.0.0.1:4174';

// The app built for the tests by "npm run build:e2e", in the project folder where the tests run.
const APP_FILES_DIR = 'dist-e2e';

interface MockOptions {
  // The user returned by /users/me. Its profile holds the report themes.
  user?: typeof testUser;
}

/**
 * Answers every request sent outside the app with fake data, so the tests never call a real server.
 * Requests without a mock get a 404.
 * The code of the app is read from the disk, like on a phone where the app is installed: it keeps loading
 * when a test cuts the network with setOffline(). Otherwise, a part of the code loaded late (like the
 * geolocation of Capacitor, on a slow machine) would fail, and the app would reload without network.
 */
export async function mockServers(page: Page, { user = testUser }: MockOptions = {}): Promise<void> {
  // Set on the browser context: the routes of the page always take precedence over it,
  // so a test can mock a request before or after calling this function.
  await page.context().route('**/*', async (route) => {
    const url = route.request().url();
    if (url.startsWith(`${APP_URL}/assets/`)) {
      await route.fulfill({ path: `${APP_FILES_DIR}${new URL(url).pathname}` });
      return;
    }
    if (url.startsWith(APP_URL)) {
      await route.continue();
      return;
    }
    await route.fulfill({ status: 404, body: 'Not mocked in the Playwright tests' });
  });

  await page.route(`${API_URL}/users/me`, async (route) => {
    await route.fulfill({ json: user });
  });

  await page.route(`${API_URL}/communities/${COMMUNITY_ID}`, async (route) => {
    await route.fulfill({ json: testCommunity });
  });

  await page.route(`${API_URL}/communities/${COMMUNITY_ID}/layers?*`, async (route) => {
    await route.fulfill({ json: [] });
  });
}

/**
 * Marks the welcome page and the guided tour as already seen.
 */
export async function skipFirstLaunchScreens(page: Page): Promise<void> {
  await page.addInitScript(() => {
    localStorage.setItem('ESPACE_CO_welcome_seen', 'true');
    localStorage.setItem('ESPACE_CO_onboarding_completed', 'true');
  });
}

interface SessionOptions {
  // Like a phone left unused for a while: the access token has expired, the refresh token is still valid.
  accessTokenExpired?: boolean;
}

/**
 * Stores a valid session, as if the user had logged in through the IGN SSO.
 * Capacitor Preferences saves its values in localStorage with the "CapacitorStorage." prefix.
 */
export async function signIn(page: Page, { accessTokenExpired = false }: SessionOptions = {}): Promise<void> {
  await skipFirstLaunchScreens(page);
  await page.addInitScript(({ user, communityId, accessTokenExpired }) => {
    const inOneHour = String(Date.now() + 60 * 60 * 1000);
    const oneMinuteAgo = String(Date.now() - 60 * 1000);
    localStorage.setItem('CapacitorStorage.ESPACE_CO_access_token', 'e2e-access-token');
    localStorage.setItem('CapacitorStorage.ESPACE_CO_access_token_expires_at', accessTokenExpired ? oneMinuteAgo : inOneHour);
    localStorage.setItem('CapacitorStorage.ESPACE_CO_refresh_token', 'e2e-refresh-token');
    localStorage.setItem('CapacitorStorage.ESPACE_CO_refresh_token_expires_at', inOneHour);
    localStorage.setItem('CapacitorStorage.ESPACE_CO_USER', JSON.stringify(user));
    localStorage.setItem('CapacitorStorage.ESPACE_CO_ACTIVE_COMMUNITY', String(communityId));
  }, { user: testUser, communityId: COMMUNITY_ID, accessTokenExpired });
}

/**
 * Puts reports on the phone before the app starts, as if they had been saved earlier.
 * The app stores them in one object, keyed by report id.
 */
export async function storeReports(page: Page, reports: { id: number }[]): Promise<void> {
  const reportsById = Object.fromEntries(reports.map((report) => [report.id, report]));
  await page.addInitScript((storedReports) => {
    localStorage.setItem('CapacitorStorage.ESPACE_CO_REPORTS', JSON.stringify(storedReports));
  }, reportsById);
}

interface StoredReport {
  comment: string;
  attributes: Record<string, string>;
}

/**
 * Reads the reports saved on the phone, keyed by report id.
 */
export async function readStoredReports(page: Page): Promise<Record<string, StoredReport>> {
  return page.evaluate(() => JSON.parse(localStorage.getItem('CapacitorStorage.ESPACE_CO_REPORTS') ?? '{}'));
}

// The menu display modes as the app stores them: "advanced" is the "Confirmé" mode.
export type DisplayMode = 'beginner' | 'advanced' | 'expert';

/**
 * Puts the menus in a display mode before the app starts, as if the user had chosen it earlier.
 */
export async function storeDisplayMode(page: Page, displayMode: DisplayMode): Promise<void> {
  await page.addInitScript(({ key, displayMode }) => {
    localStorage.setItem(key, displayMode);
  }, { key: `CapacitorStorage.ESPACE_CO_DISPLAY_MODE_${testUser.id}`, displayMode });
}

/**
 * Opens the app with a session and waits for the map page.
 */
export async function openHome(page: Page, options: MockOptions = {}): Promise<void> {
  await mockServers(page, options);
  await signIn(page);
  await page.goto('/home');
  await expect(page.getByRole('button', { name: 'Couches' })).toBeVisible();
}
