import { expect, test } from 'bun:test';

import { resolveExpoRuntimeGeneratedAppScaffold } from './generatedAppScaffold';

const localManifest = {
  infra: { environments: { local: { auth: { provider: 'neon' as const } } }, modules: {} },
  metadata: {
    category: 'utilities_tools',
    name: 'Generated app',
    slug: 'generated-app',
    themeId: 'default',
    version: '1.0.0',
  },
  screens: {},
} as const;

test('sends local internal operations with the Auth session instead of a bundled token', () => {
  const source = renderLocalShell(undefined);

  expect(source).toContain(
    `createGeneratedRuntimeOperationTransport(
          createAuthenticatedRuntimeOperationTransport(runtimeAuthPort),
          false,
        ),`,
  );
});

test('subscribes to local invalidations with the Auth session', () => {
  const source = renderLocalShell({ apiId: 'records', operationId: 'updates' });

  expect(source).toContain('createAuthenticatedInternalRuntimeOperationInvalidationSource({');
  expect(source).not.toContain('createLocalRuntimeOperationInvalidationSource');
});

/*** Emit the generated local Runtime shell through the public scaffold boundary. */
function renderLocalShell(
  subscription: Readonly<{ apiId: string; operationId: string }> | undefined,
): string {
  return (
    resolveExpoRuntimeGeneratedAppScaffold(localManifest, undefined, {
      environment: 'local',
      operationInvalidationSubscription: subscription,
    }).files.find((file) => file.relativePath === 'src/generated/runtimeShell.tsx')?.source ?? ''
  );
}
