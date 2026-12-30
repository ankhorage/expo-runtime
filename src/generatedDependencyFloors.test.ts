import { expect, test } from 'bun:test';

import type { AppManifest } from '@ankhorage/contracts';

import { resolveExpoRuntimeGeneratedAppScaffold } from './generatedAppScaffold';

/** Oldest releases generated apps may declare; newer patches on the same line stay valid. */
const MINIMUM_FLOORS = {
  '@ankhorage/auth-supabase': '^2.3.19',
  '@ankhorage/state-legend': '^0.2.23',
  '@ankhorage/store': '^0.2.0',
} as const;

const MANIFEST: Pick<AppManifest, 'metadata'> & Partial<Pick<AppManifest, 'infra'>> = {
  infra: { environments: { local: { auth: { provider: 'supabase' } } }, modules: {} },
  metadata: {
    category: 'utilities_tools',
    name: 'Generated App',
    slug: 'generated-app',
    themeId: 'default',
    version: '1.2.3',
  },
};

test('never declares obsolete or incompatible floors for conditional Ankhorage packages', () => {
  const result = resolveExpoRuntimeGeneratedAppScaffold(
    {
      ...MANIFEST,
      localStores: {
        consumers: { state: { protection: 'ordinary', store: 'app-state' } },
        stores: {
          'app-state': { protection: 'ordinary', providers: { web: { provider: 'indexed-db' } } },
        },
      },
      state: { persistence: { paths: ['workspace.currentProject'] }, provider: 'legend' },
    },
    undefined,
    { environment: 'local' },
  );
  const packageSource = result.files.find(({ relativePath }) => relativePath === 'package.json');
  const { dependencies } = JSON.parse(packageSource?.source ?? '{}') as {
    dependencies: Record<string, string>;
  };

  for (const [name, minimum] of Object.entries(MINIMUM_FLOORS)) {
    const floor = new Map(Object.entries(dependencies)).get(name) ?? '';
    expect(floor).toMatch(/^\^\d+\.\d+\.\d+$/u);
    expect(Bun.semver.satisfies(floor.slice(1), minimum)).toBe(true);
  }
});
