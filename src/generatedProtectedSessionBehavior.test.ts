import { expect, test } from 'bun:test';

import { createGeneratedRuntimeAuthSource } from './generatedRuntimeAuthSource';
import { createProtectedSessionHostSource } from './generatedRuntimeShellDeviceAuthenticationSource';

interface Lifecycle {
  readonly clear: (input: { readonly reason: string }) => Promise<{ readonly status: string }>;
  readonly optIn: (input: { readonly accountId: string }) => Promise<{ readonly status: string }>;
  readonly restore: (input: {
    readonly interaction: string;
  }) => Promise<{ readonly status: string }>;
  readonly suspend: () => Promise<void>;
}

interface ProtectedSessionRuntime {
  readonly runtimeAuthPort: {
    readonly signIn: (input: object) => Promise<{ readonly ok: boolean }>;
    readonly signUp: (input: object) => Promise<{ readonly ok: boolean }>;
  };
  readonly clearProtectedSessionAsync: (
    reason: 'account_switch' | 'disabled' | 'sign_out',
  ) => Promise<boolean>;
  readonly optInProtectedSessionAsync: () => Promise<boolean>;
  readonly restoreProtectedSessionAsync: () => Promise<boolean>;
}

/*** Load emitted native Auth code with only in-memory provider and secure-store boundaries. */
async function loadProtectedSessionRuntime(input: {
  readonly adapterContexts: Lifecycle[][];
  readonly selector: { accountId: string | undefined };
  readonly clearStatus?: string;
}): Promise<ProtectedSessionRuntime> {
  const key = `protectedSessionRuntime${crypto.randomUUID()}`;
  const source = createGeneratedRuntimeAuthSource('supabase', {
    appId: 'generated-app',
    storeNamespace: 'auth-session',
  })
    .replace(
      "const url = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim() ?? '';",
      "const url = 'https://supabase.example';",
    )
    .replace(
      "const anonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY?.trim() ?? '';",
      "const anonKey = 'anon';",
    )
    .replace(/^import .*;$/gm, '');
  Object.assign(globalThis, { [key]: createProtectedSessionDependencies(input) });
  const executable = new Bun.Transpiler({ loader: 'ts', target: 'bun' }).transformSync(
    `const { createAppSecureStore, createSecureStore, createSupabaseAuthAdapter } = globalThis[${JSON.stringify(key)}];\n${source}`,
  );
  const imported: unknown = await import(createDataModuleUrl(executable));
  return readImportedModule(imported) as ProtectedSessionRuntime;
}

/*** Create deterministic provider and selector boundaries for the generated native module. */
function createProtectedSessionDependencies(input: {
  readonly adapterContexts: Lifecycle[][];
  readonly selector: { accountId: string | undefined };
  readonly clearStatus?: string;
}) {
  return {
    createAppSecureStore: () => createSelectorStore(input.selector),
    createSecureStore: () => ({}),
    createSupabaseAuthAdapter: () => createDeferredAdapter(input),
  };
}

/*** Create one deferred adapter whose lifecycle can bind once. */
function createDeferredAdapter(input: {
  readonly adapterContexts: Lifecycle[][];
  readonly clearStatus?: string;
}) {
  const lifecycles: Lifecycle[] = [];
  input.adapterContexts.push(lifecycles);
  return {
    createProtectedClientSessionLifecycle: () => {
      const lifecycle = createLifecycle(input.clearStatus);
      lifecycles.push(lifecycle);
      return lifecycle;
    },
    getSession: () => Promise.resolve({ data: { user: { id: 'account-a' } }, ok: true } as const),
    signIn: () => Promise.resolve({ ok: true } as const),
    signOut: () => Promise.resolve({ ok: true } as const),
    signUp: () => Promise.resolve({ ok: true } as const),
  };
}

/*** Create a lifecycle with configurable cleanup outcome. */
function createLifecycle(clearStatus: string | undefined): Lifecycle {
  return {
    clear: () => Promise.resolve({ status: clearStatus ?? 'cleared' }),
    optIn: () => Promise.resolve({ status: 'enabled' }),
    restore: () => Promise.resolve({ status: 'restored' }),
    suspend: () => Promise.resolve(),
  };
}

/*** Create an in-memory credential-free account selector. */
function createSelectorStore(selector: { accountId: string | undefined }) {
  return {
    read: () => Promise.resolve({ data: selector.accountId, ok: true }),
    remove: () => {
      selector.accountId = undefined;
      return Promise.resolve({ ok: true });
    },
    write: (_key: string, accountId: string) => {
      selector.accountId = accountId;
      return Promise.resolve({ ok: true });
    },
  };
}

test('recomposes a fresh deferred adapter only after successful protected cleanup', async () => {
  const adapterContexts: Lifecycle[][] = [];
  const runtime = await loadProtectedSessionRuntime({
    adapterContexts,
    selector: { accountId: 'account-a' },
  });

  expect(await runtime.restoreProtectedSessionAsync()).toBe(true);
  expect(adapterContexts).toHaveLength(1);
  expect(adapterContexts[0]).toHaveLength(1);
  expect(await runtime.clearProtectedSessionAsync('sign_out')).toBe(true);
  expect(await runtime.optInProtectedSessionAsync()).toBe(true);
  expect(adapterContexts).toHaveLength(2);
  expect(adapterContexts[1]).toHaveLength(1);
});

test('keeps the bound context and fails the caller when protected cleanup fails', async () => {
  const adapterContexts: Lifecycle[][] = [];
  const runtime = await loadProtectedSessionRuntime({
    adapterContexts,
    clearStatus: 'failed',
    selector: { accountId: 'account-a' },
  });

  await runtime.restoreProtectedSessionAsync();
  expect(await runtime.clearProtectedSessionAsync('sign_out')).toBe(false);
  expect(await runtime.runtimeAuthPort.signIn({})).toMatchObject({ ok: false });
  expect(await runtime.runtimeAuthPort.signUp({})).toMatchObject({ ok: false });
  expect(adapterContexts).toHaveLength(1);
});

test('restores once at cold start and once after a background transition without overlapping prompts', async () => {
  const lifecycle = await loadProtectedSessionHook();
  lifecycle.mount();
  await Promise.resolve();
  lifecycle.emit('inactive');
  lifecycle.emit('active');
  expect(lifecycle.restoreCalls()).toBe(1);
  lifecycle.emit('background');
  lifecycle.emit('active');
  lifecycle.resolveNextRestore();
  await Bun.sleep(1);
  lifecycle.resolveNextRestore();
  await Bun.sleep(1);

  expect(lifecycle.restoreCalls()).toBe(2);
  expect(lifecycle.maximumConcurrentRestores()).toBe(1);
});

/*** Load the emitted lifecycle hook with a minimal deterministic hooks boundary. */
async function loadProtectedSessionHook() {
  const key = `protectedSessionHook${crypto.randomUUID()}`;
  const harness = createProtectedSessionHookHarness();
  Object.assign(globalThis, { [key]: harness.dependencies });
  const executable = new Bun.Transpiler({ loader: 'tsx', target: 'bun' }).transformSync(
    `const React = { createElement: () => null };\nconst { AppState, Platform, restoreProtectedSessionAsync, suspendProtectedSessionAsync, useEffect, useRef, useState } = globalThis[${JSON.stringify(key)}];\nconst notifyRuntimeAuthSessionChanged = () => {};\n${createProtectedSessionHostSource(true)}\nexport { useProtectedSessionLifecycle };`,
  );
  const imported: unknown = await import(createDataModuleUrl(executable));
  const module = readImportedModule(imported) as {
    readonly useProtectedSessionLifecycle: () => unknown;
  };
  return { ...harness, mount: module.useProtectedSessionLifecycle };
}

/*** Read Bun's direct or CommonJS-interoperable dynamic import result. */
function readImportedModule(imported: unknown): unknown {
  if (typeof imported !== 'object' || imported === null) return imported;
  const module = imported as { readonly default?: unknown };
  return module.default ?? module;
}

/*** Encode transformed emitted code as an ESM data module. */
function createDataModuleUrl(source: string): string {
  return `data:text/javascript;base64,${Buffer.from(source).toString('base64')}`;
}

/*** Create a hooks boundary that exposes AppState events and pending native prompts. */
function createProtectedSessionHookHarness() {
  const handlers: ((state: string) => void)[] = [];
  const refs: { current: unknown }[] = [];
  const pendingRestores: (() => void)[] = [];
  let restoreCalls = 0;
  let concurrentRestores = 0;
  let maximumConcurrentRestores = 0;
  return {
    dependencies: {
      AppState: {
        addEventListener: (_event: string, handler: (state: string) => void) => {
          handlers.push(handler);
          return { remove: () => undefined };
        },
      },
      Platform: { OS: 'web' },
      restoreProtectedSessionAsync: () => {
        restoreCalls += 1;
        concurrentRestores += 1;
        maximumConcurrentRestores = Math.max(maximumConcurrentRestores, concurrentRestores);
        return new Promise<boolean>((resolve) => {
          pendingRestores.push(() => {
            concurrentRestores -= 1;
            resolve(true);
          });
        });
      },
      suspendProtectedSessionAsync: () => Promise.resolve(),
      useEffect: (effect: () => void) => effect(),
      useRef: (value: unknown) => {
        const ref = refs[refs.length] ?? { current: value };
        refs.push(ref);
        return ref;
      },
      useState: (value: unknown) => [value, () => undefined],
    },
    emit: (state: string) => handlers[0]?.(state),
    maximumConcurrentRestores: () => maximumConcurrentRestores,
    resolveNextRestore: () => pendingRestores.shift()?.(),
    restoreCalls: () => restoreCalls,
  };
}
