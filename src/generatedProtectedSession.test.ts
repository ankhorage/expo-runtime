import { expect, test } from 'bun:test';

import type { AppManifest } from '@ankhorage/contracts';

import {
  createGeneratedRuntimeAuthSource,
  resolveGeneratedCognitoConfiguration,
} from './generatedRuntimeAuthSource';
import { createGeneratedRuntimeShellSource } from './generatedRuntimeShellSource';

const MANIFEST: Pick<AppManifest, 'metadata'> &
  Partial<Pick<AppManifest, 'deviceAuthentication' | 'infra' | 'localStores'>> = {
  deviceAuthentication: { protectedSession: true },
  infra: { environments: { local: { auth: { provider: 'supabase' } } }, modules: {} },
  localStores: { consumers: { protected: { authSession: { store: 'auth-session' } } } },
  metadata: {
    category: 'utilities_tools',
    name: 'Generated App',
    slug: 'generated-app',
    themeId: 'default',
    version: '1.2.3',
  },
};

function expectCognitoNativeSource(native: string): void {
  expect(native).toContain("from '@ankhorage/auth-cognito/native'");
  expect(native).toContain("import type { AuthSession } from '@ankhorage/contracts/auth'");
  expect(native).toContain("from '@aws-sdk/client-cognito-identity-provider'");
  expect(native).toContain("from 'jose'");
  expect(native).toContain("from 'react-native-quick-crypto'");
  expect(native).toContain('payload.token_use !== tokenUse');
  expect(native).toContain('payload.client_id !== publicConfiguration.clientId');
  expect(native).toContain("algorithms: ['RS256']");
  expect(native).toContain("requiredClaims: ['exp']");
  expect(native).toContain('payload.sub.length === 0');
  expect(native).toContain("globalThis.crypto.subtle.digest('SHA-256'");
  expect(native).toContain('createAttemptId: () => globalThis.crypto.randomUUID()');
  expect(native).toContain("protectedClientSession: { mode: 'deferred' }");
}

test('renders protected session sources that preserve platform and lifecycle boundaries', () => {
  const native = createGeneratedRuntimeAuthSource('supabase', {
    appId: MANIFEST.metadata.slug,
    storeNamespace: 'auth-session',
  });
  const web = createGeneratedRuntimeAuthSource('supabase');
  const shell = createGeneratedRuntimeShellSource(MANIFEST, [], [], 'local');

  expect(native).toContain("protectedClientSession: { mode: 'deferred' }");
  expect(native).toContain(
    'const createProtectedSessionContext = (): ProtectedSessionContext => ({',
  );
  expect(native).toContain('let protectedSessionContext = createProtectedSessionContext();');
  expect(native).toContain("clearProtectedSessionAsync('account_switch')");
  expect(native).toContain('resetProtectedSessionContext();');
  expect(native).toContain(
    "const lifecycleCleared = activeLifecycle === undefined || clearResult?.status === 'cleared';",
  );
  expect(native).toContain("await clearProtectedSessionAsync('disabled');");
  expect(native).toContain("return result?.status === 'restored';");
  expect(web).toContain('export async function restoreProtectedSessionAsync(): Promise<boolean>');
  expect(web).toContain('export async function optInProtectedSessionAsync(): Promise<boolean>');
  expect(web).toContain('export async function optOutProtectedSessionAsync(): Promise<boolean>');
  expect(web).toContain('export async function suspendProtectedSessionAsync(): Promise<void> {}');
  expect(web).toContain('export async function clearProtectedSessionAsync(');
  expect(web).not.toContain('createSecureStore');
  expect(web).not.toContain('protectedClientSession');
  expect(shell).toContain('optOutProtectedSessionAsync');
  expect(shell).toContain("if (state === 'background') {");
  expect(shell).toContain("if (state === 'active' && wasBackgroundedRef.current)");
  expect(shell).toContain("'Enable protected session'");
  expect(shell).toContain("'Disable protected session'");
  expect(shell).toContain('result = await runtimeAuthPort.signOut().catch(() => undefined);');
  expect(shell).toContain("const cleared = await clearProtectedSessionAsync('sign_out');");
  expect(shell).toContain('return result?.ok && cleared');
  expect(shell).not.toContain('if (result?.ok) {\n        await optInProtectedSessionAsync();');
});

test('renders native Cognito protected sessions with verified JWT and native-only crypto dependencies', () => {
  const cognitoManifest = {
    ...MANIFEST,
    infra: {
      ...MANIFEST.infra,
      environments: {
        local: {
          ...MANIFEST.infra.environments.local,
          auth: {
            clientId: 'client-id',
            hostedDomain: 'https://example.auth.eu-central-1.amazoncognito.com',
            providers: { google: 'Google' },
            redirectUris: ['generated-app://oauth'],
            region: 'eu-central-1',
            scopes: ['email'],
            userPoolId: 'eu-central-1_pool',
            provider: 'cognito' as const,
          },
        },
      },
    },
  };
  const cognito = resolveGeneratedCognitoConfiguration(cognitoManifest, 'local');
  const native = createGeneratedRuntimeAuthSource(
    'cognito',
    { appId: MANIFEST.metadata.slug, storeNamespace: 'auth-session' },
    cognito,
  );
  const web = createGeneratedRuntimeAuthSource('cognito');

  expect(cognito).toEqual({
    clientId: 'client-id',
    hostedDomain: 'https://example.auth.eu-central-1.amazoncognito.com',
    oauthProviders: { google: 'Google' },
    redirectUris: ['generated-app://oauth'],
    region: 'eu-central-1',
    scopes: ['email'],
    userPoolId: 'eu-central-1_pool',
  });
  expectCognitoNativeSource(native);
  expect(web).not.toContain('react-native-quick-crypto');
  expect(web).not.toContain('createCognitoAuthAdapter');
  expect(web).toContain('export async function restoreProtectedSessionAsync(): Promise<boolean>');
  expect(web).toContain('export async function optInProtectedSessionAsync(): Promise<boolean>');
  expect(web).toContain('export async function optOutProtectedSessionAsync(): Promise<boolean>');
  expect(web).toContain('export async function suspendProtectedSessionAsync(): Promise<void> {}');
  expect(web).toContain('export async function clearProtectedSessionAsync(');
});
