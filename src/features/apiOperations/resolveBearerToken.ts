/*** Accept one explicit whitespace-free bearer token or no credential. */
export function resolveBearerToken(token: string | undefined): string | undefined {
  return token === undefined || /^\S+$/u.test(token) ? token : undefined;
}
