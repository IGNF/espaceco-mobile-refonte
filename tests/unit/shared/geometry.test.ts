import { describe, expect, it } from 'vitest';

import { getGeometryLabelKeyFromType, parsePointGeometry } from '@/shared/utils/geometry';

describe('getGeometryLabelKeyFromType', () => {
  it('returns the translation key of an OpenLayers geometry type', () => {
    expect(getGeometryLabelKeyFromType('Point')).toBe('geometry.types.point');
    expect(getGeometryLabelKeyFromType('LineString')).toBe('geometry.types.lineString');
    expect(getGeometryLabelKeyFromType('MultiPolygon')).toBe('geometry.types.multiPolygon');
  });

  it('returns the unknown key for other types', () => {
    expect(getGeometryLabelKeyFromType('GeometryCollection')).toBe('geometry.types.unknown');
    expect(getGeometryLabelKeyFromType(undefined)).toBe('geometry.types.unknown');
  });
});

describe('parsePointGeometry', () => {
  it('reads the longitude and the latitude of a WKT point', () => {
    // WKT writes the longitude first.
    const position = parsePointGeometry('POINT(2.4247 48.8456)');

    expect(position).toEqual({ lon: 2.4247, lat: 48.8456 });
  });

  it('accepts spaces, lower case and negative coordinates', () => {
    const position = parsePointGeometry('point ( -61.55 16.25 )');

    expect(position).toEqual({ lon: -61.55, lat: 16.25 });
  });

  it('returns null for another geometry', () => {
    const position = parsePointGeometry('LINESTRING(2.42 48.84, 2.43 48.85)');

    expect(position).toBeNull();
  });
});
