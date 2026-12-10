import type { MediaAssetKind } from '@ankhorage/contracts';

import { inferMediaAssetKind, resolveDocumentPickerMimeTypes } from './mediaKinds';
import { normalizeSelectedMediaAsync } from './normalizeSelectedMediaAsync';
import { readSelectedMediaBytes, type SelectedMediaByteSource } from './readSelectedBytes';
import type { ExpoMediaPickerInput, ExpoMediaPickerResult } from './types';

interface DocumentPickerAssetLike extends SelectedMediaByteSource {
  readonly name: string;
  readonly mimeType?: string;
  readonly size?: number;
}

interface DocumentPickerResultLike {
  readonly canceled: boolean;
  readonly assets: readonly DocumentPickerAssetLike[] | null;
}

type ByteReader = (source: SelectedMediaByteSource) => Promise<Uint8Array | null>;

export async function normalizeDocumentPickerResult(
  result: DocumentPickerResultLike,
  mediaKinds: readonly MediaAssetKind[] | undefined,
  readBytes: ByteReader = readSelectedMediaBytes,
): Promise<ExpoMediaPickerResult> {
  return normalizeSelectedMediaAsync(result, mediaKinds, readBytes, (asset) => ({
    kind: inferMediaAssetKind(asset.mimeType, asset.name),
    name: asset.name,
    contentType: asset.mimeType,
    sizeBytes: asset.size,
  }));
}

export async function pickDocumentMedia(
  input: ExpoMediaPickerInput,
): Promise<ExpoMediaPickerResult> {
  try {
    const DocumentPicker = await import('expo-document-picker');
    const result = await DocumentPicker.getDocumentAsync({
      base64: false,
      copyToCacheDirectory: true,
      multiple: false,
      type: resolveDocumentPickerMimeTypes(input.mediaKinds),
    });
    return await normalizeDocumentPickerResult(result, input.mediaKinds);
  } catch {
    return { ok: false, reason: 'picker-failed' };
  }
}
