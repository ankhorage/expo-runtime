import { expect, test } from 'bun:test';

import { resolveExpoRuntimeExpoProjectSources } from './generatedExpoProjectSources';

test('emits tsconfig keys in canonical lint order', () => {
  const { typeScriptConfigSource } = resolveExpoRuntimeExpoProjectSources(
    { name: 'Generated app', slug: 'generated-app', version: '1.0.0' },
    {},
  );

  expect(typeScriptConfigSource.indexOf('"compilerOptions"')).toBeLessThan(
    typeScriptConfigSource.indexOf('"extends"'),
  );
  expect(typeScriptConfigSource.indexOf('"paths"')).toBeLessThan(
    typeScriptConfigSource.indexOf('"strict"'),
  );
});
