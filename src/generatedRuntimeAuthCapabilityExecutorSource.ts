/** Declarative Auth execution: only the port result's success is exposed, never the session or its tokens. */
export const AUTH_CAPABILITY_EXECUTOR_SOURCE = `/** Read the identifier kind and value plus the secret a declarative auth.signIn binding supplies. */
function readSignInInput(input: unknown) {
  const record =
    typeof input === 'object' && input !== null ? (input as Record<string, unknown>) : {};
  const identifier =
    typeof record.identifier === 'object' && record.identifier !== null
      ? (record.identifier as Record<string, unknown>)
      : {};
  const { kind } = identifier;
  const value = typeof identifier.value === 'string' ? identifier.value.trim() : '';
  const password = typeof record.password === 'string' ? record.password : '';
  return (kind === 'email' || kind === 'phone' || kind === 'username') &&
    value.length > 0 &&
    password.length > 0
    ? ({ identifier: { kind, value }, password } as const)
    : undefined;
}

/** Report a failed Auth capability without disclosing provider details. */
function createAuthFailure(message: string) {
  return {
    diagnostics: [{ code: 'adapter-error', message, severity: 'error' }],
    ok: false,
  } as const;
}

/** Execute auth.signIn and auth.signOut through the configured Auth port; defer api.* and fail closed otherwise. */
function createAuthRuntimeCapabilityExecutor(
  apiCapabilityExecutor: RuntimeCapabilityExecutor,
): RuntimeCapabilityExecutor {
  return async (args) => {
    if (args.capability === 'auth.signIn') {
      const input = readSignInInput(args.input);
      if (input === undefined) return createAuthFailure('Enter your credentials to sign in.');
      const result = await runtimeAuthPort.signIn(input).catch(() => undefined);
      return result?.ok
        ? { data: { authenticated: true }, ok: true }
        : createAuthFailure('Sign-in failed.');
    }
    if (args.capability === 'auth.signOut') {
      const result = await runtimeAuthPort.signOut().catch(() => undefined);
      return result?.ok
        ? { data: { authenticated: false }, ok: true }
        : createAuthFailure('Sign-out failed.');
    }
    if (args.capability.startsWith('api.')) return apiCapabilityExecutor(args);
    return {
      diagnostics: [
        {
          code: 'missing-operation',
          message: "Capability '" + args.capability + "' has no configured executor.",
          severity: 'error',
        },
      ],
      ok: false,
    };
  };
}
`;
