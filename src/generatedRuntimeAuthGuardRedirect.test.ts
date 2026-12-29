import { expect, test } from 'bun:test';

import { createGeneratedRuntimeNavigatorGuardsSource } from './generatedRuntimeNavigatorGuardsSource';

interface GeneratedGuardModule {
  readonly useRuntimeAuthGuard: (
    signInPath?: string,
    postSignInPath?: string,
  ) => { readonly pending: boolean };
}

/*** Execute the generated module with React and Expo Router reduced to synchronous calls. */
async function importGuardModuleAsync(pathname: string, replaced: string[]) {
  const key = `guardHost${crypto.randomUUID().replaceAll('-', '')}`;
  Object.assign(globalThis, {
    [key]: {
      runtimeAuthPort: {
        getSession: () => Promise.resolve({ data: { accessToken: 'token' }, ok: true }),
      },
      useEffect: (effect: () => void) => effect(),
      usePathname: () => pathname,
      useRouter: () => ({ replace: (href: string) => replaced.push(href) }),
      useSyncExternalStore: (_subscribe: unknown, read: () => unknown) => read(),
    },
  });
  const source = createGeneratedRuntimeNavigatorGuardsSource(true)
    .replace(/^import .*;$/gmu, '')
    .replace(
      'const listeners =',
      `const { runtimeAuthPort, useEffect, usePathname, useRouter, useSyncExternalStore } = globalThis.${key};\nconst listeners =`,
    );
  const executable = new Bun.Transpiler({ loader: 'ts', target: 'bun' }).transformSync(source);
  return (await import(`data:text/javascript;base64,${btoa(executable)}`)) as GeneratedGuardModule;
}

test('content stays pending until the first session check, then leaves the sign-in route', async () => {
  const replaced: string[] = [];
  const guard = await importGuardModuleAsync('/sign-in', replaced);

  expect(guard.useRuntimeAuthGuard('/sign-in', '/').pending).toBe(true);
  expect(replaced).toEqual([]);
  await Promise.resolve();
  expect(guard.useRuntimeAuthGuard('/sign-in', '/').pending).toBe(false);
  expect(replaced).toEqual(['/']);
});
