import { join } from 'node:path';

import { EXPO_PLATFORM } from '../src/platform';
import { isForwardPlatformPatchRange } from './isForwardPlatformPatchRange';

/*** Verify the installed SVG patch against the canonical range before Expo compatibility checks. */
export async function assertInstalledSvgVersionAsync(projectRoot: string): Promise<void> {
  const svg = EXPO_PLATFORM.ui.svg;
  const manifest = JSON.parse(
    await Bun.file(join(projectRoot, 'node_modules', svg.name, 'package.json')).text(),
  ) as { readonly version?: string };
  const version = manifest.version;
  if (
    !svg.version.startsWith('~') ||
    typeof version !== 'string' ||
    !isForwardPlatformPatchRange(version, svg.version.slice(1), true)
  ) {
    throw new Error(
      `Installed ${svg.name}@${version ?? 'missing'} must satisfy ${svg.version}.`,
    );
  }
}
