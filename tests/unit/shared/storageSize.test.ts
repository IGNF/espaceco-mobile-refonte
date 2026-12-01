import { describe, expect, it } from 'vitest';

import { formatSizeFromBytes, formatSizeFromMb } from '@/shared/utils/storageSize';

describe('formatSizeFromBytes', () => {
  it('formats a size in megabytes with two decimals', () => {
    // 1 Mo = 1024 × 1024 bytes.
    expect(formatSizeFromBytes(1572864)).toBe('1,50 Mo');
    expect(formatSizeFromBytes(0)).toBe('0,00 Mo');
  });
});

describe('formatSizeFromMb', () => {
  it('formats a size in megabytes with one decimal', () => {
    expect(formatSizeFromMb(512)).toBe('512,0 Mo');
    expect(formatSizeFromMb(2.46)).toBe('2,5 Mo');
  });

  it('formats a size of 1024 megabytes or more in gigabytes', () => {
    expect(formatSizeFromMb(1024)).toBe('1,0 Go');
    expect(formatSizeFromMb(1536)).toBe('1,5 Go');
  });

  it('shows a dash when the size is unknown', () => {
    expect(formatSizeFromMb(null)).toBe('-');
  });
});
