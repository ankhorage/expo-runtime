import { expect, test } from 'bun:test';
import { runInNewContext } from 'node:vm';

import type { AppManifest, StateAdapter } from '@ankhorage/contracts';

import { resolveExpoRuntimeGeneratedAppScaffold } from './generatedAppScaffold';
import type { ExpoRuntimeGeneratedAppHostExtensions } from './types/generatedRuntimeHostExtensions';

const MANIFEST: Pick<AppManifest, 'metadata'> & Partial<Pick<AppManifest, 'infra'>> = {
  infra: {
    apis: {
      graph: { basePath: '/api', endpoints: {}, id: 'graph', origin: 'internal', protocol: 'rest' },
      remote: { basePath: '/', endpoints: {}, id: 'remote', origin: 'external', protocol: 'rest' },
    },
    environments: { production: { auth: { provider: 'neon' } } },
    modules: {},
  },
  metadata: {
    category: 'utilities_tools',
    name: 'Generated app',
    slug: 'generated-app',
    themeId: 'default',
    version: '1.0.0',
  },
};
const EXECUTOR = { exportName: 'executeAsync', moduleSpecifier: '@/application/executeAsync' };
const BINDING_CONTEXT = {
  exportName: 'resolveContext',
  moduleSpecifier: '@/application/resolveContext',
  statePaths: ['repositorySource'],
};

test('leaves the generated files unchanged without host extensions', () => {
  expect(render('local', { sameOriginInternalApiIds: [] })).toEqual(render('local', {}));
});

test('routes only the named APIs to the page origin, and only on web', () => {
  const { manifestJson, shell } = render('local', { sameOriginInternalApiIds: ['graph'] });
  const router = shell.slice(
    shell.indexOf('function routeSameOriginRuntimeOperations'),
    shell.indexOf('/** Route declared internal operations'),
  );
  const route = (os: string, apiId: string): unknown =>
    runInNewContext(
      `${transpile(router)}\nrouteSameOriginRuntimeOperations(() => 'fallback')({ apiId })`,
      {
        apiId,
        createSameOriginInternalRuntimeOperationTransport: () => () => 'same-origin',
        manifest: MANIFEST,
        Platform: { OS: os },
        window: { location: { origin: 'http://atlas.local' } },
      },
    );

  expect(shell).toContain('operationTransport: routeSameOriginRuntimeOperations(');
  expect(shell).toContain("import { Platform } from 'react-native';");
  expect(manifestJson).toContain('"@ankhorage/expo-runtime": "^11.10.4"');
  expect(route('web', 'graph')).toBe('same-origin');
  expect(route('web', 'remote')).toBe('fallback');
  expect(route('ios', 'graph')).toBe('fallback');
});

test('refuses a same-origin route for an undeclared or external API', () => {
  for (const apiId of ['remote', 'missing', 'toString']) {
    expect(() => render('local', { sameOriginInternalApiIds: [apiId] })).toThrow(
      `Same-origin API '${apiId}' is not a declared internal API.`,
    );
  }
});

test('passes only application capabilities and the shared state to the application executor', () => {
  const { shell } = render('local', { applicationCapabilityExecutor: EXECUTOR });
  const source = shell.slice(
    shell.indexOf('function createGeneratedApplicationCapabilityExecutor'),
    shell.indexOf('/** Route declared internal operations'),
  );
  const stateAdapter = {} as StateAdapter;
  const execute = (capability: string): unknown =>
    runInNewContext(
      `${transpile(source)}\ncreateGeneratedApplicationCapabilityExecutor(() => 'host', stateAdapter)({ capability })`,
      {
        capability,
        generatedApplicationCapabilityExecutor: (_args: unknown, state: unknown) =>
          state === stateAdapter ? 'application' : 'other state',
        stateAdapter,
      },
    );

  expect(shell).toContain(
    "import { executeAsync as generatedApplicationCapabilityExecutor } from '@/application/executeAsync';",
  );
  expect(shell).toContain('useGeneratedRuntimeCapabilityExecutor(stateAdapter);');
  expect(execute('repository.discover')).toBe('application');
  expect(execute('api.graph.actions.build')).toBe('host');
  expect(execute('auth.signIn')).toBe('host');
  expect(execute('navigator.navigate')).toBe('host');
});

test('keeps the Auth executor in front of the application executor', () => {
  const { shell } = render('production', { applicationCapabilityExecutor: EXECUTOR });

  expect(shell).toContain(
    'fallback: createGeneratedApplicationCapabilityExecutor(apiCapabilityExecutor, stateAdapter)',
  );
  expect(shell).toContain('import { isSerializableValue, type StateAdapter }');
});

test('composes the application binding context only when it is configured', () => {
  const { shell } = render('local', { applicationBindingContext: BINDING_CONTEXT });

  expect(shell).toContain(
    "import { resolveContext as generatedApplicationBindingContext } from '@/application/resolveContext';",
  );
  expect(shell).toContain('<GeneratedApplicationBindingContext stateAdapter={stateAdapter}>');
  expect(shell).toContain('const statePaths: readonly string[] = ["repositorySource"];');
  expect(shell).toContain('generatedApplicationBindingContext(stateAdapter)');
  expect(shell).toContain("import type { StateAdapter } from '@ankhorage/contracts';");
  expect(shell).toContain("import { Fragment, useEffect, useMemo, useState } from 'react';");
  expect(render('local', {}).shell).not.toContain('GeneratedApplicationBindingContext');
  expect(() => transpile(shell)).not.toThrow();
});

test('refuses a binding context that is not one static import or declares no state path', () => {
  for (const override of [{ moduleSpecifier: "a';import 'b" }, { statePaths: [] }]) {
    expect(() =>
      render('local', { applicationBindingContext: { ...BINDING_CONTEXT, ...override } }),
    ).toThrow('non-empty statePaths');
  }
});

test('refuses an application executor that is not one static import', () => {
  expect(() =>
    render('local', {
      applicationCapabilityExecutor: { ...EXECUTOR, moduleSpecifier: "a';import 'b" },
    }),
  ).toThrow('static moduleSpecifier');
});

/*** Emit the shell and package manifest through the public scaffold boundary. */
function render(environment: string, extensions: ExpoRuntimeGeneratedAppHostExtensions) {
  const { files } = resolveExpoRuntimeGeneratedAppScaffold(MANIFEST, undefined, {
    ...extensions,
    environment,
  });
  const read = (path: string) => files.find((file) => file.relativePath === path)?.source ?? '';
  return { manifestJson: read('package.json'), shell: read('src/generated/runtimeShell.tsx') };
}

/*** Turn one generated TypeScript fragment into executable JavaScript. */
function transpile(source: string): string {
  return new Bun.Transpiler({ loader: 'tsx' }).transformSync(source);
}
