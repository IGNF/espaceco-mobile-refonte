import { expect, test, type Page } from '@playwright/test';

import { API_URL, SSO_URL, mockServers, openHome, storeDisplayMode } from './support/app';
import { COMMUNITY_ID, testUser } from './support/testData';

const greenwaysCommunity = {
  id: 2,
  name: 'Guichet des voies vertes',
  description: 'Deuxième groupe de l’utilisateur de test',
  active: true,
};

const bridgesCommunity = {
  id: 3,
  name: 'Guichet des ponts',
  description: 'Groupe que l’utilisateur de test a demandé à rejoindre',
  active: true,
};

// The test user is also a member of the greenways group, and waits for an answer from the bridges group.
const userWithThreeGroups = {
  ...testUser,
  communities_member: [
    ...testUser.communities_member,
    {
      id: 8,
      community_id: greenwaysCommunity.id,
      community_name: greenwaysCommunity.name,
      role: 'member',
      active: true,
      profile: { community_id: greenwaysCommunity.id, themes: [] },
    },
    {
      id: 9,
      community_id: bridgesCommunity.id,
      community_name: bridgesCommunity.name,
      role: 'pending',
      active: true,
      profile: { community_id: bridgesCommunity.id, themes: [] },
    },
  ],
};

// An offline cache of the active group, already downloaded, as the app saves it on the phone.
const downloadedOfflineCache = {
  id: 'offline-cache-1',
  communityId: COMMUNITY_ID,
  communityName: 'Guichet de recette',
  layerKeys: [],
  layers: [],
  zoneNames: ['Saint-Mandé'],
  extents: [],
  loaded: true,
  loadedAt: '2026-11-30T09:00:00.000Z',
};

/**
 * Answers the token revocation the app sends to the SSO at logout.
 * Returns the list of the revoked tokens.
 */
async function mockTokenRevocation(page: Page): Promise<string[]> {
  const revokedTokens: string[] = [];
  await page.route(`${SSO_URL}/revoke`, async (route) => {
    revokedTokens.push(new URLSearchParams(route.request().postData() ?? '').get('token') ?? '');
    await route.fulfill({ status: 200 });
  });
  return revokedTokens;
}

/**
 * Puts an offline cache of the active group on the phone before the app starts.
 */
async function storeOfflineCache(page: Page): Promise<void> {
  await page.addInitScript((offlineCache) => {
    localStorage.setItem('CapacitorStorage.ESPACE_CO_OFFLINE_CACHES', JSON.stringify({ [offlineCache.communityId]: offlineCache }));
  }, downloadedOfflineCache);
}

async function openMyAccountMenu(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Menu' }).click();
  await page.getByRole('button', { name: 'Mon compte' }).click();
}

async function logOut(page: Page): Promise<void> {
  await openMyAccountMenu(page);
  await page.getByRole('button', { name: 'Déconnexion' }).click();
  await page.getByRole('button', { name: 'Se déconnecter' }).click();
}

async function readStoredAccessToken(page: Page): Promise<string | null> {
  return page.evaluate(() => localStorage.getItem('CapacitorStorage.ESPACE_CO_access_token'));
}

test.describe('logout', () => {
  // Cahier de recette : 1.6 Déconnexion
  test('logs out and comes back to the login page', async ({ page }) => {
    const revokedTokens = await mockTokenRevocation(page);
    await openHome(page);

    await openMyAccountMenu(page);
    await expect(page.getByRole('button', { name: 'Mes informations' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Mes groupes' })).toBeVisible();
    await page.getByRole('button', { name: 'Déconnexion' }).click();
    await expect(page.getByRole('heading', { name: 'Déconnectez-vous' })).toBeVisible();
    await page.getByRole('button', { name: 'Se déconnecter' }).click();

    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByText('Connectez-vous', { exact: true })).toBeVisible();
    await expect.poll(() => revokedTokens).toEqual(expect.arrayContaining(['e2e-access-token', 'e2e-refresh-token']));
    expect(await readStoredAccessToken(page)).toBeNull();
  });

  // Cahier de recette : 1.6 Déconnexion
  test('stays logged in when the logout is cancelled', async ({ page }) => {
    await openHome(page);
    await openMyAccountMenu(page);
    await page.getByRole('button', { name: 'Déconnexion' }).click();

    await page.getByRole('button', { name: 'Annuler' }).click();

    await expect(page.getByRole('heading', { name: 'Déconnectez-vous' })).toBeHidden();
    await expect(page).toHaveURL(/\/home$/);
    expect(await readStoredAccessToken(page)).toBe('e2e-access-token');
  });
});

// Cahier de recette : 1.4 Persistance de connexion
test('keeps the user logged in when the app is closed and opened again', async ({ page, context }) => {
  await openHome(page);

  // The user quits the app. The new page does not run signIn(): the app must find the session it kept.
  await page.close();
  const reopenedApp = await context.newPage();
  await mockServers(reopenedApp);
  await reopenedApp.goto('/');

  await expect(reopenedApp.getByText('Bonjour, Agent Recette. Vous êtes connecté en tant que recette')).toBeVisible();
  await reopenedApp.getByRole('button', { name: 'Valider' }).click();
  await reopenedApp.getByRole('button', { name: 'Menu' }).click();
  await expect(reopenedApp.getByRole('navigation', { name: 'Main menu' }).getByText('recette', { exact: true })).toBeVisible();
});

test.describe('network loss', () => {
  // Cahier de recette : 1.7 Fonctionnement en perte de réseau
  test('opens the last account without network from the login page', async ({ page }) => {
    // "Continuer sans connexion" is offered in expert mode only.
    await storeDisplayMode(page, 'expert');
    await mockTokenRevocation(page);
    await openHome(page);
    await logOut(page);
    await expect(page).toHaveURL(/\/login$/);

    await page.context().setOffline(true);
    await page.getByRole('button', { name: 'Continuer sans connexion' }).click();

    await expect(page).toHaveURL(/\/home$/);
    await expect(page.getByRole('heading', { name: 'Aucune connexion réseau' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Activer le mode hors ligne' })).toBeVisible();
  });

  // Cahier de recette : 1.7 Fonctionnement en perte de réseau
  test('warns when the network is lost and tells when it is back', async ({ page }) => {
    await openHome(page);

    await page.context().setOffline(true);

    const offlineWarning = page.getByRole('heading', { name: 'Aucune connexion réseau' });
    // The app can wait 3 seconds before warning, in case the network comes back at once.
    await expect(offlineWarning).toBeVisible({ timeout: 10_000 });
    await expect(page.getByRole('button', { name: 'Activer le mode hors ligne' })).toBeVisible();

    await page.context().setOffline(false);

    await expect(offlineWarning).toBeHidden();
    await expect(page.getByText('Connexion réseau rétablie')).toBeVisible();
  });

  // Cahier de recette : 1.7 Fonctionnement en perte de réseau
  test('offers to leave the offline mode when the network is back', async ({ page }) => {
    await storeOfflineCache(page);
    await openHome(page);
    await page.context().setOffline(true);
    const enableOfflineMode = page.getByRole('button', { name: 'Activer le mode hors ligne' });
    // The app can wait 3 seconds before warning, in case the network comes back at once.
    await expect(enableOfflineMode).toBeVisible({ timeout: 10_000 });
    await enableOfflineMode.click();
    await expect(page.getByText('Mode hors ligne activé', { exact: true })).toBeVisible();

    await page.context().setOffline(false);

    await expect(page.getByRole('heading', { name: 'Connexion réseau rétablie' })).toBeVisible();
    await page.getByRole('button', { name: 'Désactiver le mode hors ligne' }).click();
    await expect(page.getByText('Mode hors ligne activé', { exact: true })).toBeHidden();
  });
});

// Cahier de recette : 1.1 Connexion via l'API-v4 (les informations de compte s'affichent)
test('shows the information of the user', async ({ page }) => {
  await openHome(page);
  await openMyAccountMenu(page);

  await page.getByRole('button', { name: 'Mes informations' }).click();

  const informations = page.getByRole('main').filter({ has: page.getByRole('heading', { name: 'Mes informations' }) });
  await expect(informations.getByText('recette', { exact: true })).toBeVisible();
  await expect(informations.getByText('Agent Recette', { exact: true })).toBeVisible();
  await expect(informations.getByText('recette@example.test', { exact: true })).toBeVisible();
  await expect(informations.getByText('42', { exact: true })).toBeVisible();
});

test.describe('my groups', () => {
  test.beforeEach(async ({ page }) => {
    await page.route(`${API_URL}/communities/${greenwaysCommunity.id}`, async (route) => {
      await route.fulfill({ json: greenwaysCommunity });
    });
    await page.route(`${API_URL}/communities/${greenwaysCommunity.id}/layers?*`, async (route) => {
      await route.fulfill({ json: [] });
    });
    await page.route(`${API_URL}/communities/${bridgesCommunity.id}`, async (route) => {
      await route.fulfill({ json: bridgesCommunity });
    });
    await openHome(page, { user: userWithThreeGroups });
    await openMyAccountMenu(page);
    await page.getByRole('button', { name: 'Mes groupes' }).click();
  });

  // Cahier de recette : 1.0 Création du compte de test (Mes groupes)
  test('lists the groups of the user and the pending request', async ({ page }) => {
    await expect(page.getByRole('button', { name: 'Guichet de recette', pressed: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Guichet des voies vertes', pressed: false })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Guichet des ponts En attente d\'approbation' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Changer pour ce groupe' })).toBeDisabled();
  });

  // Cahier de recette : 5.3d Changer de groupe
  test('switches the active group', async ({ page }) => {
    const layersRequest = page.waitForRequest(`${API_URL}/communities/${greenwaysCommunity.id}/layers?*`);

    await page.getByRole('button', { name: 'Guichet des voies vertes' }).click();
    await page.getByRole('button', { name: 'Changer pour ce groupe' }).click();
    await expect(page.getByText('Vous êtes sur le point d\'activer le profil du groupe Guichet des voies vertes.')).toBeVisible();
    await page.getByRole('button', { name: 'Changer', exact: true }).click();

    await layersRequest;
    await page.getByRole('button', { name: 'Menu' }).click();
    await expect(page.getByRole('navigation', { name: 'Main menu' })).toContainText('Guichet des voies vertes');
    expect(await page.evaluate(() => localStorage.getItem('CapacitorStorage.ESPACE_CO_ACTIVE_COMMUNITY'))).toBe('2');
  });
});
