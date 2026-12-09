import { expect, test } from '@playwright/test';

import { openHome } from './support/app';

test('opens the layers panel', async ({ page }) => {
  await openHome(page);

  await page.getByRole('button', { name: 'Couches' }).click();

  await expect(page.getByRole('heading', { name: 'Mes couches' })).toBeVisible();
});

test('lists the layer groups of the active group', async ({ page }) => {
  await openHome(page);

  await page.getByRole('button', { name: 'Couches' }).click();

  await expect(page.getByRole('button', { name: /^Signalements/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /^Guichet Guichet de recette/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /^Mes flux/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /^Fonds de Carte/ })).toBeVisible();
});

test('closes the layers panel', async ({ page }) => {
  await openHome(page);
  await page.getByRole('button', { name: 'Couches' }).click();
  const title = page.getByRole('heading', { name: 'Mes couches' });
  await expect(title).toBeVisible();

  await page.getByRole('banner').filter({ has: title }).getByRole('button', { name: 'Close' }).click();

  await expect(title).toBeHidden();
});
