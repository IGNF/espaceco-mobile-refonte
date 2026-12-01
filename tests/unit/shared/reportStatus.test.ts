import { describe, expect, it } from 'vitest';
import { ReportStatus } from '@ign/mobile-core';

import { getStatusColor } from '@/shared/utils/reportStatus';

describe('getStatusColor', () => {
  it('returns the color of the status', () => {
    const color = getStatusColor(ReportStatus.Pending_Validation);

    expect(color).toBe('var(--color-warning-tint)');
  });

  it('falls back to grey for a status the app does not know', () => {
    const color = getStatusColor('archived' as ReportStatus);

    expect(color).toBe('var(--color-medium)');
  });
});
