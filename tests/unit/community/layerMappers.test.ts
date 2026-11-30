import { describe, expect, it } from 'vitest';

import { mapApiLayerToCommunityLayer, mapApiTable } from '@/domain/community/layerMappers';

describe('mapApiTable', () => {
  it('turns the numbered columns sent by the API into columns indexed by name', () => {
    // The API sends columns as { 0: column, 1: column }, but the app reads table.columns[name].
    const table = mapApiTable({
      columns: {
        0: { name: 'cleabs', type: 'String' },
        1: { name: 'nature', type: 'List' },
      },
    });

    expect(Object.keys(table.columns)).toEqual(['cleabs', 'nature']);
    expect(table.columns.nature.type).toBe('List');
  });

  it('also accepts columns sent as an array and skips columns without a name', () => {
    const table = mapApiTable({
      columns: [{ name: 'nature' }, { type: 'String' }],
    });

    expect(Object.keys(table.columns)).toEqual(['nature']);
    expect(table.columns.nature.type).toBe('string');
  });

  it('reads the snake_case names of the API and removes them', () => {
    const table = mapApiTable({
      id: '12',
      database_id: 3,
      database_name: 'bdtopo',
      table_name: 'troncon_de_route',
      id_name: 'cleabs',
      geometry_name: 'geom',
      read_only: 'false',
      min_zoom_level: '14',
    });

    expect(table).toMatchObject({
      id: 12,
      databaseId: 3,
      database: 'bdtopo',
      name: 'troncon_de_route',
      title: 'troncon_de_route',
      idName: 'cleabs',
      geometryName: 'geom',
      readOnly: false,
      minZoomLevel: 14,
    });
    expect(table).not.toHaveProperty('id_name');
    expect(table).not.toHaveProperty('table_name');
    expect(table).not.toHaveProperty('geometry_name');
  });

  it('uses default values when the API sends nothing', () => {
    const table = mapApiTable({});

    expect(table).toMatchObject({
      id: 0,
      database: '',
      databaseId: 0,
      idName: 'id',
      geometryName: 'geometrie',
      columns: {},
    });
  });

  it('normalizes the column settings used by the contribution form', () => {
    const table = mapApiTable({
      columns: [
        {
          name: 'nature',
          type: 'List',
          title: 'Nature',
          required: '1',
          read_only: 0,
          list_of_values: ['Route', 'Chemin'],
          default_value: 'Route',
          min_length: '2',
        },
      ],
    });

    expect(table.columns.nature).toMatchObject({
      title: 'Nature',
      required: true,
      readOnly: false,
      selectValues: ['Route', 'Chemin'],
      defaultValue: 'Route',
      minLength: 2,
    });
    expect(table.columns.nature).not.toHaveProperty('list_of_values');
    expect(table.columns.nature).not.toHaveProperty('default_value');
  });

  it('keeps number limits as numbers and date limits as text', () => {
    const table = mapApiTable({
      columns: [
        { name: 'largeur', type: 'Double', min_value: '0' },
        { name: 'date_fin', type: 'Date', max_value: '2030-12-31' },
      ],
    });

    expect(table.columns.largeur).toMatchObject({ minValue: 0 });
    expect(table.columns.date_fin).toMatchObject({ maxValue: '2030-12-31' });
  });
});

describe('mapApiLayerToCommunityLayer', () => {
  it('maps the table of a collaborative layer', () => {
    const layer = mapApiLayerToCommunityLayer({
      id: '7',
      title: 'Tronçons',
      table: { id: 12, columns: [{ name: 'nature' }] },
    });

    expect(layer.id).toBe(7);
    expect(layer.title).toBe('Tronçons');
    expect(layer.table?.id).toBe(12);
    expect(Object.keys(layer.table?.columns ?? {})).toEqual(['nature']);
  });

  it('keeps the table id when the API only sends an id', () => {
    const layer = mapApiLayerToCommunityLayer({ id: 7, table: 12 });

    expect(layer.table).toBe(12);
  });

  it('reads the visibility and the format', () => {
    const layer = mapApiLayerToCommunityLayer({ id: 7, visibility: 'false', format: 'csv' });

    expect(layer.visible).toBe(false);
    expect(layer.format).toBe('CSV');
  });

  it('splits an extent sent as text', () => {
    const fromText = mapApiLayerToCommunityLayer({ id: 7, extent: '1,2,3,4' });
    const fromArray = mapApiLayerToCommunityLayer({ id: 7, extent: [1, 2, 3, 4] });

    expect(fromText.extent).toEqual(['1', '2', '3', '4']);
    expect(fromArray.extent).toEqual(['1', '2', '3', '4']);
  });
});
