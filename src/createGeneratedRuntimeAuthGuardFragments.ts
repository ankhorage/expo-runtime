import type { AppManifest } from '@ankhorage/contracts';
import { resolveAuthFlow } from '@ankhorage/contracts/auth';

import { collectNavigatorGuardIds } from './features/navigation/collectNavigatorGuardIds';

export interface GeneratedRuntimeAuthGuardFragments {
  readonly children: string;
  readonly hook: string;
}

/***
 * Render the shell fragments that keep route guards current. Only a guarded Navigator holds its
 * content until the first session check and leaves the sign-in route once a session exists.
 */
export function createGeneratedRuntimeAuthGuardFragments(
  manifest: Partial<Pick<AppManifest, 'infra' | 'navigator'>>,
  authEnabled: boolean,
  environment: string | undefined,
): GeneratedRuntimeAuthGuardFragments {
  if (!authEnabled) return { children: '{children}', hook: 'const guardRevision = 0;' };
  if (
    manifest.navigator === undefined ||
    collectNavigatorGuardIds(manifest.navigator).length === 0
  ) {
    return {
      children: '{children}',
      hook: 'const { revision: guardRevision } = useRuntimeAuthGuard();',
    };
  }
  const flow = resolveAuthFlow(
    Object.entries(manifest.infra?.environments ?? {}).find(([name]) => name === environment)?.[1]
      .auth?.flow,
  );
  const paths = [flow.signInRoute, flow.postSignInRoute]
    .map((route) => JSON.stringify(route.startsWith('/') ? route : `/${route}`))
    .join(', ');
  return {
    children: '{guardPending ? null : children}',
    hook: `const { pending: guardPending, revision: guardRevision } = useRuntimeAuthGuard(${paths});`,
  };
}
