import { expect, test } from 'bun:test';

import {
  resolveExpoRuntimeGeneratedAppScaffold,
  resolveExpoRuntimeGeneratedAppSources,
  resolveExpoRuntimePlainExpoAppScaffold,
} from './generatedApp';

test('keeps the generated-app subpath facade focused on published generated-app APIs', () => {
  expect(resolveExpoRuntimeGeneratedAppScaffold).toBeFunction();
  expect(resolveExpoRuntimeGeneratedAppSources).toBeFunction();
  expect(resolveExpoRuntimePlainExpoAppScaffold).toBeFunction();
});
