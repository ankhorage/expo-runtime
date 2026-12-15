import { expect, test } from 'bun:test';

import type { AppManifest } from '@ankhorage/contracts';
import { ZORA_COMPONENT_META } from '@ankhorage/zora/metadata';

import { resolveExpoRuntimeGeneratedAppScaffold } from './generatedAppScaffold';
import { createGeneratedZoraComponentRegistrySource } from './generatedZoraComponentRegistrySource';
import { resolveExpoRuntimePlan } from './resolveExpoRuntimePlan';

test('keeps metadata-only scaffolds free of selected component imports', () => {
  expect(createGeneratedZoraComponentRegistrySource({})).toEqual({
    imports: '',
    registry: 'createZoraComponentRegistry({})',
  });
});

test('preserves the metadata-only scaffold API without selecting manifest components', () => {
  const result = resolveExpoRuntimeGeneratedAppScaffold(
    {
      metadata: {
        category: 'utilities_tools',
        name: 'Metadata only',
        slug: 'metadata-only',
        themeId: 'default',
        version: '1.0.0',
      },
    },
    resolveExpoRuntimePlan({ screens: {} }),
  );

  expect(
    result.files.find(({ relativePath }) => relativePath === 'src/generated/runtimeShell.tsx')
      ?.source,
  ).toContain('const runtimeComponentRegistry = createZoraComponentRegistry({});');
});

test('selects every published ZORA component metadata type through its public entrypoint', () => {
  const components = Object.keys(ZORA_COMPONENT_META).sort();
  const source = createGeneratedZoraComponentRegistrySource({
    screens: Object.fromEntries(
      components.map((type) => [
        type,
        { id: type, name: type, root: { id: `${type}-root`, type } },
      ]),
    ) satisfies AppManifest['screens'],
  });

  for (const component of components) {
    expect(source.registry).toContain(component);
  }
  expect(source.imports).toContain("ScrollView } from '@ankhorage/zora/layout';");
  expect(source.imports).toContain("import { Gantt } from '@ankhorage/zora/gantt';");
  expect(source.imports).toContain("import { Pressable } from '@ankhorage/zora/pressable';");
  expect(source.imports).toContain("import { Toast, ToastProvider } from '@ankhorage/zora/toast';");
  expect(source.imports).toContain("SelectionProvider } from '@ankhorage/zora/selection';");
});
