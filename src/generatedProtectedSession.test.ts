import { expect, test } from 'bun:test';

import type { AppManifest } from '@ankhorage/contracts';

import { createGeneratedRuntimeAuthSource } from './generatedRuntimeAuthSource';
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

test('renders protected session sources that preserve platform and lifecycle boundaries', () => {
  const native = createGeneratedRuntimeAuthSource('supabase', {
    appId: MANIFEST.metadata.slug,
    storeNamespace: 'auth-session',
  });
  const web = createGeneratedRuntimeAuthSource('supabase');
  const shell = createGeneratedRuntimeShellSource(MANIFEST, [], [], 'local');

  expect(native).toContain("protectedClientSession: { mode: 'deferred' }");
  expect(native).toContain('let lifecycleAccountId: string | undefined;');
  expect(native).toContain("clearProtectedSessionAsync('account_switch')");
  expect(native).toContain('lifecycle = undefined;');
  expect(native).toContain('selectorRemoval?.ok === true');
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
  expect(shell).toContain("if (state === 'background') void suspendProtectedSessionAsync();");
  expect(shell).toContain("if (state === 'active') void restore();");
  expect(shell).not.toContain("if (state !== 'active')");
  expect(shell).toContain("'Enable protected session'");
  expect(shell).toContain("'Disable protected session'");
  expect(shell).toContain('result = await runtimeAuthPort.signOut().catch(() => undefined);');
  expect(shell).toContain("await clearProtectedSessionAsync('sign_out');");
  expect(shell.indexOf('result = await runtimeAuthPort.signOut()')).toBeLessThan(
    shell.indexOf("await clearProtectedSessionAsync('sign_out');"),
  );
  expect(shell).not.toContain('if (result?.ok) {\n        await optInProtectedSessionAsync();');
});
