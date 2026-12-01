import { describe, expect, it } from 'vitest';
import LineString from 'ol/geom/LineString';
import Point from 'ol/geom/Point';
import Polygon from 'ol/geom/Polygon';

import {
  buildMeasureSketch,
  formatSketchMeasure,
  hasEnoughMeasureVertices,
} from '@/features/map/utils/measureGeometry';

// All coordinates are EPSG:3857, on the equator, where one map unit is about one meter.
// OpenLayers measures on a sphere slightly smaller than the EPSG:3857 one, so 100 units give 99.9 m.

describe('hasEnoughMeasureVertices', () => {
  it('needs two vertices for a length and three for an area', () => {
    expect(hasEnoughMeasureVertices('length', 1)).toBe(false);
    expect(hasEnoughMeasureVertices('length', 2)).toBe(true);
    expect(hasEnoughMeasureVertices('area', 2)).toBe(false);
    expect(hasEnoughMeasureVertices('area', 3)).toBe(true);
  });
});

describe('buildMeasureSketch', () => {
  it('returns an empty sketch when no vertex is placed', () => {
    const sketch = buildMeasureSketch('length', [], 'EPSG:3857');

    expect(sketch).toEqual({ geometry: null, labels: [], summary: null });
  });

  it('draws a point and shows no measure after the first vertex', () => {
    const sketch = buildMeasureSketch('length', [[0, 0]], 'EPSG:3857');

    expect(sketch.geometry).toBeInstanceOf(Point);
    expect(sketch.labels).toEqual([]);
    expect(sketch.summary).toBeNull();
  });

  it('shows a single segment once, as the total', () => {
    const sketch = buildMeasureSketch('length', [[0, 0], [100, 0]], 'EPSG:3857');

    expect(sketch.labels).toEqual([{ coordinate: [50, 0], text: '100 m', kind: 'total' }]);
    expect(sketch.summary).toBe('100 m');
  });

  it('labels each segment in its middle and the total on the last vertex', () => {
    const sketch = buildMeasureSketch('length', [[0, 0], [100, 0], [100, 1500]], 'EPSG:3857');

    expect(sketch.geometry?.getCoordinates()).toEqual([[0, 0], [100, 0], [100, 1500]]);
    expect(sketch.labels).toEqual([
      { coordinate: [50, 0], text: '100 m', kind: 'segment' },
      { coordinate: [100, 750], text: '1,5 km', kind: 'segment' },
      { coordinate: [100, 1500], text: '1,6 km', kind: 'total' },
    ]);
    expect(sketch.summary).toBe('1,6 km');
  });

  it('gives no label to a segment of zero length', () => {
    // A double tap places the same vertex twice.
    const sketch = buildMeasureSketch('length', [[0, 0], [100, 0], [100, 0]], 'EPSG:3857');

    expect(sketch.labels).toEqual([{ coordinate: [50, 0], text: '100 m', kind: 'total' }]);
  });

  it('rounds the kilometers from 100 km', () => {
    const sketch = buildMeasureSketch('length', [[0, 0], [150000, 0]], 'EPSG:3857');

    expect(sketch.summary).toBe('150 km');
  });

  it('shows no area before the third vertex', () => {
    const sketch = buildMeasureSketch('area', [[0, 0], [10, 0]], 'EPSG:3857');

    expect(sketch.geometry).toBeInstanceOf(LineString);
    expect(sketch.labels).toEqual([]);
    expect(sketch.summary).toBeNull();
  });

  it('closes the polygon and shows its area at its center', () => {
    const sketch = buildMeasureSketch('area', [[0, 0], [10, 0], [10, 10], [0, 10]], 'EPSG:3857');

    expect(sketch.geometry?.getCoordinates()).toEqual([[[0, 0], [10, 0], [10, 10], [0, 10], [0, 0]]]);
    expect(sketch.labels).toEqual([
      // getInteriorPoint adds a third value: the width of the polygon at that point.
      { coordinate: [5, 5, 10], text: '100 m²', kind: 'total' },
    ]);
    expect(sketch.summary).toBe('100 m²');
  });

  it('shows hectares with one decimal from 10 000 m²', () => {
    const sketch = buildMeasureSketch('area', [[0, 0], [200, 0], [200, 200], [0, 200]], 'EPSG:3857');

    expect(sketch.summary).toBe('4,0 ha');
  });

  it('does not add the closing vertex to the coordinates it receives', () => {
    // The coordinates come from React state, which must not be changed in place.
    const coordinates = [[0, 0], [10, 0], [10, 10]];

    buildMeasureSketch('area', coordinates, 'EPSG:3857');

    expect(coordinates).toEqual([[0, 0], [10, 0], [10, 10]]);
  });
});

describe('formatSketchMeasure', () => {
  it('formats the length of a line', () => {
    const measure = formatSketchMeasure(new LineString([[0, 0], [100, 0]]), 'EPSG:3857');

    expect(measure).toBe('100 m');
  });

  it('formats the area of a polygon', () => {
    const measure = formatSketchMeasure(new Polygon([[[0, 0], [10, 0], [10, 10], [0, 10], [0, 0]]]), 'EPSG:3857');

    expect(measure).toBe('100 m²');
  });

  it('returns no measure for a point or a polygon with less than three vertices', () => {
    const point = formatSketchMeasure(new Point([0, 0]), 'EPSG:3857');
    const flatPolygon = formatSketchMeasure(new Polygon([[[0, 0], [10, 0], [0, 0]]]), 'EPSG:3857');

    expect(point).toBeNull();
    expect(flatPolygon).toBeNull();
  });
});
