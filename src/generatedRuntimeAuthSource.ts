import type { GeneratedAuthProvider } from './generatedAuthProvider';

/*** Render the public Auth adapter only for the provider a manifest explicitly configures. */
export function createGeneratedRuntimeAuthSource(authProvider: GeneratedAuthProvider): string {
  return authProvider === 'neon'
    ? createNeonRuntimeAuthSource()
    : createSupabaseRuntimeAuthSource();
}

/*** Render the Supabase Auth adapter that supplies the broker bearer session. */
function createSupabaseRuntimeAuthSource(): string {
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
`;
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
