import { expect, test } from 'bun:test';

import type { AppManifest, UiNode } from '@ankhorage/contracts';

import { resolveExpoRuntimeGeneratedAppScaffold } from '../../generatedAppScaffold';

const METADATA: AppManifest['metadata'] = {
  category: 'utilities_tools',
  name: 'Generated App',
  slug: 'generated-app',
  themeId: 'default',
  version: '1.0.0',
};

const ANIMATION_PEERS = [
  'react-native-gesture-handler',
  'react-native-reanimated',
  'react-native-worklets',
];

test('enables the ZORA sheet host for a responsive Popover inside an AppBar slot', () => {
  const result = scaffold({
    id: 'bar',
    type: 'AppBar',
    slots: {
      search: [{ id: 'filter', type: 'Popover', props: { presentation: 'responsive' } }],
    },
  });

  expect(result.shell).toContain(
    "import { GestureHandlerRootView } from 'react-native-gesture-handler';",
  );
  expect(result.shell).toContain('const GESTURE_ROOT_STYLE = { flex: 1 } as const;');
  expect(result.shell).toContain(`        <GestureHandlerRootView style={GESTURE_ROOT_STYLE}>
          <ZoraProvider
            bottomSheet
            initialMode={manifest.activeThemeMode}`);
  expect(result.shell).toContain(`          </ZoraProvider>
        </GestureHandlerRootView>`);
  for (const name of ANIMATION_PEERS) expect(result.dependencies).toContain(name);
});

test.each(['BottomSheet', 'ColorPicker', 'DatePicker', 'Select', 'TimePicker'])(
  'enables the ZORA sheet host for %s in a repeat-empty fallback',
  (type) => {
    const result = scaffold({
      id: 'list',
      type: 'View',
      repeat: { source: { kind: 'literal', value: [] }, empty: [{ id: 'control', type }] },
    });

    expect(result.shell).toContain('\n            bottomSheet\n');
    for (const name of ANIMATION_PEERS) expect(result.dependencies).toContain(name);
  },
);

test('enables the ZORA sheet host for an inline Popover', () => {
  const result = scaffold({ id: 'filter', type: 'Popover', props: { presentation: 'inline' } });

  expect(result.shell).toContain('<GestureHandlerRootView style={GESTURE_ROOT_STYLE}>');
  expect(result.shell).toContain('\n            bottomSheet\n');
  for (const name of ANIMATION_PEERS) expect(result.dependencies).toContain(name);
});

test.each([undefined, 'anchored'])(
  'leaves the shell without a sheet host for Popover presentation %s',
  (presentation) => {
    const result = scaffold({ id: 'menu', type: 'Popover', props: { presentation } });

    expect(result.shell).not.toContain('bottomSheet');
    expect(result.shell).not.toContain('GestureHandlerRootView');
    for (const name of ANIMATION_PEERS) expect(result.dependencies).not.toContain(name);
  },
);

/*** Generate the shell source and declared dependency names for one screen composition. */
function scaffold(root: UiNode) {
  const { files } = resolveExpoRuntimeGeneratedAppScaffold(
    { metadata: METADATA, screens: { home: { id: 'home', name: 'Home', root } } },
    undefined,
  );
  const read = (path: string) =>
    files.find(({ relativePath }) => relativePath === path)?.source ?? '';
  const { dependencies } = JSON.parse(read('package.json')) as {
    dependencies: Record<string, string>;
  };
  return {
    dependencies: Object.keys(dependencies),
    shell: read('src/generated/runtimeShell.tsx'),
  };
}
