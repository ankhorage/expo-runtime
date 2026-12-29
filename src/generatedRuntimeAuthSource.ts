import type { AppManifest } from '@ankhorage/contracts';

import { createProtectedSessionSignUpSource } from './features/auth/createProtectedSessionSignUpSource';
import type { GeneratedAuthProvider } from './generatedAuthProvider';
import { createGeneratedRuntimeCognitoAuthSource } from './generatedRuntimeCognitoAuthSource';

export interface GeneratedProtectedSessionConfiguration {
  readonly appId: string;
  readonly storeNamespace: string;
}

export interface GeneratedCognitoConfiguration {
  readonly clientId: string;
  readonly region: string;
  readonly userPoolId: string;
  readonly hostedDomain?: string;
  readonly oauthProviders?: Readonly<Record<string, string>>;
  readonly redirectUris?: readonly string[];
  readonly scopes?: readonly string[];
}

/*** Render the public Auth adapter only for the provider a manifest explicitly configures. */
export function createGeneratedRuntimeAuthSource(
  authProvider: GeneratedAuthProvider,
  protectedSession?: GeneratedProtectedSessionConfiguration,
  cognito?: GeneratedCognitoConfiguration,
): string {
  if (authProvider === 'neon') return createNeonRuntimeAuthSource();
  if (authProvider === 'cognito')
    return cognito === undefined
      ? createUnavailableCognitoRuntimeAuthSource()
      : createGeneratedRuntimeCognitoAuthSource(
          cognito,
          protectedSession,
          createProtectedSessionLifecycleSource(
            protectedSession ?? { appId: '', storeNamespace: 'protected-session' },
          ),
        );
  return createSupabaseRuntimeAuthSource(protectedSession);
}

/*** Render a fail-closed Cognito host when no native selected-pool configuration is available. */
function createUnavailableCognitoRuntimeAuthSource(): string {
  return `import type { AuthPort } from '@ankhorage/auth';

const unavailable = () =>
  Promise.resolve({
    error: { code: 'missing-auth-config', message: 'Authentication is unavailable.' },
    ok: false,
  } as const);

export const runtimeAuthPort: Pick<AuthPort, 'getSession' | 'signIn' | 'signOut'> = {
  getSession: unavailable,
  signIn: unavailable,
  signOut: unavailable,
};

/** Native protected sessions are unavailable on web, so every lifecycle action fails closed. */
export async function restoreProtectedSessionAsync(): Promise<boolean> { return false; }
export async function optInProtectedSessionAsync(): Promise<boolean> { return false; }
export async function optOutProtectedSessionAsync(): Promise<boolean> { return false; }

export async function suspendProtectedSessionAsync(): Promise<void> {}

export async function clearProtectedSessionAsync(_reason: 'account_switch' | 'disabled' | 'sign_out'): Promise<boolean> { return false; }
`;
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

export const runtimeAuthPort: Pick<AuthPort, 'getSession' | 'signIn' | 'signOut' | 'signUp'> =
  url.length > 0 && anonKey.length > 0
    ? createSupabaseAuthAdapter({ anonKey, url })
    : { getSession: unavailable, signIn: unavailable, signOut: unavailable, signUp: unavailable };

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
  return `import type { AuthPort, CreateProtectedClientSessionLifecycle, ProtectedClientSessionLifecyclePort } from '@ankhorage/auth';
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

type ProtectedSessionContext = {
  readonly adapter:
    | (Pick<AuthPort, 'getSession' | 'signIn' | 'signOut' | 'signUp'> & {
        readonly createProtectedClientSessionLifecycle?: CreateProtectedClientSessionLifecycle;
      })
    | undefined;
  lifecycle: ProtectedClientSessionLifecyclePort | undefined;
  lifecycleAccountId: string | undefined;
};

const createProtectedSessionContext = (): ProtectedSessionContext => ({
  adapter:
    url.length > 0 && anonKey.length > 0
      ? createSupabaseAuthAdapter({ anonKey, protectedClientSession: { mode: 'deferred' }, url })
      : undefined,
  lifecycle: undefined,
  lifecycleAccountId: undefined,
});

let protectedSessionContext = createProtectedSessionContext();

const resetProtectedSessionContext = () => { protectedSessionContext = createProtectedSessionContext(); };

${createProtectedSessionSignUpSource()}
export const runtimeAuthPort: Pick<AuthPort, 'getSession' | 'signIn' | 'signOut' | 'signUp'> = {
  getSession: () => protectedSessionContext.adapter?.getSession() ?? unavailable(),
  signIn: async (input) => {
    if (protectedSessionContext.lifecycle !== undefined) {
      const cleared = await clearProtectedSessionAsync('account_switch');
      if (!cleared) return unavailable();
    }
    return protectedSessionContext.adapter?.signIn(input) ?? unavailable();
  },
  signOut: () => protectedSessionContext.adapter?.signOut() ?? unavailable(),
  signUp: signUpWithProtectedSessionAsync,
};
`;
}

/*** Render provider lifecycle operations after the native host selected its protected account scope. */
function createProtectedSessionLifecycleSource(
  configuration: GeneratedProtectedSessionConfiguration,
): string {
  return `
/** Restore only the account selected by credential-free app metadata; all failures leave normal login available. */
export async function restoreProtectedSessionAsync(): Promise<boolean> {
  const context = protectedSessionContext;
  const adapter = context.adapter;
  if (adapter === undefined) return false;
  if (context.lifecycle === undefined) {
    const selector = await selectorStore.read(selectorKey).catch(() => undefined);
    const accountId = selector?.ok && typeof selector.data === 'string' ? selector.data : undefined;
    if (accountId === undefined || accountId.length === 0) return false;
    context.lifecycle = adapter.createProtectedClientSessionLifecycle?.({
      expectedAccountId: accountId,
      store: createSecureStore({
        accountId,
        appId,
        authentication: 'required',
        namespace: ${JSON.stringify(configuration.storeNamespace)},
      }),
    });
    context.lifecycleAccountId = context.lifecycle === undefined ? undefined : accountId;
  }
  const result = await context.lifecycle?.restore({ interaction: 'foreground' }).catch(() => undefined);
  return result?.status === 'restored';
}
${createProtectedSessionOptInSource(configuration)}

/** Suspend only local protected access while preserving the provider-owned credential. */
export async function suspendProtectedSessionAsync(): Promise<void> {
  await protectedSessionContext.lifecycle?.suspend().catch(() => undefined);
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
  const context = protectedSessionContext;
  const adapter = context.adapter;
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
    (context.lifecycleAccountId !== undefined && context.lifecycleAccountId !== accountId)
  ) {
    return false;
  }
  if (context.lifecycle === undefined) {
    context.lifecycle = adapter.createProtectedClientSessionLifecycle?.({
      expectedAccountId: accountId,
      store: createSecureStore({
        accountId,
        appId,
        authentication: 'required',
        namespace: ${JSON.stringify(configuration.storeNamespace)},
      }),
    });
    context.lifecycleAccountId = context.lifecycle === undefined ? undefined : accountId;
  }
  const result = await context.lifecycle?.optIn({ accountId }).catch(() => undefined);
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
  const context = protectedSessionContext;
  const activeLifecycle = context.lifecycle;
  const clearResult = await activeLifecycle?.clear({ reason }).catch(() => undefined);
  const selectorRemoval = await selectorStore.remove(selectorKey).catch(() => undefined);
  const lifecycleCleared = activeLifecycle === undefined || clearResult?.status === 'cleared';
  const cleared = lifecycleCleared && selectorRemoval?.ok === true;
  if (cleared && protectedSessionContext === context) resetProtectedSessionContext();
  return cleared;
}

/** Disable protected persistence only after the host explicitly chooses to remove it. */
export async function optOutProtectedSessionAsync(): Promise<boolean> {
  return clearProtectedSessionAsync('disabled');
}
`;
}

/*** Resolve the protected store selector only for a declared native protected-session consumer. */
export function resolveGeneratedProtectedSessionConfiguration(
  manifest: Pick<AppManifest, 'metadata'> &
    Partial<Pick<AppManifest, 'deviceAuthentication' | 'localStores'>>,
  authProvider: GeneratedAuthProvider | undefined,
): GeneratedProtectedSessionConfiguration | undefined {
  const reference = manifest.localStores?.consumers?.protected?.authSession;
  return (authProvider === 'cognito' || authProvider === 'supabase') &&
    manifest.deviceAuthentication?.protectedSession === true
    ? reference === undefined
      ? undefined
      : { appId: manifest.metadata.slug, storeNamespace: reference.store }
    : undefined;
}

/*** Resolve the selected existing Cognito User Pool's public native-host configuration. */
export function resolveGeneratedCognitoConfiguration(
  manifest: Pick<AppManifest, 'metadata'> & Partial<Pick<AppManifest, 'infra'>>,
  environment: string | undefined,
): GeneratedCognitoConfiguration | undefined {
  if (environment === undefined) return undefined;
  const auth = Object.entries(manifest.infra?.environments ?? {}).find(
    ([name]) => name === environment,
  )?.[1]?.auth;
  if (auth?.provider !== 'cognito') return undefined;
  return {
    clientId: auth.clientId,
    ...(auth.hostedDomain === undefined ? {} : { hostedDomain: auth.hostedDomain }),
    ...(auth.providers === undefined ? {} : { oauthProviders: auth.providers }),
    ...(auth.redirectUris === undefined ? {} : { redirectUris: auth.redirectUris }),
    region: auth.region,
    ...(auth.scopes === undefined ? {} : { scopes: auth.scopes }),
    userPoolId: auth.userPoolId,
  };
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
