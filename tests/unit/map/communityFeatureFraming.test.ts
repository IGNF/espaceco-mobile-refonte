import { describe, expect, it, vi } from 'vitest';
import type View from 'ol/View';

import { frameCommunityFeature } from '@/features/map/utils/communityFeatureFraming';

function fakeView() {
  return { fit: vi.fn(), animate: vi.fn() };
}

describe('frameCommunityFeature', () => {
  it('fits a line or a surface up to zoom 19, zooming in further than the current zoom', () => {
    const view = fakeView();
    const extent = [0, 0, 40, 20];

    frameCommunityFeature(view as unknown as View, extent);

    expect(view.fit).toHaveBeenCalledWith(extent, expect.objectContaining({ maxZoom: 19 }));
    expect(view.animate).not.toHaveBeenCalled();
  });

  it('fits a straight line along an axis, whose extent has no height', () => {
    const view = fakeView();
    const extent = [0, 0, 40, 0];

    frameCommunityFeature(view as unknown as View, extent);

    expect(view.fit).toHaveBeenCalledWith(extent, expect.objectContaining({ maxZoom: 19 }));
  });

  it('centers on a point without changing the zoom', () => {
    const view = fakeView();

    frameCommunityFeature(view as unknown as View, [10, 20, 10, 20]);

    expect(view.animate).toHaveBeenCalledWith(expect.objectContaining({ center: [10, 20] }));
    expect(view.animate).not.toHaveBeenCalledWith(expect.objectContaining({ zoom: expect.anything() }));
    expect(view.animate).not.toHaveBeenCalledWith(expect.objectContaining({ resolution: expect.anything() }));
    expect(view.fit).not.toHaveBeenCalled();
  });
});
