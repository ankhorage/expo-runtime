/*** Emit a fail-closed route guard and a shell subscription for session transitions. */
export function createGeneratedRuntimeNavigatorGuardsSource(authEnabled: boolean): string {
  return `import { useEffect, useSyncExternalStore } from 'react';
${authEnabled ? "import { runtimeAuthPort } from './runtimeAuth';" : ''}

const listeners = new Set<() => void>();
let authenticated = false;
let revision = 0;
let generation = 0;

const subscribe = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; };
const getRevision = () => revision;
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
      authenticated = result.ok && result.data !== null && result.data !== undefined;
      publish();
    },
    () => { if (current === generation) publish(); },
  );`
      : ''
  }
}

/** Subscribe the shell to session revisions and restore the cold session. */
export function useRuntimeAuthGuardRevision(): number {
  const current = useSyncExternalStore(subscribe, getRevision, getRevision);
  useEffect(() => { notifyRuntimeAuthSessionChanged(); }, []);
  return current;
}

/** Guard calls must be plain functions because Navigator may short-circuit conjunctions. */
export function isAuthenticatedRoute(): boolean {
  return authenticated;
}
`;
}
