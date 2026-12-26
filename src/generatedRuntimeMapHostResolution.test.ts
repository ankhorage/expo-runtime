import { expect, test } from 'bun:test';
import { runInNewContext } from 'node:vm';

import type { AppManifest } from '@ankhorage/contracts';

import { createGeneratedRuntimeShellSource } from './generatedRuntimeShellSource';

const MANIFEST: Pick<AppManifest, 'metadata'> & Partial<Pick<AppManifest, 'infra'>> = {
  infra: { apis: {}, environments: {}, modules: {} },
  metadata: {
    category: 'utilities_tools',
    name: 'Generated App',
    slug: 'generated-app',
    themeId: 'default',
    version: '1.2.3',
  },
  screens: {},
};

test('injects complete host-owned Map configuration through Runtime node props', () => {
  const source = createGeneratedRuntimeShellSource(MANIFEST, [], []);

  expect(source).toContain(
    "import { useGeneratedRuntimeMapMarkerImages } from './runtimeMapMarkerImages';",
  );
  expect(source).toContain('const nativeMarkerImages = useGeneratedRuntimeMapMarkerImages();');
  expect(source).toContain(
    'resolveNodeProps: resolveGeneratedRuntimeNodeProps.bind(undefined, nativeMarkerImages),',
  );
  expect(source).toMatch(
    /EXPO_PUBLIC_ANKH_MAP_WEB_STYLE_URL.*EXPO_PUBLIC_ANKH_MAP_WEB_WORKER_URL/su,
  );
  expect(
    resolveMapNodeProps(source, { id: 'view', type: 'View' }, { gap: 's' }, {}, undefined),
  ).toEqual({
    gap: 's',
  });
  expect(resolveMapNodeProps(source, { id: 'map', type: 'Map' }, { height: 320 }, {}, {})).toEqual({
    height: 320,
    native: { markerImages: {} },
  });
  expect(
    resolveMapNodeProps(
      source,
      { id: 'map', type: 'Map' },
      { height: 320 },
      {
        EXPO_PUBLIC_ANKH_MAP_WEB_STYLE_URL: ' https://maps.example/style.json ',
        EXPO_PUBLIC_ANKH_MAP_WEB_WORKER_URL: ' https://maps.example/worker.js ',
      },
      { 'marker.png': { nativeRefType: 'image' } },
    ),
  ).toEqual({
    height: 320,
    native: { markerImages: { 'marker.png': { nativeRefType: 'image' } } },
    web: {
      styleUrl: 'https://maps.example/style.json',
      workerUrl: 'https://maps.example/worker.js',
    },
  });
});

function resolveMapNodeProps(
  source: string,
  node: { readonly id: string; readonly type: string },
  props: Record<string, unknown>,
  environment: Record<string, string>,
  nativeMarkerImages: Record<string, unknown> | undefined,
): unknown {
  const functionSource = readGeneratedFunctionSource(source, 'resolveGeneratedRuntimeNodeProps');
  return runInNewContext(
    `${new Bun.Transpiler({ loader: 'ts' }).transformSync(functionSource)}\nresolveGeneratedRuntimeNodeProps(nativeMarkerImages, { node, props })`,
    { nativeMarkerImages, node, process: { env: environment }, props },
  );
}

function readGeneratedFunctionSource(source: string, name: string): string {
  const functionDeclaration = source.indexOf(`function ${name}`);
  const bodyEnd = source.indexOf('\n}\n', functionDeclaration);
  if (functionDeclaration === -1 || bodyEnd === -1)
    throw new Error(`Generated function '${name}' was not found.`);
  return source.slice(functionDeclaration, bodyEnd + 2);
}
