import { describe, expect, it, vi } from 'vitest';
import type { SketchManager } from '@ign/mobile-core';
import Feature from 'ol/Feature';
import LineString from 'ol/geom/LineString';
import Point from 'ol/geom/Point';
import Polygon from 'ol/geom/Polygon';

import { undoDrawingStep } from '@/features/map/utils/sketchUndo';

// The managers below are plain objects with only what undoDrawingStep uses.
// drawInteraction and sketchFeature_ are private fields of SketchManager and of the OpenLayers Draw.

describe('undoDrawingStep', () => {
  it('removes the last vertex of the drawing in progress', () => {
    const draw = { sketchFeature_: new Feature(), removeLastPoint: vi.fn() };
    const manager = { drawInteraction: draw };

    const undone = undoDrawingStep(manager as unknown as SketchManager, { current: null });

    expect(undone).toBe(true);
    expect(draw.removeLastPoint).toHaveBeenCalledTimes(1);
  });

  it('reopens a finished polygon on its last corner', () => {
    const polygon = new Feature(new Polygon([[[0, 0], [10, 0], [10, 10], [0, 0]]]));
    const draw = { appendCoordinates: vi.fn(), removeLastPoint: vi.fn() };
    const manager = { drawInteraction: draw, getFeatures: () => [polygon], undo: vi.fn(), setMode: vi.fn() };
    const finishedSketchRef = { current: polygon };

    const undone = undoDrawingStep(manager as unknown as SketchManager, finishedSketchRef);

    expect(undone).toBe(true);
    expect(finishedSketchRef.current).toBeNull();
    expect(manager.undo).toHaveBeenCalledTimes(1);
    expect(manager.setMode).toHaveBeenCalledWith('draw-polygon');
    // The closing vertex is left out. The last corner is added twice, then the copy is removed,
    // so that the cursor of OpenLayers 10.11 ends on the last corner.
    expect(draw.appendCoordinates).toHaveBeenCalledWith([[0, 0], [10, 0], [10, 10], [10, 10]]);
    expect(draw.removeLastPoint).toHaveBeenCalledTimes(1);
  });

  it('reopens a finished line with all its vertices', () => {
    const line = new Feature(new LineString([[0, 0], [10, 0], [10, 10]]));
    const draw = { appendCoordinates: vi.fn(), removeLastPoint: vi.fn() };
    const manager = { drawInteraction: draw, getFeatures: () => [line], undo: vi.fn(), setMode: vi.fn() };

    undoDrawingStep(manager as unknown as SketchManager, { current: line });

    expect(manager.setMode).toHaveBeenCalledWith('draw-linestring');
    expect(draw.appendCoordinates).toHaveBeenCalledWith([[0, 0], [10, 0], [10, 10], [10, 10]]);
  });

  it('lets SketchManager undo a point itself', () => {
    const point = new Feature(new Point([0, 0]));
    const manager = { drawInteraction: null, getFeatures: () => [point], undo: vi.fn() };
    const finishedSketchRef = { current: point };

    const undone = undoDrawingStep(manager as unknown as SketchManager, finishedSketchRef);

    expect(undone).toBe(false);
    expect(finishedSketchRef.current).toBe(point);
    expect(manager.undo).not.toHaveBeenCalled();
  });

  it('does nothing when the finished sketch is no longer in the manager', () => {
    const line = new Feature(new LineString([[0, 0], [10, 0]]));
    const manager = { drawInteraction: null, getFeatures: () => [], undo: vi.fn() };

    const undone = undoDrawingStep(manager as unknown as SketchManager, { current: line });

    expect(undone).toBe(false);
    expect(manager.undo).not.toHaveBeenCalled();
  });
});
