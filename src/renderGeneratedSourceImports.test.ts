import { expect, test } from 'bun:test';

import { renderGeneratedSourceImports } from './renderGeneratedSourceImports';

test('groups and orders imports as external, Ankhorage, internal, parent, then sibling', () => {
  expect(
    renderGeneratedSourceImports([
      "import { b } from './b';",
      "import { a } from '../a';",
      "import { c } from '@/c';",
      "import { zora } from '@ankhorage/zora/registry';",
      "import { root } from '@ankhorage/zora';",
      "import { map } from '@ankhorage/zora/map';",
      "import { useMemo } from 'react';",
      "import { router } from 'expo-router';",
    ]),
  ).toBe(
    [
      "import { router } from 'expo-router';\nimport { useMemo } from 'react';",
      "import { root } from '@ankhorage/zora';\nimport { map } from '@ankhorage/zora/map';\nimport { zora } from '@ankhorage/zora/registry';",
      "import { c } from '@/c';",
      "import { a } from '../a';",
      "import { b } from './b';",
    ].join('\n\n'),
  );
});

test('keeps declaration order for equal specifiers and rejects statements without a specifier', () => {
  expect(
    renderGeneratedSourceImports([
      "import type { ReactNode } from 'react';",
      "import { useMemo } from 'react';",
    ]),
  ).toBe("import type { ReactNode } from 'react';\nimport { useMemo } from 'react';");
  expect(() => renderGeneratedSourceImports(['const value = 1;'])).toThrow(
    'single-quoted module specifier',
  );
});
