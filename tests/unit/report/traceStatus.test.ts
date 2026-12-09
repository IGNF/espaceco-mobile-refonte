import { describe, expect, it, vi } from 'vitest';
import type { TFunction } from 'i18next';

import { formatTraceToolbarStatus } from '@/features/report/utils/traceStatus';

describe('formatTraceToolbarStatus', () => {
  it('shows the recording status with the points and the distance', () => {
    const t = vi.fn((key: string) => key);

    const status = formatTraceToolbarStatus(t as unknown as TFunction, {
      isRecording: true,
      isPaused: false,
      hasTrace: true,
      pointCount: 12,
      distanceMeters: 340,
    });

    expect(status).toBe('reports.createOrEdit.traceToolbar.statusRecording');
    expect(t).toHaveBeenCalledWith('reports.createOrEdit.traceToolbar.statusRecording', {
      pointCount: 12,
      distance: 340,
    });
  });

  it('shows the paused status while the recording is paused', () => {
    const t = vi.fn((key: string) => key);

    const status = formatTraceToolbarStatus(t as unknown as TFunction, {
      isRecording: true,
      isPaused: true,
      hasTrace: true,
      pointCount: 12,
      distanceMeters: 340,
    });

    expect(status).toBe('reports.createOrEdit.traceToolbar.statusPaused');
  });

  it('shows the ready status when a trace is recorded', () => {
    const t = vi.fn((key: string) => key);

    const status = formatTraceToolbarStatus(t as unknown as TFunction, {
      isRecording: false,
      isPaused: false,
      hasTrace: true,
      pointCount: 12,
      distanceMeters: 340,
    });

    expect(status).toBe('reports.createOrEdit.traceToolbar.statusReady');
  });

  it('shows the idle status when there is no trace', () => {
    const t = vi.fn((key: string) => key);

    const status = formatTraceToolbarStatus(t as unknown as TFunction, {
      isRecording: false,
      isPaused: false,
      hasTrace: false,
      pointCount: 0,
      distanceMeters: 0,
    });

    expect(status).toBe('reports.createOrEdit.traceToolbar.statusIdle');
  });
});
