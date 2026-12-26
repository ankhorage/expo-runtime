import type { MediaAssetKind } from '@ankhorage/contracts';

const FONT_EXTENSIONS = /\.(eot|otf|ttf|woff2?)$/i;
/*** Non-`font/*` MIME types that the Expo media picker also classifies as fonts. */
export const EXPO_MEDIA_PICKER_FONT_CONTENT_TYPES: readonly string[] = Object.freeze([
  'application/font-sfnt',
  'application/font-woff',
  'application/font-woff2',
  'application/vnd.ms-fontobject',
  'application/x-font-opentype',
  'application/x-font-ttf',
]);

const DOCUMENT_MIME_TYPES: Readonly<Record<Exclude<MediaAssetKind, 'file'>, readonly string[]>> = {
  image: ['image/*'],
  audio: ['audio/*'],
  video: ['video/*'],
  font: ['font/*', ...EXPO_MEDIA_PICKER_FONT_CONTENT_TYPES],
};

export function inferMediaAssetKind(contentType: string | undefined, name: string): MediaAssetKind {
  const normalizedType = contentType?.toLowerCase();
  if (normalizedType?.startsWith('image/')) return 'image';
  if (normalizedType?.startsWith('audio/')) return 'audio';
  if (normalizedType?.startsWith('video/')) return 'video';
  if (
    normalizedType?.startsWith('font/') ||
    EXPO_MEDIA_PICKER_FONT_CONTENT_TYPES.includes(normalizedType ?? '')
  ) {
    return 'font';
  }
  return FONT_EXTENSIONS.test(name) ? 'font' : 'file';
}

export function isRequestedMediaKind(
  kind: MediaAssetKind,
  mediaKinds?: readonly MediaAssetKind[],
): boolean {
  return !mediaKinds?.length || mediaKinds.includes(kind);
}

export function resolveDocumentPickerMimeTypes(
  mediaKinds?: readonly MediaAssetKind[],
): string | string[] {
  if (!mediaKinds?.length || mediaKinds.includes('file')) return '*/*';
  return Array.from(
    new Set(mediaKinds.flatMap((kind) => (kind === 'file' ? [] : DOCUMENT_MIME_TYPES[kind]))),
  );
}
