import type { AppManifest } from '@ankhorage/contracts';

import { EXPO_PLATFORM } from '../../platform';

import { isGeneratedRuntimeBottomSheetRequired } from './isGeneratedRuntimeBottomSheetRequired';

/*** Declare the native gesture and animation peers only when the bottom-sheet capability is enabled. */
export function resolveGeneratedRuntimeBottomSheetDependencies(
  manifest: Partial<Pick<AppManifest, 'screens'>>,
): Readonly<Record<string, string>> {
  return isGeneratedRuntimeBottomSheetRequired(manifest)
    ? Object.fromEntries(
        Object.values(EXPO_PLATFORM.animation).map(({ name, version }) => [name, version]),
      )
    : {};
}
