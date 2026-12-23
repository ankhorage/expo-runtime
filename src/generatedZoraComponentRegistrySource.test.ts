import { expect, test } from 'bun:test';

import type { AppManifest } from '@ankhorage/contracts';
import { ZORA_COMPONENT_META } from '@ankhorage/zora/metadata';

import { createGeneratedRuntimeShellBindingNames } from './generatedRuntimeShellBindingNames';
import { createGeneratedZoraComponentRegistrySource } from './generatedZoraComponentRegistrySource';

test('keeps metadata-only scaffolds free of selected component imports', () => {
  expect(createGeneratedZoraComponentRegistrySource({})).toEqual({
    imports: '',
    registry: 'createZoraComponentRegistry({})',
  });
});

test('imports and registers a manifest-selected LineChart from its published ZORA entrypoint', () => {
  expect(
    createGeneratedZoraComponentRegistrySource({
      screens: {
        analytics: {
          id: 'analytics',
          name: 'Analytics',
          root: { id: 'analytics-root', type: 'LineChart' },
        },
      },
    }),
  ).toEqual({
    imports: "import { LineChart } from '@ankhorage/zora/chart';",
    registry: `createZoraComponentRegistry({
  LineChart,
})`,
  });
});

test('adds an application-owned component through an explicit static import beside selected ZORA components', () => {
  const source = createGeneratedZoraComponentRegistrySource(
    {
      screens: {
        home: { id: 'home', name: 'Home', root: { id: 'home-root', type: 'Screen' } },
      },
    },
    [
      {
        exportName: 'EmbeddedTargetRuntime',
        moduleSpecifier:
          '@/features/embedded-target-application/adapters/inbound/EmbeddedTargetRuntime',
        type: 'EmbeddedTargetApplication',
      },
    ],
  );

  expect(source).toEqual({
    imports: [
      "import { Screen } from '@ankhorage/zora/layout';",
      "import { EmbeddedTargetRuntime as GeneratedApplicationComponent0 } from '@/features/embedded-target-application/adapters/inbound/EmbeddedTargetRuntime';",
    ].join('\n'),
    registry: `createZoraComponentRegistry({
  Screen,
  'EmbeddedTargetApplication': GeneratedApplicationComponent0,
})`,
  });
});

test('refuses an application entry that shadows a manifest-selected ZORA component', () => {
  expect(() =>
    createGeneratedZoraComponentRegistrySource(
      {
        screens: {
          home: { id: 'home', name: 'Home', root: { id: 'home-root', type: 'Screen' } },
        },
      },
      [
        {
          exportName: 'ApplicationScreen',
          moduleSpecifier: '@/components/ApplicationScreen',
          type: 'Screen',
        },
      ],
    ),
  ).toThrow(
    "Generated application component registry entry 'Screen' shadows a selected ZORA component.",
  );
});

test('refuses reserved JavaScript identifiers in application-owned import bindings', () => {
  expect(() =>
    createGeneratedZoraComponentRegistrySource({}, [
      { exportName: 'class', moduleSpecifier: '@/components/ApplicationScreen', type: 'Screen' },
    ]),
  ).toThrow(
    'Generated application component registry entries require identifier type and exportName values.',
  );
});

test('refuses application bindings that collide with the generated module', () => {
  expect(() =>
    createGeneratedZoraComponentRegistrySource(
      {},
      [
        {
          exportName: 'ApplicationScreen',
          moduleSpecifier: '@/components/ApplicationScreen',
          type: 'RuntimeScreen',
        },
      ],
      new Set(['RuntimeScreen']),
    ),
  ).toThrow(
    "Generated application component registry entry 'RuntimeScreen' collides with an existing generated module binding.",
  );
});

test('refuses an application component binding that collides with the generated Runtime shell', () => {
  expect(() =>
    createGeneratedZoraComponentRegistrySource(
      {},
      [
        {
          exportName: 'ApplicationShell',
          moduleSpecifier: '@/components/ApplicationShell',
          type: 'GeneratedRuntimeShell',
        },
      ],
      createGeneratedRuntimeShellBindingNames(true, true),
    ),
  ).toThrow(
    "Generated application component registry entry 'GeneratedRuntimeShell' collides with an existing generated module binding.",
  );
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
  expect(source.imports).toContain("import { FontGlyph } from '@ankhorage/zora/font-glyph';");
  expect(source.imports).toContain("import { Pressable } from '@ankhorage/zora/pressable';");
  expect(source.imports).toContain("import { Toast, ToastProvider } from '@ankhorage/zora/toast';");
  expect(source.imports).toContain("SelectionProvider } from '@ankhorage/zora/selection';");
});

test('selects each audio visualization component through its individual entrypoint', () => {
  const components = [
    'Waveform',
    'AudioProgress',
    'LevelMeter',
    'SpectrumAnalyzer',
    'Spectrogram',
  ] as const;
  const source = createGeneratedZoraComponentRegistrySource({
    screens: {
      home: {
        id: 'home',
        name: 'Home',
        root: {
          id: 'home-root',
          type: 'Screen',
          children: components.map((type) => ({ id: `${type}-node`, type })),
        },
      },
    },
  });

  expect(source.imports).toContain(
    "import { AudioProgress } from '@ankhorage/zora/audio-progress';",
  );
  expect(source.imports).toContain("import { LevelMeter } from '@ankhorage/zora/level-meter';");
  expect(source.imports).toContain("import { Spectrogram } from '@ankhorage/zora/spectrogram';");
  expect(source.imports).toContain(
    "import { SpectrumAnalyzer } from '@ankhorage/zora/spectrum-analyzer';",
  );
  expect(source.imports).toContain("import { Waveform } from '@ankhorage/zora/waveform';");
  for (const component of components) {
    expect(source.registry).toContain(component);
  }
});

test('registers components reachable only through declared nested UiNode slots', () => {
  const source = createGeneratedZoraComponentRegistrySource({
    screens: {
      home: {
        id: 'home',
        name: 'Home',
        root: {
          id: 'home-root',
          type: 'Screen',
          slots: {
            header: [
              {
                id: 'header-wrapper',
                type: 'View',
                slots: { trailing: [{ id: 'header-action', type: 'IconButton' }] },
                repeat: {
                  source: { kind: 'state', path: 'items' },
                  empty: [{ id: 'header-empty', type: 'Badge' }],
                },
              },
            ],
          },
        },
      },
    },
  });

  expect(source.imports).toContain("import { IconButton } from '@ankhorage/zora/button';");
  expect(source.imports).toContain("import { Badge } from '@ankhorage/zora/badge';");
  expect(source.imports).toContain("import { View } from '@ankhorage/zora/view';");
  expect(source.registry).toContain('IconButton');
  expect(source.registry).toContain('Badge');
});

test('imports and registers ColorPicker only when the manifest selects it', () => {
  const createSource = (type: string) =>
    createGeneratedZoraComponentRegistrySource({
      screens: {
        home: { id: 'home', name: 'Home', root: { id: 'home-root', type } },
      },
    });

  expect(createSource('ColorPicker')).toEqual({
    imports: "import { ColorPicker } from '@ankhorage/zora/color';",
    registry: `createZoraComponentRegistry({
  ColorPicker,
})`,
  });
  expect(createSource('Screen').imports).not.toContain('@ankhorage/zora/color');
  expect(createSource('Screen').registry).not.toContain('ColorPicker');
});

test('imports and registers a manifest-selected Carousel from its published ZORA entrypoint', () => {
  expect(
    createGeneratedZoraComponentRegistrySource({
      screens: {
        gallery: {
          id: 'gallery',
          name: 'Gallery',
          root: { id: 'gallery-root', type: 'Carousel' },
        },
      },
    }),
  ).toEqual({
    imports: "import { Carousel } from '@ankhorage/zora/carousel';",
    registry: `createZoraComponentRegistry({
  Carousel,
})`,
  });
});
