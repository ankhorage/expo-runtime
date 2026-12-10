import type { MediaAssetKind } from '@ankhorage/contracts';

import { isRequestedMediaKind } from './mediaKinds';
import type { SelectedMediaByteSource } from './readSelectedBytes';
import type { ExpoMediaPickerResult, ExpoMediaPickerSelection } from './types';

/*** Normalize a picker selection with its provider-specific metadata and transient byte source. */
export async function normalizeSelectedMediaAsync<T extends SelectedMediaByteSource>(
  result: { readonly canceled: boolean; readonly assets: readonly T[] | null },
  mediaKinds: readonly MediaAssetKind[] | undefined,
  readBytes: (source: SelectedMediaByteSource) => Promise<Uint8Array | null>,
  describeAsset: (asset: T) => Omit<ExpoMediaPickerSelection, 'body'>,
): Promise<ExpoMediaPickerResult> {
  if (result.canceled) return { ok: false, reason: 'cancelled' };
  const asset = result.assets?.[0];
  if (!asset) return { ok: false, reason: 'empty-selection' };
  const metadata = describeAsset(asset);
  if (!isRequestedMediaKind(metadata.kind, mediaKinds)) {
    return { ok: false, reason: 'unsupported-kind' };
  }
  const body = await readBytes(asset);
  if (!body) return { ok: false, reason: 'read-failed' };
  return {
    ok: true,
    selection: { ...metadata, body, sizeBytes: metadata.sizeBytes ?? body.byteLength },
  };
}
