import { expect, test } from 'bun:test';

import React from 'react';

import { ExpoZoraIconFontProvider } from './ExpoZoraIconFontProvider';

test('exports the icon font boundary through its focused subpath', async () => {
  const packageJson = (await Bun.file(new URL('../package.json', import.meta.url)).json()) as {
    readonly exports: Readonly<Record<string, Readonly<Record<string, string>>>>;
  };

  const iconFontExport = packageJson.exports['./icon-fonts'];

  expect(Object.keys(iconFontExport)).toEqual([
    'browser',
    'react-native',
    'types',
    'import',
    'default',
  ]);
  expect(iconFontExport).toEqual({
    browser: './src/ExpoZoraIconFontProvider.web.tsx',
    'react-native': './src/ExpoZoraIconFontProvider.tsx',
    types: './dist/ExpoZoraIconFontProvider.d.ts',
    import: './dist/ExpoZoraIconFontProvider.js',
    default: './dist/ExpoZoraIconFontProvider.js',
  });
  expect(ExpoZoraIconFontProvider).toBeFunction();
});

test('keeps the native provider as a transparent child boundary', () => {
  const child = React.createElement('native-child');
  const element = ExpoZoraIconFontProvider({ children: child });

  expect(React.isValidElement(element)).toBe(true);
  if (!React.isValidElement(element)) {
    throw new Error('expected a React element');
  }
  expect(element.props.children).toBe(child);
});
