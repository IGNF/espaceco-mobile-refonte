import { describe, expect, it } from 'vitest';
import Feature from 'ol/Feature';
import type Geometry from 'ol/geom/Geometry';
import LineString from 'ol/geom/LineString';
import MultiLineString from 'ol/geom/MultiLineString';
import MultiPolygon from 'ol/geom/MultiPolygon';
import Point from 'ol/geom/Point';
import Polygon from 'ol/geom/Polygon';
import { get as getProjection } from 'ol/proj';
import type { ApiClient } from 'collaboratif-client-api';
import { ReportManager, type IReportStorage } from '@ign/mobile-core';

import { WEB_MERCATOR_PROJECTION } from '@/shared/constants/projections';
import {
  REPORT_FEATURE_KIND_PROP,
  REPORT_OBJECT_KEY_PROP,
  REPORT_OBJECT_LABEL_PROP,
} from '@/features/report/utils/reportObjects';
import {
  normalizeSketchForApi,
  sanitizeFeaturesForSketchPayload,
} from '@/features/report/utils/sketchPayload';

describe('sanitizeFeaturesForSketchPayload', () => {
  it('keeps only the features', () => {
    const feature = new Feature({ nature: 'Route' });

    const features = sanitizeFeaturesForSketchPayload([null, 'text', { nature: 'Route' }, feature]);

    expect(features).toHaveLength(1);
    expect(features[0].getProperties()).toEqual({ nature: 'Route' });
  });

  it('removes the app metadata and keeps the feature fields and id', () => {
    const feature = new Feature({
      nature: 'Route',
      [REPORT_OBJECT_KEY_PROP]: 'routes::id::12',
      [REPORT_OBJECT_LABEL_PROP]: 'Rue de la Paix',
      [REPORT_FEATURE_KIND_PROP]: 'object',
      __espaceco_selected: true,
    });
    feature.setId(12);

    const features = sanitizeFeaturesForSketchPayload([feature]);

    expect(features[0].getProperties()).toEqual({ nature: 'Route' });
    expect(features[0].getId()).toBe(12);
  });

  it('does not change the features shown on the map', () => {
    const feature = new Feature({ nature: 'Route', [REPORT_FEATURE_KIND_PROP]: 'object' });

    sanitizeFeaturesForSketchPayload([feature]);

    expect(feature.getProperties()).toEqual({ nature: 'Route', [REPORT_FEATURE_KIND_PROP]: 'object' });
  });
});

describe('normalizeSketchForApi', () => {
  it('renames context to contexte, as the API expects', () => {
    const sketch = JSON.stringify({ context: { lon: '2.3500000', lat: '48.8500000' }, objects: [] });

    const normalizedSketch = normalizeSketchForApi(sketch);

    expect(JSON.parse(normalizedSketch)).toEqual({
      contexte: { lon: '2.3500000', lat: '48.8500000' },
      objects: [],
    });
  });

  it('removes the app metadata from the object attributes', () => {
    const sketch = JSON.stringify({
      context: {},
      objects: [{
        name: '',
        type: 'Point',
        geometry: 'POINT(2.35 48.85)',
        attributes: {
          nature: 'Route',
          [REPORT_OBJECT_KEY_PROP]: 'routes::id::12',
          [REPORT_FEATURE_KIND_PROP]: 'object',
          __espaceco_selected: true,
        },
      }],
    });

    const normalizedSketch = normalizeSketchForApi(sketch);

    expect(JSON.parse(normalizedSketch).objects[0].attributes).toEqual({ nature: 'Route' });
  });

  it('works on a sketch without objects', () => {
    const sketch = JSON.stringify({ context: { lon: '2.3500000', lat: '48.8500000' } });

    const normalizedSketch = normalizeSketchForApi(sketch);

    expect(JSON.parse(normalizedSketch)).toEqual({ contexte: { lon: '2.3500000', lat: '48.8500000' } });
  });

  it('returns the text unchanged when it is not a JSON object', () => {
    expect(normalizeSketchForApi('not json')).toBe('not json');
    expect(normalizeSketchForApi('[1,2]')).toBe('[1,2]');
  });
});

/**
 * Builds the sketch of a report holding one object, as useSubmitReport does before sending it,
 * and returns that object as the API receives it.
 * Feature2sketch does not use the API client nor the storage.
 */
function objectSentInSketch(geometry: Geometry) {
  const reportManager = new ReportManager({} as ApiClient, { loadParams: async () => null } as unknown as IReportStorage);
  const features = sanitizeFeaturesForSketchPayload([new Feature({ geometry })]);

  const sketch = reportManager.feature2sketch(features, getProjection(WEB_MERCATOR_PROJECTION)!);

  return JSON.parse(normalizeSketchForApi(sketch)).objects[0];
}

// Coordinates in the projection of the map (EPSG:3857), in Saint-Mandé.
const square = [[269900, 6250400], [270000, 6250400], [270000, 6250500], [269900, 6250400]];
const segment = [[269900, 6250400], [270000, 6250500]];

describe('sketch sent with a report', () => {
  // The API refuses an object whose type does not match its geometry: "[sketch error] type and geometry are incompatible" (ticket #116).
  // These pairs are the ones found in the sketches the API holds.
  it.each([
    { geometry: new Point([269900, 6250400]), wkt: 'POINT', type: 'Point' },
    { geometry: new LineString(segment), wkt: 'LINESTRING', type: 'Ligne' },
    { geometry: new MultiLineString([segment]), wkt: 'MULTILINESTRING', type: 'MultiLigne' },
    { geometry: new Polygon([square]), wkt: 'POLYGON', type: 'Polygone' },
    { geometry: new MultiPolygon([[square]]), wkt: 'MULTIPOLYGON', type: 'MultiPolygone' },
  ])('sends a $wkt with the type $type', ({ geometry, wkt, type }) => {
    const sentObject = objectSentInSketch(geometry);

    expect(sentObject.geometry).toMatch(new RegExp(`^${wkt}\\(`));
    expect(sentObject.type).toBe(type);
  });
});
