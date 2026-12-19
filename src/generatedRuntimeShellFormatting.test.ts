import { expect, test } from 'bun:test';

import { createGeneratedRuntimeShellSource } from './generatedRuntimeShellSource';

test('emits canonical whitespace around empty optional shell slots', () => {
  const source = createGeneratedRuntimeShellSource(
    {
      infra: {
        apis: {},
        environments: { production: { auth: { provider: 'neon' } } },
        modules: {},
      },
      metadata: {
        category: 'utilities_tools',
        name: 'Acquisition',
        slug: 'acquisition',
        themeId: 'default',
        version: '1.2.3',
      },
      screens: {},
    },
    [],
    [],
    'production',
  );

  expect(source).not.toContain('\n\n\n');
  expect(source).not.toMatch(/\n[ \t]+\n/u);
});

test('wraps the generated Map node-props resolver parameters', () => {
  const source = createGeneratedRuntimeShellSource(
    {
      infra: { apis: {}, environments: {}, modules: {} },
      metadata: {
        category: 'utilities_tools',
        name: 'Acquisition',
        slug: 'acquisition',
        themeId: 'default',
        version: '1.2.3',
      },
      screens: {},
    },
    [],
    [],
    'production',
  );

  expect(source).toContain(`function resolveGeneratedRuntimeNodeProps({
  node,
  props,
}: RuntimeResolveNodePropsArgs): Record<string, unknown> {`);
});
