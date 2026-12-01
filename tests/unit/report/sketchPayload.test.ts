import { describe, expect, it } from 'vitest';
import Feature from 'ol/Feature';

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

  it('sends lines with the type the API expects', () => {
    const sketch = JSON.stringify({
      context: {},
      objects: [
        { name: '', type: 'LineString', geometry: 'LINESTRING(2.35 48.85,2.36 48.86)', attributes: {} },
        { name: '', type: 'Point', geometry: 'POINT(2.35 48.85)', attributes: {} },
      ],
    });

    const normalizedSketch = normalizeSketchForApi(sketch);

    expect(JSON.parse(normalizedSketch).objects).toEqual([
      { name: '', type: 'Ligne', geometry: 'LINESTRING(2.35 48.85,2.36 48.86)', attributes: {} },
      { name: '', type: 'Point', geometry: 'POINT(2.35 48.85)', attributes: {} },
    ]);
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
