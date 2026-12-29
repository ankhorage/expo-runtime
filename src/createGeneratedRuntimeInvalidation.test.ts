import { expect, test } from 'bun:test';

import { createGeneratedRuntimeInvalidation } from './createGeneratedRuntimeInvalidation';
import { resolveExpoRuntimeGeneratedAppScaffold } from './generatedAppScaffold';

const metadata = {
  category: 'utilities_tools',
  name: 'Generated app',
  slug: 'generated-app',
  themeId: 'default',
  version: '1.0.0',
} as const;

const authenticatedManifest = {
  infra: { environments: { production: { auth: { provider: 'neon' as const } } }, modules: {} },
  metadata,
  screens: {},
};

const operationInvalidationSubscription = { apiId: 'social-manager', operationId: 'updates' };

test('injects the authenticated invalidation source only for a host-supplied target', () => {
  const source = renderShell('production', operationInvalidationSubscription);

  expect(source).toContain('createAuthenticatedInternalRuntimeOperationInvalidationSource({');
  expect(source).toContain('target: {"apiId":"social-manager","operationId":"updates"},');
  expect(source).toContain('operationInvalidationSource: runtimeOperationInvalidationSource,');
  expect(source).toContain("import { fetch as streamingFetch } from 'expo/fetch';");
  expect(source).toContain(
    'restartInvalidationsAfterAuth(notifyGuardsAfterAuth(createExpoRuntimeAuthCapabilityExecutor({ authPort: runtimeAuthPort, fallback: apiCapabilityExecutor })))',
  );
  expect(source).not.toContain('__INVALIDATION');

  const withoutTarget = renderShell('production', undefined);
  expect(withoutTarget).not.toContain('InvalidationSource');
  expect(withoutTarget).not.toContain('expo/fetch');
  expect(withoutTarget).not.toContain('__INVALIDATION');
});

test('follows local operation routing for the local target', () => {
  const source = renderShell('local', operationInvalidationSubscription);

  expect(source).toContain('createLocalRuntimeOperationInvalidationSource({');
  expect(source).not.toContain('createAuthenticatedInternalRuntimeOperationInvalidationSource');
  expect(source).not.toContain('restartInvalidationsAfterAuth');
});

test('uses the current Auth session for local invalidation subscriptions', () => {
  const invalidation = createGeneratedRuntimeInvalidation(
    { operationInvalidationSubscription },
    true,
    'local',
  );

  expect(invalidation.mode).toBe('authenticated');
  expect(invalidation.source).toContain(
    'host: process.env.EXPO_PUBLIC_ANKH_LOCAL_RUNTIME_HOST_URL',
  );
  expect(invalidation.source).toContain('runtimeAuthPort.getSession()');
  expect(invalidation.source).not.toContain('EXPO_PUBLIC_ANKH_LOCAL_RUNTIME_BEARER_TOKEN');
  expect(invalidation.authExecutor).toContain('restartInvalidationsAfterAuth');
});

/*** Emit the generated Runtime shell through the public scaffold boundary. */
function renderShell(
  environment: string,
  subscription: typeof operationInvalidationSubscription | undefined,
): string {
  return (
    resolveExpoRuntimeGeneratedAppScaffold(authenticatedManifest, undefined, {
      environment,
      operationInvalidationSubscription: subscription,
    }).files.find((file) => file.relativePath === 'src/generated/runtimeShell.tsx')?.source ?? ''
  );
}
