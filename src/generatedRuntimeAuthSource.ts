import type { AppManifest } from '@ankhorage/contracts';

import type { GeneratedAuthProvider } from './generatedAuthProvider';

export interface GeneratedProtectedSessionConfiguration {
  readonly appId: string;
  readonly storeNamespace: string;
}

/*** Render the public Auth adapter only for the provider a manifest explicitly configures. */
export function createGeneratedRuntimeAuthSource(
  authProvider: GeneratedAuthProvider,
  protectedSession?: GeneratedProtectedSessionConfiguration,
): string {
  return authProvider === 'neon'
    ? createNeonRuntimeAuthSource()
    : createSupabaseRuntimeAuthSource(protectedSession);
}

/*** Render the Supabase Auth adapter that supplies the broker bearer session. */
function createSupabaseRuntimeAuthSource(
  protectedSession: GeneratedProtectedSessionConfiguration | undefined,
): string {
  if (protectedSession !== undefined)
    return createProtectedSupabaseRuntimeAuthSource(protectedSession);
  return `import type { AuthPort } from '@ankhorage/auth';
import { createSupabaseAuthAdapter } from '@ankhorage/auth-supabase';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim() ?? '';
const anonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY?.trim() ?? '';

const unavailable = () =>
  Promise.resolve({
    error: { code: 'missing-auth-config', message: 'Authentication is unavailable.' },
    ok: false,
  } as const);

export const runtimeAuthPort: Pick<AuthPort, 'getSession' | 'signIn' | 'signOut'> =
  url.length > 0 && anonKey.length > 0
    ? createSupabaseAuthAdapter({ anonKey, url })
    : { getSession: unavailable, signIn: unavailable, signOut: unavailable };

/** Native protected sessions are unavailable on web, so every lifecycle action fails closed. */
export async function restoreProtectedSessionAsync(): Promise<boolean> {
  return false;
}

export async function optInProtectedSessionAsync(): Promise<boolean> {
  return false;
}

export async function optOutProtectedSessionAsync(): Promise<boolean> {
  return false;
}

export async function suspendProtectedSessionAsync(): Promise<void> {}

export async function clearProtectedSessionAsync(
  _reason: 'account_switch' | 'disabled' | 'sign_out',
): Promise<boolean> {
  return false;
}
`;
}

/*** Render the native-only Supabase composition that keeps the account selector separate from credentials. */
function createProtectedSupabaseRuntimeAuthSource(
  configuration: GeneratedProtectedSessionConfiguration,
): string {
  return `${createProtectedSessionPreludeSource(configuration)}\n${createProtectedSessionLifecycleSource(configuration)}`;
}

/*** Render the deferred adapter and app-scoped, credential-free selector setup. */
function createProtectedSessionPreludeSource(
  configuration: GeneratedProtectedSessionConfiguration,
): string {
  return `import type { AuthPort, ProtectedClientSessionLifecyclePort } from '@ankhorage/auth';
import { createSupabaseAuthAdapter } from '@ankhorage/auth-supabase';
import { createAppSecureStore, createSecureStore } from '@ankhorage/store-secure-store';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim() ?? '';
const anonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY?.trim() ?? '';
const appId = ${JSON.stringify(configuration.appId)};
const selectorStore = createAppSecureStore({ appId, namespace: 'protected-session-selector' });
const selectorKey = 'account-id';

const unavailable = () =>
  Promise.resolve({
    error: { code: 'missing-auth-config', message: 'Authentication is unavailable.' },
    ok: false,
  } as const);

const adapter =
  url.length > 0 && anonKey.length > 0
    ? createSupabaseAuthAdapter({ anonKey, protectedClientSession: { mode: 'deferred' }, url })
    : undefined;

export const runtimeAuthPort: Pick<AuthPort, 'getSession' | 'signIn' | 'signOut'> =
  adapter ?? { getSession: unavailable, signIn: unavailable, signOut: unavailable };

let lifecycle: ProtectedClientSessionLifecyclePort | undefined;
let lifecycleAccountId: string | undefined;
`;
}

/*** Render provider lifecycle operations after the native host selected its protected account scope. */
function createProtectedSessionLifecycleSource(
  configuration: GeneratedProtectedSessionConfiguration,
): string {
  return `
/** Restore only the account selected by credential-free app metadata; all failures leave normal login available. */
export async function restoreProtectedSessionAsync(): Promise<boolean> {
  if (adapter === undefined) return false;
  if (lifecycle === undefined) {
    const selector = await selectorStore.read(selectorKey).catch(() => undefined);
    const accountId = selector?.ok && typeof selector.data === 'string' ? selector.data : undefined;
    if (accountId === undefined || accountId.length === 0) return false;
    lifecycle = adapter.createProtectedClientSessionLifecycle?.({
      expectedAccountId: accountId,
      store: createSecureStore({
        accountId,
        appId,
        authentication: 'required',
        namespace: ${JSON.stringify(configuration.storeNamespace)},
      }),
    });
    lifecycleAccountId = lifecycle === undefined ? undefined : accountId;
  }
  const result = await lifecycle?.restore({ interaction: 'foreground' }).catch(() => undefined);
  return result?.status === 'restored';
}
${createProtectedSessionOptInSource(configuration)}

/** Suspend only local protected access while preserving the provider-owned credential. */
export async function suspendProtectedSessionAsync(): Promise<void> {
  await lifecycle?.suspend().catch(() => undefined);
}
${createProtectedSessionCleanupSource()}`;
}

/*** Render opt-in only after a host-owned choice and verified account session. */
function createProtectedSessionOptInSource(
  configuration: GeneratedProtectedSessionConfiguration,
): string {
  return `
/** Persist the selector only after the provider verified the signed-in account and protected opt-in succeeded. */
export async function optInProtectedSessionAsync(): Promise<boolean> {
  if (adapter === undefined) return false;
  const session = await adapter.getSession().catch(() => undefined);
  const accountId = session?.ok ? session.data?.user.id : undefined;
  if (accountId === undefined || accountId.length === 0) return false;
  const selected = await selectorStore.read(selectorKey).catch(() => undefined);
  if (selected === undefined || !selected.ok) {
    await clearProtectedSessionAsync('account_switch');
    return false;
  }
  if (
    (typeof selected.data === 'string' && selected.data !== accountId) ||
    (lifecycleAccountId !== undefined && lifecycleAccountId !== accountId)
  ) {
    const cleared = await clearProtectedSessionAsync('account_switch');
    if (!cleared) return false;
  }
  if (lifecycle === undefined) {
    lifecycle = adapter.createProtectedClientSessionLifecycle?.({
      expectedAccountId: accountId,
      store: createSecureStore({
        accountId,
        appId,
        authentication: 'required',
        namespace: ${JSON.stringify(configuration.storeNamespace)},
      }),
    });
    lifecycleAccountId = lifecycle === undefined ? undefined : accountId;
  }
  const result = await lifecycle?.optIn({ accountId }).catch(() => undefined);
  if (result?.status !== 'enabled') return false;
  const selectorWrite = await selectorStore.write(selectorKey, accountId).catch(() => undefined);
  if (selectorWrite?.ok) return true;
  await clearProtectedSessionAsync('disabled');
  return false;
}
`;
}

/*** Render protected credential and selector cleanup for all host-owned exit paths. */
function createProtectedSessionCleanupSource(): string {
  return `
/** Clear protected state and its selector for logout, opt-out, or an account switch. */
export async function clearProtectedSessionAsync(
  reason: 'account_switch' | 'disabled' | 'sign_out',
): Promise<boolean> {
  const activeLifecycle = lifecycle;
  lifecycle = undefined;
  lifecycleAccountId = undefined;
  const clearResult = await activeLifecycle?.clear({ reason }).catch(() => undefined);
  const selectorRemoval = await selectorStore.remove(selectorKey).catch(() => undefined);
  return (clearResult === undefined || clearResult.status === 'cleared') && selectorRemoval?.ok === true;
}

/** Disable protected persistence only after the host explicitly chooses to remove it. */
export async function optOutProtectedSessionAsync(): Promise<boolean> {
  return clearProtectedSessionAsync('disabled');
}
`;
}

/*** Resolve the protected store selector only for a declared Supabase protected-session consumer. */
export function resolveGeneratedProtectedSessionConfiguration(
  manifest: Pick<AppManifest, 'metadata'> &
    Partial<Pick<AppManifest, 'deviceAuthentication' | 'localStores'>>,
  authProvider: GeneratedAuthProvider | undefined,
): GeneratedProtectedSessionConfiguration | undefined {
  const reference = manifest.localStores?.consumers?.protected?.authSession;
  return authProvider === 'supabase' && manifest.deviceAuthentication?.protectedSession === true
    ? reference === undefined
      ? undefined
      : { appId: manifest.metadata.slug, storeNamespace: reference.store }
    : undefined;
}

/*** Render the Neon Auth adapter that supplies the signed bearer session for the trusted broker. */
function createNeonRuntimeAuthSource(): string {
  return `import type { AuthPort } from '@ankhorage/auth';
import { createNeonAuthAdapter } from '@ankhorage/auth-neon';

const authUrl = process.env.EXPO_PUBLIC_NEON_AUTH_URL?.trim() ?? '';

const unavailable = () =>
  Promise.resolve({
    error: { code: 'missing-auth-config', message: 'Authentication is unavailable.' },
    ok: false,
  } as const);

export const runtimeAuthPort: Pick<AuthPort, 'getSession' | 'signIn' | 'signOut'> =
  authUrl.length > 0
    ? createNeonAuthAdapter({ authUrl })
    : { getSession: unavailable, signIn: unavailable, signOut: unavailable };
`;
}
