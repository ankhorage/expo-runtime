import { expect, test } from 'bun:test';

import { createElement, type ReactNode, useLayoutEffect, useMemo, useRef } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

import type { AppManifest } from '@ankhorage/contracts';
import {
  type RuntimeCapabilityExecutor,
  type RuntimeRendererConfig,
  RuntimeRendererConfigProvider,
  useRuntimeRendererConfig,
} from '@ankhorage/runtime';

import {
  createExpoRuntimeNavigationExecutor,
  createExpoRuntimeRouterAdapter,
} from './capabilityBridge';
import { resolveExpoRuntimeGeneratedAppSources } from './generatedAppSources';

const MANIFEST = {
  activeThemeId: 'default',
  metadata: {
    category: 'utilities_tools',
    name: 'Generated App',
    slug: 'generated-app',
    themeId: 'default',
    version: '1.0.0',
  },
  navigator: {
    type: 'stack',
    routes: [
      { name: 'items', path: '/items', screenId: 'items' },
      { name: 'item', path: '/items/[itemId]', screenId: 'item' },
    ],
  },
  screens: {
    item: { id: 'item', name: 'Item', root: { id: 'item-root', type: 'Screen' } },
    items: { id: 'items', name: 'Items', root: { id: 'items-root', type: 'Screen' } },
  },
  themes: {},
} as unknown as AppManifest;

interface ScreenBack {
  readonly canGoBack: boolean;
  readonly back: () => void;
}

test('declares Navigator wherever generated screens import its master-detail entrypoint', () => {
  const result = generate();
  const screens = readScreensSource(result);

  expect(screens).toContain(
    "import { useNavigatorBack } from '@ankhorage/navigator/master-detail';",
  );
  expect(screens).toContain(
    '<GeneratedScreenNavigation>\n        <RuntimeScreen manifest={manifest}',
  );
  expect(result.dependencies['@ankhorage/navigator']).toMatch(/^\^\d+\.\d+\.\d+$/u);
  expect(Bun.semver.satisfies(floorOf(result), '>=3.18.0')).toBe(true);
});

test('supplies each screen its own canGoBack and keeps the rest of the route value', async () => {
  const route = { route: 'item', path: '/items/1', params: { itemId: '1' } };
  const master = await renderScreen({ canGoBack: false, back: () => undefined }, route);
  const detail = await renderScreen({ canGoBack: true, back: () => undefined }, route);

  expect(master.config.capabilityValues?.['navigator.route']).toEqual({
    ...route,
    canGoBack: false,
  });
  expect(detail.config.capabilityValues?.['navigator.route']).toEqual({
    ...route,
    canGoBack: true,
  });
});

test('performs the screen back, not the global router history, for navigator.back', async () => {
  const screen = await renderScreen({ canGoBack: true, back: () => calls.push('screen.back') });
  const { calls } = screen;

  await screen.config.executeCapability?.({ capability: 'navigator.back' });

  expect(calls).toEqual(['screen.back']);
});

test('never pops router history for a screen without a back destination', async () => {
  const screen = await renderScreen({ canGoBack: false, back: () => undefined });

  await screen.config.executeCapability?.({ capability: 'navigator.back' });
  expect(screen.calls).toEqual([]);

  await screen.config.executeCapability?.({
    capability: 'navigator.back',
    input: { fallback: { route: 'items' } },
  });
  expect(screen.calls).toEqual(['router.replace /items']);
});

test('keeps navigation and host capabilities unchanged inside a screen', async () => {
  const screen = await renderScreen({ canGoBack: false, back: () => undefined });

  await screen.config.executeCapability?.({
    capability: 'navigator.navigate',
    input: { route: 'item', params: { itemId: '2' } },
  });
  await screen.config.executeCapability?.({ capability: 'host.other' });

  expect(screen.calls).toEqual(['router.navigate /items/2', 'host host.other']);
});

/*** Generate the Runtime sources for one master and detail manifest. */
function generate() {
  return resolveExpoRuntimeGeneratedAppSources(MANIFEST, undefined, {
    manifestModuleSpecifier: '../ankh.config.json',
    screenModuleSpecifier: '@/generated/runtimeManifestScreens',
  });
}

/*** Read the emitted manifest screen module. */
function readScreensSource(result: ReturnType<typeof generate>): string {
  const file = result.files.find(
    ({ relativePath }) => relativePath === 'src/generated/runtimeManifestScreens.tsx',
  );
  return file?.source ?? '';
}

/*** Read the oldest Navigator release the generated app accepts. */
function floorOf(result: ReturnType<typeof generate>): string {
  return (result.dependencies['@ankhorage/navigator'] ?? '').slice(1);
}

/*** Render one emitted screen under a host shell config, with only navigation edges replaced. */
async function renderScreen(
  screenBack: ScreenBack,
  route: Record<string, unknown> = { route: 'items', path: '/items', params: {} },
) {
  const calls: string[] = [];
  const captured: RuntimeRendererConfig[] = [];
  const router = {
    back: () => calls.push('router.back'),
    canGoBack: () => true,
    navigate: (target: { pathname: string }) => calls.push(`router.navigate ${target.pathname}`),
    replace: (target: { pathname: string }) => calls.push(`router.replace ${target.pathname}`),
  };
  const Screen = await loadScreenAsync({
    createElement,
    createExpoRuntimeNavigationExecutor,
    createExpoRuntimeRouterAdapter,
    runtimeComponentRegistry: {},
    runtimeManifest: MANIFEST,
    RuntimeRendererConfigProvider,
    RuntimeScreen: () => {
      captured.push(useRuntimeRendererConfig());
      return null;
    },
    useLayoutEffect,
    useMemo,
    useNavigatorBack: () => screenBack,
    useRef,
    useRouter: () => router,
    useRuntimeRendererConfig,
  });
  const executeCapability: RuntimeCapabilityExecutor = ({ capability }) => {
    calls.push(`host ${capability}`);
    return Promise.resolve({ ok: true, data: null });
  };
  renderToStaticMarkup(
    createElement(RuntimeRendererConfigProvider, {
      value: { capabilityValues: { 'navigator.route': route as never }, executeCapability },
      children: createElement(Screen),
    }),
  );
  const [config] = captured;
  if (config === undefined) throw new Error('The generated screen did not render.');
  return { calls, config };
}

/*** Execute the emitted screen module with its imports bound to the supplied boundaries. */
async function loadScreenAsync(dependencies: Record<string, unknown>): Promise<() => ReactNode> {
  const key = `generatedScreen${crypto.randomUUID()}`;
  Object.assign(globalThis, { [key]: dependencies });
  const source = readScreensSource(generate()).replace(/^import [^;]*;$/gmu, '');
  const executable = new Bun.Transpiler({
    loader: 'tsx',
    target: 'bun',
    tsconfig: { compilerOptions: { jsx: 'react', jsxFactory: 'createElement' } },
  }).transformSync(
    `const { ${Object.keys(dependencies).join(', ')} } = globalThis[${JSON.stringify(key)}];\n${source}`,
  );
  const imported = (await import(
    `data:text/javascript;base64,${Buffer.from(executable).toString('base64')}`
  )) as { readonly ManifestScreen0: () => ReactNode };
  return imported.ManifestScreen0;
}
