import { expect, test } from 'bun:test';

import type { AppManifest } from '@ankhorage/contracts';
import { compileZoraTheme, resolveZoraThemeSwatchPaint } from '@ankhorage/zora/theme';

import { createNavigatorAppearanceResolvers } from './navigatorAppearance';

const manifest: AppManifest = {
  activeThemeId: 'purple',
  activeThemeMode: 'dark',
  infra: { environments: {}, modules: {} },
  metadata: {
    category: 'utilities_tools',
    name: 'Navigator appearance',
    slug: 'navigator-appearance',
    themeId: 'purple',
    version: '1.0.0',
  },
  navigator: { routes: [], type: 'stack' },
  screens: {},
  settings: { localization: { defaultLocale: 'en', locales: ['en'] } },
  themes: {
    purple: {
      id: 'purple',
      name: 'Purple',
      light: { harmony: 'analogous', primaryColor: '#663399' },
      dark: { harmony: 'analogous', primaryColor: '#9966cc' },
    },
  },
  media: {
    assets: {
      artwork: {
        id: 'artwork',
        kind: 'image',
        name: 'Authored artwork',
        source: { kind: 'bundled', path: 'assets/artwork.png' },
      },
      remote: {
        id: 'remote',
        kind: 'image',
        name: 'Remote artwork',
        source: { kind: 'url', url: 'https://example.com/artwork.png' },
      },
    },
  },
};

test('resolves supported Navigator roles from the authored active theme and mode', () => {
  const { resolveNavigatorThemeRole } = createNavigatorAppearanceResolvers(manifest, {});
  const authoredTheme = manifest.themes.purple;
  if (authoredTheme === undefined) throw new Error('Expected authored purple theme.');
  const theme = compileZoraTheme(authoredTheme).dark.surfaceTheme;

  expect(resolveNavigatorThemeRole({ themeRole: 'navigation.background' })).toBe(
    theme.semantics.brand.strong,
  );
  expect(resolveNavigatorThemeRole({ themeRole: 'navigation.selected' })).toBe(
    theme.semantics.brand.base,
  );
  expect(() => resolveNavigatorThemeRole({ themeRole: 'navigation.unknown' })).toThrow(
    "Navigator theme role is unsupported: 'navigation.unknown'.",
  );
});

test('resolves authored navigation swatches per mode while retaining unmapped defaults', () => {
  const authoredTheme = manifest.themes.purple;
  if (authoredTheme === undefined) throw new Error('Expected authored purple theme.');
  const reference = { color: 'primary', step: 500 } as const;
  const theme = {
    ...authoredTheme,
    navigation: {
      dark: { background: reference },
      light: { selected: reference },
    },
  };
  const computed = compileZoraTheme(theme);

  for (const mode of ['dark', 'light'] as const) {
    const { resolveNavigatorThemeRole } = createNavigatorAppearanceResolvers(
      { ...manifest, activeThemeMode: mode, themes: { purple: theme } },
      {},
    );
    const mappedRole = mode === 'dark' ? 'navigation.background' : 'navigation.selected';
    const defaultRole = mode === 'dark' ? 'navigation.selected' : 'navigation.background';
    const expectedDefault =
      mode === 'dark'
        ? computed.dark.surfaceTheme.semantics.brand.base
        : computed.light.surfaceTheme.semantics.brand.strong;

    expect(resolveNavigatorThemeRole({ themeRole: mappedRole })).toBe(
      resolveZoraThemeSwatchPaint(computed, mode, reference),
    );
    expect(resolveNavigatorThemeRole({ themeRole: defaultRole })).toBe(expectedDefault);
  }
});

test('resolves branding by manifest identity through the bundled media registry', () => {
  const { resolveNavigatorBrandingMedia } = createNavigatorAppearanceResolvers(manifest, {
    'assets/artwork.png': 42,
  });

  expect(resolveNavigatorBrandingMedia({ mediaId: 'artwork' })).toBe(42);
  expect(() => resolveNavigatorBrandingMedia({ mediaId: 'missing' })).toThrow(
    "Navigator branding media is missing: 'missing'.",
  );
  expect(() => resolveNavigatorBrandingMedia({ mediaId: 'remote' })).toThrow(
    "Navigator branding media is not bundled: 'remote'.",
  );
});
