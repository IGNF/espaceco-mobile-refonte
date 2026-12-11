import { expect, test, type Page } from '@playwright/test';

import { openHome } from './support/app';
import { testBookCase } from './support/testBook';

const COMPLETION_URL = 'https://data.geopf.fr/geocodage/completion';

async function openSearch(page: Page): Promise<void> {
  await openHome(page);
  await page.getByRole('button', { name: 'Search' }).click();
}

async function openCoordinateSearch(page: Page): Promise<void> {
  await openSearch(page);
  // The radio button is hidden behind its styled label.
  await page.getByText('Coordonnées', { exact: true }).click();
}

test.describe('address search', () => {
  test.beforeEach(async ({ page }) => {
    await page.route(`${COMPLETION_URL}?*`, async (route) => {
      await route.fulfill({
        json: {
          status: 'OK',
          results: [{ fulltext: '73 Avenue de Paris, 94160 Saint-Mandé', x: 2.4248, y: 48.8459, kind: 'housenumber' }],
        },
      });
    });
  });

  test('suggests the addresses found by the Géoplateforme', testBookCase('2.2 Recherche'), async ({ page }) => {
    await openSearch(page);
    const completionRequest = page.waitForRequest(`${COMPLETION_URL}?*`);

    await page.getByRole('searchbox', { name: 'Rechercher une adresse' }).pressSequentially('73 avenue de Paris');

    expect(new URL((await completionRequest).url()).searchParams.get('text')).toBe('73 avenue de Paris');
    await expect(page.getByRole('listitem').filter({ hasText: '73 Avenue de Paris, 94160 Saint-Mandé' })).toBeVisible();
  });

  test('closes the suggestions once an address is chosen', testBookCase('2.2 Recherche'), async ({ page }) => {
    await openSearch(page);
    await page.getByRole('searchbox', { name: 'Rechercher une adresse' }).pressSequentially('73 avenue de Paris');
    const suggestion = page.getByRole('listitem').filter({ hasText: '73 Avenue de Paris, 94160 Saint-Mandé' });

    await suggestion.click();

    await expect(suggestion).toBeHidden();
  });
});

test.describe('coordinate search', () => {
  test('refuses a latitude above 90°', async ({ page }) => {
    await openCoordinateSearch(page);

    await page.getByRole('textbox', { name: 'Latitude' }).fill('91');
    await page.getByRole('textbox', { name: 'Longitude' }).fill('2.4248');
    await page.getByRole('button', { name: 'Aller à ces coordonnées' }).click();

    await expect(page.getByText('La latitude ne peut pas dépasser 90°.')).toBeVisible();
  });

  test('asks for the missing value', async ({ page }) => {
    await openCoordinateSearch(page);

    await page.getByRole('textbox', { name: 'Latitude' }).fill('48.8459');
    await page.getByRole('button', { name: 'Aller à ces coordonnées' }).click();

    await expect(page.getByText('Saisissez une valeur.')).toBeVisible();
  });

  test('reads a minus sign as the southern hemisphere', async ({ page }) => {
    await openCoordinateSearch(page);

    await page.getByRole('textbox', { name: 'Latitude' }).fill('-21.1');

    await expect(page.getByRole('textbox', { name: 'Latitude' })).toHaveValue('21.1');
    await expect(page.getByRole('radiogroup', { name: 'Hémisphère de la latitude' }).getByRole('radio', { name: 'S' })).toBeChecked();
  });

  test('converts decimal degrees when switching to degrees, minutes, seconds', async ({ page }) => {
    await openCoordinateSearch(page);
    await page.getByRole('textbox', { name: 'Latitude' }).fill('48.858333');

    await page.getByText('DMS', { exact: true }).click();

    const latitudeFields = page.getByRole('group', { name: 'Latitude' }).getByRole('textbox');
    await expect(latitudeFields.nth(0)).toHaveValue('48');
    await expect(latitudeFields.nth(1)).toHaveValue('51');
    await expect(latitudeFields.nth(2)).toHaveValue('30');
  });
});
