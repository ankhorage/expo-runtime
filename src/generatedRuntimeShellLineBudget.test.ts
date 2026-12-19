import { expect, test } from 'bun:test';

import { createGeneratedRuntimeShellSource } from './generatedRuntimeShellSource';

test('keeps a populated authenticated shell within the generated-source line budget', () => {
  const source = createGeneratedRuntimeShellSource(
    {
      infra: {
        apis: {},
        environments: { production: { auth: { provider: 'neon' } } },
        modules: {},
      },
      metadata: {
        category: 'utilities_tools',
        name: 'Generated app',
        slug: 'generated-app',
        themeId: 'default',
        version: '1.0.0',
      },
      screens: {},
    },
    [],
    [],
    'production',
    Array.from({ length: 19 }, (_, index) => ({
      exportName: `ApplicationComponent${index}`,
      moduleSpecifier: `@/components/ApplicationComponent${index}`,
      type: `ApplicationComponent${index}`,
    })),
  );

  expect(
    source.split('\n').filter((line) => line.trim().length > 0 && !line.trimStart().startsWith('/'))
      .length,
  ).toBeLessThanOrEqual(300);
});
