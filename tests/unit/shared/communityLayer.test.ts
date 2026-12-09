import { describe, expect, it } from 'vitest';
import type { CommunityLayer } from '@ign/mobile-core';

import { getCommunityLayerGeometryType, getCommunityLayerTitle } from '@/shared/utils/communityLayer';

describe('getCommunityLayerTitle', () => {
  it('uses the title of the layer, then the title or the name of its table', () => {
    const withTitle = { id: 7, title: 'Tronçons', table: { title: 'Table des tronçons', name: 'troncon_de_route' } } as unknown as CommunityLayer;
    const withTableTitle = { id: 7, title: '', table: { title: 'Table des tronçons', name: 'troncon_de_route' } } as unknown as CommunityLayer;
    const withTableName = { id: 7, title: '', table: { title: '', name: 'troncon_de_route' } } as unknown as CommunityLayer;
    const withoutName = { id: 3, title: '' } as unknown as CommunityLayer;

    expect(getCommunityLayerTitle(withTitle)).toBe('Tronçons');
    expect(getCommunityLayerTitle(withTableTitle)).toBe('Table des tronçons');
    expect(getCommunityLayerTitle(withTableName)).toBe('troncon_de_route');
    expect(getCommunityLayerTitle(withoutName)).toBe('');
  });
});

describe('getCommunityLayerGeometryType', () => {
  it('reads the type of the geometry column of the table', () => {
    const points = {
      id: 1,
      title: 'Bornes',
      table: { geometryName: 'geom', columns: { geom: { name: 'geom', type: 'MultiPoint' } } },
    } as unknown as CommunityLayer;
    const lines = {
      id: 2,
      title: 'Tronçons',
      table: { geometryName: 'geometrie', columns: { geometrie: { name: 'geometrie', type: 'LineString' } } },
    } as unknown as CommunityLayer;
    const polygons = {
      id: 3,
      title: 'Bâtiments',
      table: { geometryName: 'geometrie', columns: { geometrie: { name: 'geometrie', type: 'MultiPolygon' } } },
    } as unknown as CommunityLayer;

    expect(getCommunityLayerGeometryType(points)).toBe('Point');
    expect(getCommunityLayerGeometryType(lines)).toBe('LineString');
    expect(getCommunityLayerGeometryType(polygons)).toBe('Polygon');
  });

  it('returns null when the geometry type is unknown or missing', () => {
    const anyGeometry = {
      id: 1,
      title: 'Objets',
      table: { geometryName: 'geometrie', columns: { geometrie: { name: 'geometrie', type: 'Geometry' } } },
    } as unknown as CommunityLayer;
    const withoutGeometryColumn = {
      id: 2,
      title: 'Communes',
      table: { geometryName: 'geometrie', columns: { nom: { name: 'nom', type: 'String' } } },
    } as unknown as CommunityLayer;
    const withoutTable = { id: 3, title: 'Cadastre' } as unknown as CommunityLayer;

    expect(getCommunityLayerGeometryType(anyGeometry)).toBeNull();
    expect(getCommunityLayerGeometryType(withoutGeometryColumn)).toBeNull();
    expect(getCommunityLayerGeometryType(withoutTable)).toBeNull();
    expect(getCommunityLayerGeometryType(null)).toBeNull();
  });
});
