import { expect, test } from 'bun:test';

import { createGeneratedRuntimeShellSource } from './generatedRuntimeShellSource';

test('hosts ZORA overlays inside one manifest, renderer and binding context', () => {
  const source = createGeneratedRuntimeShellSource(
    {
      metadata: {
        category: 'utilities_tools',
        name: 'Generated App',
        slug: 'generated-app',
        themeId: 'default',
        version: '1.0.0',
      },
    },
    [],
    [],
    undefined,
    {
      applicationBindingContext: {
        exportName: 'createBindingContext',
        moduleSpecifier: '@/bindingContext',
        statePaths: ['repositorySource'],
      },
    },
  );
  const shell = source.slice(source.indexOf('export function GeneratedRuntimeShell('));
  const composition = [
    '<ManifestProvider manifest={manifest} stateAdapter={stateAdapter}>',
    '<RuntimeRendererConfigProvider value={runtimeConfig}>',
    '<GeneratedApplicationBindingContext stateAdapter={stateAdapter}>',
    '<ZoraProvider',
    '<Fragment key={guardRevision}>',
    '{children}',
  ].map((marker) => shell.indexOf(marker));

  expect(composition).not.toContain(-1);
  expect(composition).toEqual([...composition].sort((left, right) => left - right));
  expect(shell.match(/<ManifestProvider/gu)).toHaveLength(1);
  expect(shell.match(/<RuntimeRendererConfigProvider/gu)).toHaveLength(1);
  expect(shell.match(/<ZoraProvider/gu)).toHaveLength(1);
});
