import type { AppManifest } from '@ankhorage/contracts';

/*** Identify the released standalone Auth adapter a generated client composes. */
export type GeneratedAuthProvider = 'cognito' | 'neon' | 'supabase';

/*** Resolve the generated client Auth provider from the one environment the application targets. */
export function resolveGeneratedAuthProvider(
  manifest: Pick<AppManifest, 'metadata'> & Partial<Pick<AppManifest, 'infra'>>,
  environment: string | undefined,
): GeneratedAuthProvider | undefined {
  if (environment === undefined) return undefined;
  const selectedEnvironment = Object.entries(manifest.infra?.environments ?? {}).find(
    ([name]) => name === environment,
  )?.[1];
  const provider = selectedEnvironment?.auth?.provider;
  return provider === 'cognito' || provider === 'neon' || provider === 'supabase'
    ? provider
    : undefined;
}
