import { expect, test } from '@playwright/test';

import { openHome } from './support/app';

// MATOMO_URL must match VITE_MATOMO_URL in .env.e2e.
// MATOMO_SITE_ID must match matomoSiteId in scripts/EspaceCo/config.js (the default app variant).
const MATOMO_URL = 'https://matomo.test/';
const MATOMO_SITE_ID = '26';

test('counts the visit with the Matomo of the app', async ({ page }) => {
  const trackerScriptRequest = page.waitForRequest(`${MATOMO_URL}matomo.js`);

  await openHome(page);

  await trackerScriptRequest;
  // The real matomo.js never loads in the tests: the commands stay in window._paq, waiting for it.
  const matomoCommands = await page.evaluate(() => window._paq);
  expect(matomoCommands).toEqual(expect.arrayContaining([
    ['trackPageView'],
    ['setTrackerUrl', `${MATOMO_URL}matomo.php`],
    ['setSiteId', MATOMO_SITE_ID],
  ]));
});

test('lets the user refuse the tracking from the About page', async ({ page }) => {
  let optOutScriptRequestCount = 0;
  await page.route(`${MATOMO_URL}index.php?*`, async (route) => {
    optOutScriptRequestCount += 1;
    // Stands in for the script of Matomo, which writes the opt-out form in the block it is given.
    await route.fulfill({
      contentType: 'text/javascript',
      body: "document.getElementById('matomo-opt-out').textContent = 'Formulaire de refus du suivi';",
    });
  });
  await openHome(page);
  const optOutScriptRequest = page.waitForRequest(`${MATOMO_URL}index.php?*`);

  await page.getByRole('button', { name: 'Menu' }).click();
  await page.getByRole('button', { name: 'À propos', exact: true }).click();

  await expect(page.getByRole('heading', { name: 'Suivi Matomo' })).toBeVisible();
  await expect(page.getByText('Formulaire de refus du suivi')).toBeVisible();
  const optOutScriptUrl = new URL((await optOutScriptRequest).url());
  expect(optOutScriptUrl.searchParams.get('module')).toBe('CoreAdminHome');
  expect(optOutScriptUrl.searchParams.get('action')).toBe('optOutJS');
  expect(optOutScriptUrl.searchParams.get('divId')).toBe('matomo-opt-out');
  expect(optOutScriptRequestCount).toBe(1);
});
