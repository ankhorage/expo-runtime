import type { AppManifest } from '@ankhorage/contracts';

/*** Identify the released standalone Auth adapter a generated client composes. */
export type GeneratedAuthProvider = 'neon' | 'supabase';

/*** Resolve the generated client Auth provider; Neon wins whenever any environment selects it. */
export function resolveGeneratedAuthProvider(
  manifest: Pick<AppManifest, 'metadata'> & Partial<Pick<AppManifest, 'infra'>>,
): GeneratedAuthProvider | undefined {
  const providers = Object.values(manifest.infra?.environments ?? {}).map(
    (environment) => environment.auth?.provider,
  );
  if (providers.includes('neon')) return 'neon';
  return providers.includes('supabase') ? 'supabase' : undefined;
}
