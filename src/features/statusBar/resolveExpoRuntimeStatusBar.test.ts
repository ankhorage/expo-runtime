import { expect, test } from 'bun:test';

import type { AppManifest } from '@ankhorage/contracts';

import { resolveExpoRuntimeStatusBar } from './resolveExpoRuntimeStatusBar';

type Manifest = Parameters<typeof resolveExpoRuntimeStatusBar>[0];

const BASE = {
  navigator: {
    type: 'stack',
    routes: [
      { name: 'home', path: '/', screenId: 'home' },
      {
        name: 'account',
        navigator: {
          type: 'stack',
          routes: [{ name: 'profile', path: '/profile', screenId: 'profile' }],
        },
      },
      { name: 'plain', path: '/plain', screenId: 'plain' },
    ],
  },
  screens: {
    home: { id: 'home', name: 'Home', root: {}, statusBar: { hidden: true } },
    profile: { id: 'profile', name: 'Profile', root: {}, statusBar: { style: 'light' } },
    plain: { id: 'plain', name: 'Plain', root: {} },
  },
} as unknown as Pick<AppManifest, 'navigator' | 'screens'>;

function manifest(overrides: Partial<Manifest>): Manifest {
  return { ...BASE, ...overrides };
}

test('defaults to a visible status bar whose auto style follows the pinned theme mode', () => {
  expect(
    resolveExpoRuntimeStatusBar(manifest({ activeThemeMode: 'dark' }), { route: 'plain' }),
  ).toEqual({ hidden: false, style: 'light' });
  expect(
    resolveExpoRuntimeStatusBar(manifest({ activeThemeMode: 'light' }), { route: 'plain' }),
  ).toEqual({ hidden: false, style: 'dark' });
});

test('uses the system color scheme only when the manifest does not pin a theme mode', () => {
  expect(
    resolveExpoRuntimeStatusBar(manifest({}), { route: 'plain', systemColorScheme: 'dark' }).style,
  ).toBe('light');
  expect(
    resolveExpoRuntimeStatusBar(manifest({}), { route: 'plain', systemColorScheme: null }).style,
  ).toBe('dark');
  expect(
    resolveExpoRuntimeStatusBar(manifest({ activeThemeMode: 'light' }), {
      route: 'plain',
      systemColorScheme: 'dark',
    }).style,
  ).toBe('dark');
});

test('applies explicit app defaults and lets a screen override each field independently', () => {
  const app = manifest({ statusBar: { hidden: false, style: 'dark' }, activeThemeMode: 'dark' });

  expect(resolveExpoRuntimeStatusBar(app, { route: 'plain' })).toEqual({
    hidden: false,
    style: 'dark',
  });
  // home overrides only visibility; the app style stays.
  expect(resolveExpoRuntimeStatusBar(app, { route: 'home' })).toEqual({
    hidden: true,
    style: 'dark',
  });
  // profile (nested route) overrides only style; the app visibility stays.
  expect(resolveExpoRuntimeStatusBar(app, { route: 'profile' })).toEqual({
    hidden: false,
    style: 'light',
  });
});

test('restores the app defaults when navigating to a screen without overrides or an unknown route', () => {
  const app = manifest({ statusBar: { hidden: false, style: 'dark' } });

  expect(resolveExpoRuntimeStatusBar(app, { route: 'home' }).hidden).toBe(true);
  expect(resolveExpoRuntimeStatusBar(app, { route: 'plain' }).hidden).toBe(false);
  expect(resolveExpoRuntimeStatusBar(app, { route: null })).toEqual({
    hidden: false,
    style: 'dark',
  });
  expect(resolveExpoRuntimeStatusBar(app, { route: 'missing' }).hidden).toBe(false);
});
