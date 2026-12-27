/*** Accept only a credential-free root HTTP(S) URL as the configured authenticated operation host. */
export function resolveAuthenticatedInternalHost(host: string | undefined): undefined | URL {
  try {
    const url = new URL(host ?? '');
    return (url.protocol === 'http:' || url.protocol === 'https:') &&
      url.pathname === '/' &&
      url.search === '' &&
      url.hash === '' &&
      url.username === '' &&
      url.password === ''
      ? url
      : undefined;
  } catch {
    return undefined;
  }
}
