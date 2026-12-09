import { describe, expect, it } from 'vitest';

import {
  shouldRecordTracePoint,
  type TracePointRecordingRule,
} from '@/features/report/utils/traceRecording';

describe('shouldRecordTracePoint', () => {
  it('always keeps the first point of a trace', () => {
    const rule: TracePointRecordingRule = { minDistanceMeters: 5, recordingInterval: { value: 10, unit: 'seconds' } };

    const shouldRecord = shouldRecordTracePoint(rule, 0, 0, true);

    expect(shouldRecord).toBe(true);
  });

  it('skips a point closer than the minimum distance', () => {
    const rule: TracePointRecordingRule = { minDistanceMeters: 5, recordingInterval: { value: 10, unit: 'seconds' } };

    const shouldRecord = shouldRecordTracePoint(rule, 4, 60, false);

    expect(shouldRecord).toBe(false);
  });

  it('keeps a point past the minimum distance when there is no interval', () => {
    const rule: TracePointRecordingRule = { minDistanceMeters: 5 };

    const shouldRecord = shouldRecordTracePoint(rule, 5, 0, false);

    expect(shouldRecord).toBe(true);
  });

  it('waits for the distance of a meters interval', () => {
    const rule: TracePointRecordingRule = { minDistanceMeters: 5, recordingInterval: { value: 20, unit: 'meters' } };

    expect(shouldRecordTracePoint(rule, 19, 60, false)).toBe(false);
    expect(shouldRecordTracePoint(rule, 20, 0, false)).toBe(true);
  });

  it('waits for the time of a seconds interval', () => {
    const rule: TracePointRecordingRule = { minDistanceMeters: 5, recordingInterval: { value: 10, unit: 'seconds' } };

    expect(shouldRecordTracePoint(rule, 50, 9, false)).toBe(false);
    expect(shouldRecordTracePoint(rule, 50, 10, false)).toBe(true);
  });
});
