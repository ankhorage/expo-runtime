/*** Emit a fail-closed route guard and a shell subscription for session transitions. */
export function createGeneratedRuntimeNavigatorGuardsSource(authEnabled: boolean): string {
  return `import { usePathname, useRouter, type Href } from 'expo-router';
import { useEffect, useSyncExternalStore } from 'react';
${authEnabled ? "import { runtimeAuthPort } from './runtimeAuth';" : ''}

const listeners = new Set<() => void>();
let authenticated = false;
let sessionChecked = false;
let revision = 0;
let generation = 0;

const subscribe = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; };
const getRevision = () => revision;
const isSessionChecked = () => sessionChecked;
const publish = () => { revision += 1; for (const listener of listeners) listener(); };

/** Recheck the current session after a declared Auth or protected-session transition. */
export function notifyRuntimeAuthSessionChanged(): void {
  const current = ++generation;
  authenticated = false;
  publish();
  ${
    authEnabled
      ? `void runtimeAuthPort.getSession().then(
    (result) => {
      if (current !== generation) return;
      sessionChecked = true;
      authenticated = result.ok && result.data !== null && result.data !== undefined;
      publish();
    },
    () => { if (current !== generation) return; sessionChecked = true; publish(); },
  );`
      : ''
  }
}

${GENERATED_AUTH_GUARD_HOOK_SOURCE}
/** Guard calls must be plain functions because Navigator may short-circuit conjunctions. */
export function isAuthenticatedRoute(): boolean {
  return authenticated;
}
`;
}

const GENERATED_AUTH_GUARD_HOOK_SOURCE = `/**
 * Subscribe the shell to session revisions and restore the cold session. A guarded application passes
 * its sign-in routes: its content stays pending until the first session check, so a requested route is
 * not lost, and a signed-in caller leaves the sign-in route.
 */
export function useRuntimeAuthGuard(signInPath?: string, postSignInPath?: Href) {
  const revision = useSyncExternalStore(subscribe, getRevision, getRevision);
  const checked = useSyncExternalStore(subscribe, isSessionChecked, isSessionChecked);
  const signedIn = useSyncExternalStore(subscribe, isAuthenticatedRoute, isAuthenticatedRoute);
  const pathname = usePathname();
  const router = useRouter();
  useEffect(() => { notifyRuntimeAuthSessionChanged(); }, []);
  useEffect(() => {
    if (signedIn && pathname === signInPath && postSignInPath !== undefined) router.replace(postSignInPath);
  }, [signedIn, pathname, router, signInPath, postSignInPath]);
  return { pending: signInPath !== undefined && !checked, revision };
}
`;
