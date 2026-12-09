import { describe, expect, it } from 'vitest';
import type { CommunityLayer } from '@ign/mobile-core';

import { getCommunityLayerDirectContributionState } from '@/domain/community/directContribution';

describe('getCommunityLayerDirectContributionState', () => {
  it('opens an editable table to direct contribution', () => {
    const layer = {
      id: 7,
      title: 'Tronçons',
      role: 'view, edit',
      table: { name: 'troncon_de_route', editable: true, readOnly: false, tileZoomLevel: 14 },
    } as unknown as CommunityLayer;

    const state = getCommunityLayerDirectContributionState(layer, { pendingChangesCount: 2 });

    expect(state).toEqual({ editable: true, locked: false, pendingChangesCount: 2, isSubmitting: false });
  });

  it('returns undefined for a layer without table', () => {
    // The API can also send only the id of the table.
    const geoserviceLayer = { id: 3, title: 'Cadastre', geoservice: { layers: 'CADASTRALPARCELS' } } as unknown as CommunityLayer;
    const tableIdOnly = { id: 7, title: 'Tronçons', table: 12 } as unknown as CommunityLayer;

    expect(getCommunityLayerDirectContributionState(geoserviceLayer, { pendingChangesCount: 0 })).toBeUndefined();
    expect(getCommunityLayerDirectContributionState(tableIdOnly, { pendingChangesCount: 0 })).toBeUndefined();
  });

  it('locks a read-only table, even when it is said editable', () => {
    const layer = {
      id: 7,
      title: 'Tronçons',
      role: 'edit',
      table: { name: 'troncon_de_route', editable: true, readOnly: true, tileZoomLevel: 14 },
    } as unknown as CommunityLayer;

    const state = getCommunityLayerDirectContributionState(layer, { pendingChangesCount: 0 });

    expect(state).toEqual({ editable: false, locked: true, pendingChangesCount: 0, isSubmitting: false });
  });

  it('locks a table without tile zoom level', () => {
    const layer = {
      id: 7,
      title: 'Tronçons',
      role: 'edit',
      table: { name: 'troncon_de_route', editable: true },
    } as unknown as CommunityLayer;

    const state = getCommunityLayerDirectContributionState(layer, { pendingChangesCount: 0 });

    expect(state?.editable).toBe(false);
  });

  it('locks the layer when the role of the user does not include edit', () => {
    const layer = {
      id: 7,
      title: 'Tronçons',
      role: 'view',
      table: { name: 'troncon_de_route', editable: true, tileZoomLevel: 14 },
    } as unknown as CommunityLayer;

    const state = getCommunityLayerDirectContributionState(layer, { pendingChangesCount: 0 });

    expect(state?.editable).toBe(false);
  });

  it('relies on the table when the layer has no role', () => {
    const editableTable = {
      id: 7,
      title: 'Tronçons',
      table: { name: 'troncon_de_route', tileZoomLevel: 14 },
    } as unknown as CommunityLayer;
    const lockedTable = {
      id: 8,
      title: 'Bâtiments',
      table: { name: 'batiment', editable: false, tileZoomLevel: 14 },
    } as unknown as CommunityLayer;

    const editableState = getCommunityLayerDirectContributionState(editableTable, { pendingChangesCount: 0 });
    const lockedState = getCommunityLayerDirectContributionState(lockedTable, { pendingChangesCount: 0 });

    expect(editableState?.editable).toBe(true);
    expect(lockedState?.editable).toBe(false);
  });

  it('shows an editable layer as locked when the user locked it, and passes the sending state', () => {
    const layer = {
      id: 7,
      title: 'Tronçons',
      role: 'edit',
      table: { name: 'troncon_de_route', editable: true, tileZoomLevel: 14 },
    } as unknown as CommunityLayer;

    const state = getCommunityLayerDirectContributionState(layer, {
      pendingChangesCount: 3,
      locked: true,
      isSubmitting: true,
    });

    expect(state).toEqual({ editable: true, locked: true, pendingChangesCount: 3, isSubmitting: true });
  });
});
