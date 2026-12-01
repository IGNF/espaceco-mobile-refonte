import { afterEach, describe, expect, it, vi } from 'vitest';

import { createStyleImageObjectUrl } from '@/infra/api/styleDocument';

/**
 * Runs createStyleImageObjectUrl and returns the image it put behind the object URL.
 */
function getCreatedImage(response: { data?: unknown; headers?: unknown }): Blob {
  const createObjectURL = vi.spyOn(URL, 'createObjectURL');

  createStyleImageObjectUrl(response);

  return createObjectURL.mock.calls[0][0] as Blob;
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('createStyleImageObjectUrl', () => {
  it('creates an image from the bytes received on the web', async () => {
    const bytes = new Uint8Array([0x89, 0x50, 0x4e, 0x47]);

    const image = getCreatedImage({ data: bytes.buffer, headers: { 'content-type': 'image/svg+xml' } });

    expect(image.type).toBe('image/svg+xml');
    expect(new Uint8Array(await image.arrayBuffer())).toEqual(bytes);
  });

  it('decodes the base64 text received on Android and iOS', async () => {
    // CapacitorHttp sends the image as base64 text: "iVBORw==" holds the first 4 bytes of a PNG file.
    const image = getCreatedImage({ data: 'iVBORw==', headers: { 'Content-Type': 'image/png' } });

    expect(image.type).toBe('image/png');
    expect(new Uint8Array(await image.arrayBuffer())).toEqual(new Uint8Array([0x89, 0x50, 0x4e, 0x47]));
  });

  it('uses the PNG type when the response has no content type', () => {
    const image = getCreatedImage({ data: 'iVBORw==' });

    expect(image.type).toBe('image/png');
  });

  it('throws when the response has no image', () => {
    expect(() => createStyleImageObjectUrl({ data: '' })).toThrow('Style image response has no data');
    expect(() => createStyleImageObjectUrl({})).toThrow('Style image response has no data');
  });
});
