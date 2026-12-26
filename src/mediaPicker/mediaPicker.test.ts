import { describe, expect, test } from 'bun:test';

import { normalizeDocumentPickerResult } from './documentPicker';
import { inferMediaAssetKind, resolveDocumentPickerMimeTypes } from './mediaKinds';
import { normalizePhotoLibraryResult, resolvePhotoLibraryMediaTypes } from './photoLibraryPicker';
import { readSelectedMediaBytes } from './readSelectedBytes';

import { EXPO_MEDIA_PICKER_FONT_CONTENT_TYPES } from './index';

const BYTES = new Uint8Array([1, 2, 3]);
const readBytes = () => Promise.resolve(BYTES);

describe('Expo media picker boundary', () => {
  test('maps document MIME types and font extensions to canonical media kinds', () => {
    expect(inferMediaAssetKind('image/svg+xml', 'logo.svg')).toBe('image');
    expect(inferMediaAssetKind(undefined, 'Brand.woff2')).toBe('font');
    expect(resolveDocumentPickerMimeTypes(['image', 'audio'])).toEqual(['image/*', 'audio/*']);
    expect(resolveDocumentPickerMimeTypes(['file'])).toBe('*/*');
  });

  test('exposes the font content types the picker requests and classifies', () => {
    expect(EXPO_MEDIA_PICKER_FONT_CONTENT_TYPES).toEqual([
      'application/font-sfnt',
      'application/font-woff',
      'application/font-woff2',
      'application/vnd.ms-fontobject',
      'application/x-font-opentype',
      'application/x-font-ttf',
    ]);
    expect(Object.isFrozen(EXPO_MEDIA_PICKER_FONT_CONTENT_TYPES)).toBe(true);
    expect(resolveDocumentPickerMimeTypes(['font'])).toEqual([
      'font/*',
      ...EXPO_MEDIA_PICKER_FONT_CONTENT_TYPES,
    ]);
    for (const contentType of EXPO_MEDIA_PICKER_FONT_CONTENT_TYPES) {
      expect(inferMediaAssetKind(contentType.toUpperCase(), 'brand')).toBe('font');
    }
  });

  test('normalizes document selection to bytes without leaking the transient URI', async () => {
    const result = await normalizeDocumentPickerResult(
      {
        canceled: false,
        assets: [
          {
            mimeType: 'image/svg+xml',
            name: 'logo.svg',
            size: 3,
            uri: 'content://temporary/logo',
          },
        ],
      },
      ['image'],
      readBytes,
    );

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.selection).toEqual({
      kind: 'image',
      name: 'logo.svg',
      body: BYTES,
      contentType: 'image/svg+xml',
      sizeBytes: 3,
    });
    expect('uri' in result.selection).toBe(false);
  });

  test('rejects document selections outside the requested media kinds', async () => {
    const result = await normalizeDocumentPickerResult(
      {
        canceled: false,
        assets: [{ mimeType: 'audio/mpeg', name: 'song.mp3', uri: 'file:///tmp/song.mp3' }],
      },
      ['image'],
      readBytes,
    );

    expect(result).toEqual({ ok: false, reason: 'unsupported-kind' });
  });

  test('limits photo library picker to image and video kinds', () => {
    expect(resolvePhotoLibraryMediaTypes()).toEqual(['images', 'videos']);
    expect(resolvePhotoLibraryMediaTypes(['image'])).toEqual(['images']);
    expect(resolvePhotoLibraryMediaTypes(['audio', 'font'])).toBeNull();
  });

  test('normalizes photo library metadata without exposing its local URI', async () => {
    const result = await normalizePhotoLibraryResult(
      {
        canceled: false,
        assets: [
          {
            duration: 2400,
            fileName: 'clip.mov',
            fileSize: 3,
            height: 1080,
            mimeType: 'video/quicktime',
            type: 'video',
            uri: 'file:///tmp/clip.mov',
            width: 1920,
          },
        ],
      },
      ['video'],
      readBytes,
    );

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.selection).toMatchObject({
      kind: 'video',
      name: 'clip.mov',
      contentType: 'video/quicktime',
      sizeBytes: 3,
      width: 1920,
      height: 1080,
      durationMs: 2400,
    });
    expect('uri' in result.selection).toBe(false);
  });

  test('reads web picker files without persisting their blob URI', async () => {
    const { buffer } = new Uint8Array([4, 5, 6]);
    const bytes = await readSelectedMediaBytes({
      uri: 'blob:https://studio.local/transient',
      file: { arrayBuffer: () => Promise.resolve(buffer) },
    });

    expect(bytes).toEqual(new Uint8Array([4, 5, 6]));
  });

  test('normalizes cancellation', async () => {
    expect(
      await normalizeDocumentPickerResult({ canceled: true, assets: null }, undefined),
    ).toEqual({
      ok: false,
      reason: 'cancelled',
    });
  });
});
