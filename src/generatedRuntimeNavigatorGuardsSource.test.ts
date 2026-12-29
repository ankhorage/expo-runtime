import { expect, test } from 'bun:test';

import { createGeneratedRuntimeNavigatorGuardsSource } from './generatedRuntimeNavigatorGuardsSource';

test('generated guard stays closed until a session resolves and closes on sign-out', async () => {
  const key = `routeGuard${crypto.randomUUID()}`;
  const session = { current: null as null | { accessToken: string } };
  Object.assign(globalThis, {
    [key]: { getSession: () => Promise.resolve({ data: session.current, ok: true }) },
  });
  const source = createGeneratedRuntimeNavigatorGuardsSource(true)
    .replace(/^import .*;$/gmu, '')
    .replace(
      'const listeners =',
      `const runtimeAuthPort = globalThis[${JSON.stringify(key)}];\nconst listeners =`,
    );
  const executable = new Bun.Transpiler({ loader: 'ts', target: 'bun' }).transformSync(source);
  const imported: unknown = await import(`data:text/javascript;base64,${btoa(executable)}`);
  if (
    typeof imported !== 'object' ||
    imported === null ||
    !('isAuthenticatedRoute' in imported) ||
    typeof imported.isAuthenticatedRoute !== 'function' ||
    !('notifyRuntimeAuthSessionChanged' in imported) ||
    typeof imported.notifyRuntimeAuthSessionChanged !== 'function'
  )
    throw new Error('Generated guard exports are unavailable.');
  const guard = imported as {
    isAuthenticatedRoute: () => boolean;
    notifyRuntimeAuthSessionChanged: () => void;
  };

  expect(guard.isAuthenticatedRoute()).toBe(false);
  session.current = { accessToken: 'private-token' };
  guard.notifyRuntimeAuthSessionChanged();
  expect(guard.isAuthenticatedRoute()).toBe(false);
  await Promise.resolve();
  expect(guard.isAuthenticatedRoute()).toBe(true);
  session.current = null;
  guard.notifyRuntimeAuthSessionChanged();
  expect(guard.isAuthenticatedRoute()).toBe(false);
});
