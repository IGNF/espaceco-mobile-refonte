import { expect, test, type Locator, type Page } from '@playwright/test';

import { openHome, storeDisplayMode, storeReports } from './support/app';
import { draftReport, testUser } from './support/testData';

/**
 * Turns on every map display setting before the app starts.
 */
async function storeAllMapButtonsShown(page: Page): Promise<void> {
  await page.addInitScript((key) => {
    localStorage.setItem(key, JSON.stringify({
      isZoomEnabled: true,
      isRotationEnabled: true,
      isSearchEnabled: true,
      isMeasureEnabled: true,
      isOnlineVectorCacheEnabled: false,
    }));
  }, `CapacitorStorage.ESPACE_CO_MAP_SETTINGS_${testUser.id}`);
}

async function readStoredMapSettings(page: Page): Promise<Record<string, boolean>> {
  return page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? '{}'), `CapacitorStorage.ESPACE_CO_MAP_SETTINGS_${testUser.id}`);
}

async function openSettings(page: Page): Promise<void> {
  await openHome(page);
  await page.getByRole('button', { name: 'Menu' }).click();
  await page.getByRole('button', { name: 'Paramètres', exact: true }).click();
}

async function closeSettings(page: Page): Promise<void> {
  const title = page.getByRole('heading', { name: 'Paramètres', exact: true });
  await page.getByRole('banner').filter({ has: title }).getByRole('button', { name: 'Close' }).click();
  await expect(title).toBeHidden();
}

/**
 * The switch of a map display setting.
 * Its checkbox has no accessible name: it is found in the row that only holds the setting title.
 */
function settingSwitch(page: Page, title: string): Locator {
  return page.locator('div').filter({ hasText: new RegExp(`^${title}$`) }).getByRole('checkbox');
}

/**
 * Turns a setting on or off by clicking its switch.
 */
async function turnSetting(page: Page, title: string, state: 'on' | 'off'): Promise<void> {
  const settingCheckbox = settingSwitch(page, title);
  // The checkbox is hidden under the drawn switch, so Playwright cannot click it like a user: the click is sent to it directly.
  await settingCheckbox.dispatchEvent('click');
  // Also waits for the app to save the value before the next click.
  await expect(settingCheckbox).toBeChecked({ checked: state === 'on' });
}

/**
 * Turns the map like two fingers would. With a mouse, the map turns with Alt + Shift + drag.
 */
async function rotateMap(page: Page): Promise<void> {
  await page.keyboard.down('Alt');
  await page.keyboard.down('Shift');
  await page.mouse.move(200, 400);
  await page.mouse.down();
  await page.mouse.move(300, 300, { steps: 10 });
  await page.mouse.up();
  await page.keyboard.up('Shift');
  await page.keyboard.up('Alt');
}

test.describe('menu display modes', () => {
  // Cahier de recette : 2.7 Mode débutant
  test('shows only the GNSS trace and advanced settings in beginner mode', async ({ page }) => {
    await storeDisplayMode(page, 'expert');
    await openSettings(page);
    await page.getByRole('button', { name: 'Paramètres avancés' }).click();

    await page.getByRole('combobox').selectOption('Débutant');

    await expect(page.getByRole('button', { name: 'Réglages trace GNSS' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Paramètres avancés' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Affichage de la carte' })).toBeHidden();
    await expect(page.getByRole('button', { name: 'Source GNSS' })).toBeHidden();
    await expect(page.getByRole('button', { name: 'Import / export' })).toBeHidden();
    await expect(page.getByRole('button', { name: /^Maintenance/ })).toBeHidden();
    await closeSettings(page);
    // The GNSS trace button (compass) is not offered to beginners.
    await expect(page.getByRole('button', { name: 'Follow my position' })).toBeHidden();
  });

  // Cahier de recette : 2.8 Mode confirmé
  test('adds the map display, maintenance and import/export settings in confirmed mode', async ({ page }) => {
    await openSettings(page);
    await page.getByRole('button', { name: 'Paramètres avancés' }).click();

    await page.getByRole('combobox').selectOption('Confirmé');

    await expect(page.getByRole('button', { name: 'Affichage de la carte' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Réglages trace GNSS' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Paramètres avancés' })).toBeVisible();
    await expect(page.getByRole('button', { name: /^Maintenance/ })).toBeVisible();
    await expect(page.getByText('No cache', { exact: true })).toBeHidden();
    await expect(page.getByRole('button', { name: 'Import / export' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Source GNSS' })).toBeHidden();
    await expect.poll(() => page.evaluate((key) => localStorage.getItem(key), `CapacitorStorage.ESPACE_CO_DISPLAY_MODE_${testUser.id}`))
      .toBe('advanced');
    await closeSettings(page);
    await expect(page.getByRole('button', { name: 'Follow my position' })).toBeVisible();
  });

  // Cahier de recette : 2.9 Mode expert
  test('adds the GNSS source and no cache settings in expert mode', async ({ page }) => {
    await openSettings(page);
    await page.getByRole('button', { name: 'Paramètres avancés' }).click();

    await page.getByRole('combobox').selectOption('Expert');

    await expect(page.getByRole('button', { name: 'Affichage de la carte' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Source GNSS' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Réglages trace GNSS' })).toBeVisible();
    await expect(page.getByRole('button', { name: /^Maintenance/ })).toBeVisible();
    await expect(page.getByText('No cache', { exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Import / export' })).toBeVisible();
    await closeSettings(page);
    await expect(page.getByRole('button', { name: 'Follow my position' })).toBeVisible();
  });
});

test.describe('map display settings', () => {
  test.beforeEach(async ({ page }) => {
    // The map display settings are hidden in beginner mode.
    await storeDisplayMode(page, 'advanced');
  });

  // Cahier de recette : 3.2 Choix des paramètres d'affichage
  test('shows the zoom, measure and search buttons when their settings are on', async ({ page }) => {
    await openSettings(page);
    await page.getByRole('button', { name: 'Affichage de la carte' }).click();

    // The measure button is the only one hidden by default.
    await turnSetting(page, 'Outils de mesure', 'on');
    await expect(settingSwitch(page, 'Boutons de zoom')).toBeChecked();
    await expect(settingSwitch(page, 'Bouton de recherche')).toBeChecked();
    await closeSettings(page);

    await expect(page.getByRole('button', { name: 'Zoom in' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Zoom out' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Mesurer' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Search' })).toBeVisible();
  });

  // Cahier de recette : 3.2 Choix des paramètres d'affichage
  test('hides the zoom, measure and search buttons when their settings are off', async ({ page }) => {
    await storeAllMapButtonsShown(page);
    await openSettings(page);
    await page.getByRole('button', { name: 'Affichage de la carte' }).click();

    await turnSetting(page, 'Boutons de zoom', 'off');
    await turnSetting(page, 'Bouton de recherche', 'off');
    await turnSetting(page, 'Outils de mesure', 'off');
    await closeSettings(page);

    await expect(page.getByRole('button', { name: 'Zoom in' })).toBeHidden();
    await expect(page.getByRole('button', { name: 'Zoom out' })).toBeHidden();
    await expect(page.getByRole('button', { name: 'Mesurer' })).toBeHidden();
    await expect(page.getByRole('button', { name: 'Search' })).toBeHidden();
    expect(await readStoredMapSettings(page))
      .toMatchObject({ isZoomEnabled: false, isSearchEnabled: false, isMeasureEnabled: false });
  });

  // Cahier de recette : 3.2 Choix des paramètres d'affichage
  test('rotates the map and puts the north back up with the north arrow', async ({ page }) => {
    await openHome(page);
    const northArrow = page.getByRole('button', { name: 'Réinitialiser l’orientation : nord en haut' });
    // The loading screen covers the map until the app is ready.
    await expect(page.getByText('Chargement de l\'application...')).toBeHidden();

    await rotateMap(page);

    await expect(northArrow).toBeVisible();
    await northArrow.click();
    await expect(northArrow).toBeHidden();
  });

  // Cahier de recette : 3.2 Choix des paramètres d'affichage
  test('keeps the map north up while rotation is turned off', async ({ page }) => {
    const northArrow = page.getByRole('button', { name: 'Réinitialiser l’orientation : nord en haut' });
    await openSettings(page);
    await page.getByRole('button', { name: 'Affichage de la carte' }).click();
    await turnSetting(page, 'Rotation de la carte', 'off');
    await closeSettings(page);

    await rotateMap(page);

    // The north arrow is hidden while rotation is off: turn rotation on again to see if the map turned.
    await page.getByRole('button', { name: 'Menu' }).click();
    await page.getByRole('button', { name: 'Paramètres', exact: true }).click();
    await page.getByRole('button', { name: 'Affichage de la carte' }).click();
    await turnSetting(page, 'Rotation de la carte', 'on');
    await closeSettings(page);
    await expect(northArrow).toBeHidden();
    // The same gesture turns the map now that rotation is allowed.
    await rotateMap(page);
    await expect(northArrow).toBeVisible();
  });
});

// Cahier de recette : 4.2e Hors-ligne (suivi)
test('shows the size of the data stored on the phone in Maintenance', async ({ page }) => {
  await storeReports(page, [
    draftReport(1001, 'Route barrée par des travaux'),
    draftReport(1002, 'Panneau de signalisation tombé'),
  ]);
  // Maintenance is hidden in beginner mode.
  await storeDisplayMode(page, 'advanced');
  await openSettings(page);
  await page.getByRole('button', { name: 'Paramètres avancés' }).click();

  await page.getByRole('button', { name: /^Maintenance/ }).click();

  await expect(page.getByRole('heading', { name: 'Maintenance' })).toBeVisible();
  await expect(page.getByRole('term')).toHaveText(['Cache image', 'Cache Vecteur', 'Espace disponible']);
  // Nothing was downloaded in this test: both caches are empty.
  await expect(page.getByRole('definition').nth(0)).toHaveText('0,00 Mo');
  await expect(page.getByRole('definition').nth(1)).toHaveText('0,00 Mo');
  await expect(page.getByText('2 signalements', { exact: true })).toBeVisible();
  await expect(page.getByText(/^2 fichiers - \d+,\d{2} Mo$/)).toBeVisible();
});
