import { expect, test, type Page, type Route } from '@playwright/test';

import { API_URL, mockServers, signIn } from './support/app';
import { COMMUNITY_ID } from './support/testData';

const LAYERS_URL = `${API_URL}/communities/${COMMUNITY_ID}/layers?*`;

// The loading screen is also a "status": keep the outage banner only.
function outageBanner(page: Page) {
  return page.getByRole('status').filter({ hasText: "L'espace Collaboratif est indisponible pour le moment." });
}

/**
 * Opens the map while the request for the layers of the group gets the given answer.
 * mockServers already answers this request: the route set after it takes precedence.
 */
async function openHomeWhenLayersFail(page: Page, answer: (route: Route) => Promise<void>): Promise<void> {
  await mockServers(page);
  await page.route(LAYERS_URL, answer);
  await signIn(page);
  await page.goto('/home');
}

test('warns that the collaborative server is unavailable', async ({ page }) => {
  await openHomeWhenLayersFail(page, async (route) => {
    await route.fulfill({ status: 503, body: 'Service Unavailable' });
  });

  await expect(outageBanner(page)).toContainText('Erreur 503');
});

test('warns when the collaborative server cannot be reached', async ({ page }) => {
  await openHomeWhenLayersFail(page, async (route) => {
    await route.abort('connectionrefused');
  });

  await expect(outageBanner(page)).toContainText('Erreur réseau');
});

test('removes the warning once the server answers again', async ({ page }) => {
  await openHomeWhenLayersFail(page, async (route) => {
    await route.fulfill({ status: 503, body: 'Service Unavailable' });
  });
  await expect(outageBanner(page)).toContainText('Erreur 503');
  await page.route(`${API_URL}/reports?*`, async (route) => {
    await route.fulfill({ json: [] });
  });

  // Opening the reports of the group calls the server, which answers this time.
  await page.getByRole('button', { name: 'Menu' }).click();
  await page.getByRole('button', { name: 'Signalements', exact: true }).click();
  await page.getByRole('button', { name: 'Signalements du groupe' }).click();

  await expect(outageBanner(page)).toBeHidden();
});
