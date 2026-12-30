import { expect, test } from 'bun:test';

import type { AppManifest } from '@ankhorage/contracts';

import { resolveExpoRuntimeGeneratedAppScaffold } from './generatedAppScaffold';
import { createGeneratedRuntimeShellSource } from './generatedRuntimeShellSource';

const MANIFEST: Pick<AppManifest, 'metadata'> & Partial<Pick<AppManifest, 'infra'>> = {
  infra: { environments: {}, modules: {} },
  metadata: {
    category: 'utilities_tools',
    name: 'Generated App',
    slug: 'generated-app',
    themeId: 'default',
    version: '1.2.3',
  },
};

test('composes declared selected state paths through the published web Store provider before content mounts', () => {
  const source = createGeneratedRuntimeShellSource(
    {
      ...MANIFEST,
      localStores: {
        consumers: { state: { protection: 'ordinary', store: 'app-state' } },
        stores: {
          'app-state': {
            protection: 'ordinary',
            providers: { web: { provider: 'indexed-db' } },
          },
        },
      },
      state: { persistence: { paths: ['workspace.currentProject'] }, provider: 'legend' },
    },
    [],
    [],
  );

  expect(source).toContain("import { createLegendStateAdapter } from '@ankhorage/state-legend';");
  expect(source).toContain("import { createIndexedDbStore } from '@ankhorage/store';");
  expect(source).toContain("key: 'state'");
  expect(source).toContain('const persistence = manifest.state?.persistence;');
  expect(source).toContain('persistence === undefined');
  expect(source).toContain('persistence === false');
  expect(source).toContain('paths: persistence.paths,');
  expect(source).toContain('storeName: reference.store,');
  expect(source).toContain("provider !== 'indexed-db'");
  expect(source).toContain('Configured state persistence is unavailable on this platform.');
  expect(source).toContain('Application state could not be restored.');
  expect(source).toContain('hydrateAsync()');
  expect(source).toContain(
    '<GeneratedRuntimeStatePersistenceBoundary status={statePersistenceStatus}>',
  );
  expect(source.indexOf('<GeneratedRuntimeStatePersistenceBoundary')).toBeLessThan(
    source.indexOf('<ManifestProvider'),
  );
  expect(source).not.toContain('createSecureStore');
  expect(source).not.toContain('createRuntimeMemoryStateAdapter');
  expect(source).not.toContain('stateAdapter!');
});

test('declares published persistence dependencies in the generated Expo project', () => {
  const result = resolveExpoRuntimeGeneratedAppScaffold(
    {
      ...MANIFEST,
      localStores: {
        consumers: { state: { protection: 'ordinary', store: 'app-state' } },
        stores: {
          'app-state': {
            protection: 'ordinary',
            providers: { web: { provider: 'indexed-db' } },
          },
        },
      },
      state: { persistence: { paths: ['workspace.currentProject'] }, provider: 'legend' },
    },
    undefined,
  );
  const packageSource = result.files.find(
    ({ relativePath }) => relativePath === 'package.json',
  )?.source;

  expect(packageSource).toMatch(/"@ankhorage\/state-legend": "\^\d+\.\d+\.\d+"/u);
  expect(packageSource).toMatch(/"@ankhorage\/store": "\^\d+\.\d+\.\d+"/u);
});

test('keeps the current in-memory state composition when persistence is omitted or disabled', () => {
  const omitted = createGeneratedRuntimeShellSource(MANIFEST, [], []);
  const disabled = createGeneratedRuntimeShellSource(
    { ...MANIFEST, state: { persistence: false, provider: 'legend' } },
    [],
    [],
  );

  for (const source of [omitted, disabled]) {
    expect(source).toContain('useMemo(createRuntimeMemoryStateAdapter, [])');
    expect(source).not.toContain('@ankhorage/state-legend');
    expect(source).not.toContain('@ankhorage/store');
    expect(source).not.toContain('GeneratedRuntimeStatePersistenceBoundary');
  }
});
