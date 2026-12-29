import type { AuthPort } from '@ankhorage/auth';
import type { RuntimeCapabilityExecutor } from '@ankhorage/runtime';

export interface CreateExpoRuntimeAuthCapabilityExecutorOptions {
  readonly fallback: RuntimeCapabilityExecutor;
  readonly authPort?: Pick<AuthPort, 'getSession' | 'signIn' | 'signOut'> &
    Partial<Pick<AuthPort, 'signUp'>>;
  readonly clearProtectedSessionAsync?: (reason: 'sign_out') => Promise<boolean>;
}

/*** Execute declarative Auth through the selected target's Auth port and expose only authentication status. */
export function createExpoRuntimeAuthCapabilityExecutor(
  options: CreateExpoRuntimeAuthCapabilityExecutorOptions,
): RuntimeCapabilityExecutor {
  const { authPort, fallback, clearProtectedSessionAsync } = options;
  return async (args) => {
    if (args.capability === 'auth.signIn') return executeSignInAsync(authPort, args.input);
    if (args.capability === 'auth.signUp') return executeSignUpAsync(authPort, args.input);
    if (args.capability === 'auth.signOut')
      return executeSignOutAsync(authPort, clearProtectedSessionAsync);
    return fallback(args);
  };
}

/*** Register through the configured Auth port and report whether signup established a session. */
async function executeSignUpAsync(
  authPort: CreateExpoRuntimeAuthCapabilityExecutorOptions['authPort'],
  rawInput: unknown,
) {
  if (!authPort?.signUp)
    return createAuthFailure('missing-auth-config', 'Authentication is unavailable.');
  const input = readSignUpInput(rawInput);
  if (!input) return createAuthFailure('adapter-error', 'Enter your credentials to sign up.');
  const result = await authPort.signUp(input).catch(() => undefined);
  return result?.ok
    ? {
        data: { authenticated: result.data !== undefined && 'accessToken' in result.data },
        ok: true as const,
      }
    : createPortFailure(result, 'Sign-up failed.');
}

/*** Sign in through the configured Auth port without returning its session. */
async function executeSignInAsync(
  authPort: CreateExpoRuntimeAuthCapabilityExecutorOptions['authPort'],
  rawInput: unknown,
) {
  if (!authPort) return createAuthFailure('missing-auth-config', 'Authentication is unavailable.');
  const input = readSignInInput(rawInput);
  if (!input) return createAuthFailure('adapter-error', 'Enter your credentials to sign in.');
  const result = await authPort.signIn(input).catch(() => undefined);
  return result?.ok
    ? { data: { authenticated: true }, ok: true as const }
    : createPortFailure(result, 'Sign-in failed.');
}

/*** Sign out and clear a protected session when the selected provider uses one. */
async function executeSignOutAsync(
  authPort: CreateExpoRuntimeAuthCapabilityExecutorOptions['authPort'],
  clearProtectedSessionAsync: CreateExpoRuntimeAuthCapabilityExecutorOptions['clearProtectedSessionAsync'],
) {
  if (!authPort) return createAuthFailure('missing-auth-config', 'Authentication is unavailable.');
  const result = await authPort.signOut().catch(() => undefined);
  const cleared = clearProtectedSessionAsync
    ? await clearProtectedSessionAsync('sign_out').catch(() => false)
    : true;
  return result?.ok && cleared
    ? { data: { authenticated: false }, ok: true as const }
    : createPortFailure(result, 'Sign-out failed.');
}

/*** Preserve the missing-configuration code while hiding provider error details. */
function createPortFailure(
  result: undefined | { readonly ok: boolean; readonly error?: { readonly code: string } },
  fallbackMessage: string,
) {
  return result?.error?.code === 'missing-auth-config'
    ? createAuthFailure('missing-auth-config', 'Authentication is unavailable.')
    : createAuthFailure('adapter-error', fallbackMessage);
}

/*** Read only the credential fields accepted by a declarative sign-in binding. */
function readSignInInput(input: unknown) {
  const record =
    typeof input === 'object' && input !== null ? (input as Record<string, unknown>) : {};
  const identifier = readAuthIdentifier(record.identifier);
  const password = typeof record.password === 'string' ? record.password : '';
  return identifier !== undefined && password ? { identifier, password } : undefined;
}

/*** Accept only the portable identifier variants used by AuthPort. */
function readAuthIdentifier(rawIdentifier: unknown) {
  const identifier =
    typeof rawIdentifier === 'object' && rawIdentifier !== null
      ? (rawIdentifier as Record<string, unknown>)
      : {};
  const { kind } = identifier;
  const value = typeof identifier.value === 'string' ? identifier.value.trim() : '';
  return (kind === 'email' || kind === 'phone' || kind === 'username') && value
    ? ({ kind, value } as const)
    : undefined;
}

/*** Read only canonical signup fields without forwarding arbitrary action input. */
function readSignUpInput(input: unknown) {
  const record =
    typeof input === 'object' && input !== null ? (input as Record<string, unknown>) : {};
  const identifier = readAuthIdentifier(record.identifier);
  if (identifier === undefined) return undefined;
  return {
    identifier,
    ...(typeof record.password === 'string' && record.password.length > 0
      ? { password: record.password }
      : {}),
    ...(typeof record.redirectTo === 'string' ? { redirectTo: record.redirectTo } : {}),
    ...(typeof record.metadata === 'object' &&
    record.metadata !== null &&
    !Array.isArray(record.metadata)
      ? { metadata: record.metadata as Record<string, unknown> }
      : {}),
    ...(typeof record.profile === 'object' &&
    record.profile !== null &&
    !Array.isArray(record.profile)
      ? { profile: record.profile as Record<string, unknown> }
      : {}),
  };
}

/*** Return a diagnostic without leaking credentials or provider errors. */
function createAuthFailure(code: 'adapter-error' | 'missing-auth-config', message: string) {
  return { diagnostics: [{ code, message, severity: 'error' as const }], ok: false as const };
}
