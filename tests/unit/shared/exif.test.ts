import { describe, expect, it } from 'vitest';

import { getExifOriginalDate } from '@/shared/utils/exif';

// The smallest JPEG with an EXIF block holding the date the photo was taken (tag DateTimeOriginal).
// The numbers are written big-endian ("MM"), so they read in order.
// The offsets of the EXIF data are counted from the start of the TIFF header.
const jpegWithCaptureDate = new Uint8Array([
  0xff, 0xd8, // start of the JPEG
  0xff, 0xe1, 0x00, 0x48, // EXIF block (APP1) of 72 bytes
  0x45, 0x78, 0x69, 0x66, 0x00, 0x00, // "Exif" followed by two zeros
  // offset 0, TIFF header: "MM", the number 42, first directory at offset 8
  0x4d, 0x4d, 0x00, 0x2a, 0x00, 0x00, 0x00, 0x08,
  // offset 8, first directory: 1 entry, the EXIF directory (tag 0x8769) is at offset 26
  0x00, 0x01,
  0x87, 0x69, 0x00, 0x04, 0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x1a,
  0x00, 0x00, 0x00, 0x00,
  // offset 26, EXIF directory: 1 entry, DateTimeOriginal (tag 0x9003) is a text of 20 characters at offset 44
  0x00, 0x01,
  0x90, 0x03, 0x00, 0x02, 0x00, 0x00, 0x00, 0x14, 0x00, 0x00, 0x00, 0x2c,
  0x00, 0x00, 0x00, 0x00,
  // offset 44, the date
  ...new TextEncoder().encode('2024:06:15 14:30:00\0'),
  0xff, 0xd9, // end of the JPEG
]);

describe('getExifOriginalDate', () => {
  it('reads the date the photo was taken', async () => {
    const file = new File([jpegWithCaptureDate], 'IMG_0001.jpg', { type: 'image/jpeg' });

    const date = await getExifOriginalDate(file);

    // EXIF dates have no time zone: they are read as local time.
    expect(date).toEqual(new Date(2024, 5, 15, 14, 30, 0));
  });

  it('recognizes a JPEG by its name when the file has no type', async () => {
    const file = new File([jpegWithCaptureDate], 'IMG_0001.JPG');

    const date = await getExifOriginalDate(file);

    expect(date).toEqual(new Date(2024, 5, 15, 14, 30, 0));
  });

  it('returns null for a file that is not a JPEG', async () => {
    const file = new File([jpegWithCaptureDate], 'plan.png', { type: 'image/png' });

    const date = await getExifOriginalDate(file);

    expect(date).toBeNull();
  });

  it('returns null for a JPEG without EXIF data', async () => {
    const file = new File([new Uint8Array([0xff, 0xd8, 0xff, 0xd9])], 'photo.jpg', { type: 'image/jpeg' });

    const date = await getExifOriginalDate(file);

    expect(date).toBeNull();
  });

  it('returns null for a file named .jpg that is not a picture', async () => {
    const file = new File(['not a picture'], 'photo.jpg', { type: 'image/jpeg' });

    const date = await getExifOriginalDate(file);

    expect(date).toBeNull();
  });
});
