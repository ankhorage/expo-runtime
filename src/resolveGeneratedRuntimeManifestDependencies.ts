import type { AppManifest } from '@ankhorage/contracts';

import { resolveGeneratedRuntimeBottomSheetDependencies } from './features/bottomSheet/resolveGeneratedRuntimeBottomSheetDependencies';
import { resolveGeneratedRuntimeStatePersistenceDependencies } from './generatedRuntimeStatePersistenceDependencies';

/*** Select the generated-app dependencies that only specific manifest declarations require. */
export function resolveGeneratedRuntimeManifestDependencies(
  manifest: Pick<AppManifest, 'metadata'> & Partial<Pick<AppManifest, 'screens' | 'state'>>,
): Readonly<Record<string, string>> {
  return {
    ...resolveGeneratedRuntimeStatePersistenceDependencies(manifest),
    ...resolveGeneratedRuntimeBottomSheetDependencies(manifest),
  };
}
