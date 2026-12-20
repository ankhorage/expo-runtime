import type { AppManifest } from '@ankhorage/contracts';

import type { ExpoRuntimeGeneratedAppComponentRegistryEntry } from './generatedZoraComponentRegistrySource';
import { createGeneratedZoraComponentRegistrySource } from './generatedZoraComponentRegistrySource';
import { renderGeneratedSourceImports } from './renderGeneratedSourceImports';

/*** Render the one static ZORA component registry shared by generated Runtime screens and the provider shell. */
export function createGeneratedRuntimeComponentRegistrySource(
  manifest: AppManifest,
  componentRegistryEntries: readonly ExpoRuntimeGeneratedAppComponentRegistryEntry[] | undefined,
  reservedBindingNames: ReadonlySet<string>,
): string {
  const zoraRegistry = createGeneratedZoraComponentRegistrySource(
    manifest,
    componentRegistryEntries,
    reservedBindingNames,
  );
  const imports = renderGeneratedSourceImports([
    "import { createZoraComponentRegistry } from '@ankhorage/zora/registry';",
    ...(zoraRegistry.imports.length === 0 ? [] : zoraRegistry.imports.split('\n')),
  ]);
  return `${imports}

export const runtimeComponentRegistry = ${zoraRegistry.registry};
`;
}
