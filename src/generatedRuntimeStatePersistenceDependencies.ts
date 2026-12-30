import type { AppManifest } from '@ankhorage/contracts';

/*** Select generated-app dependencies only when selected state persistence is declared. */
export function resolveGeneratedRuntimeStatePersistenceDependencies(
  manifest: Pick<AppManifest, 'metadata'> & Partial<Pick<AppManifest, 'state'>>,
): Readonly<Record<string, string>> {
  return manifest.state?.persistence === undefined || manifest.state.persistence === false
    ? {}
    : GENERATED_RUNTIME_STATE_PERSISTENCE_DEPENDENCIES;
}

const GENERATED_RUNTIME_STATE_PERSISTENCE_DEPENDENCIES = {
  '@ankhorage/state-legend': '^0.2.23',
  '@ankhorage/store': '^0.2.0',
} as const;
