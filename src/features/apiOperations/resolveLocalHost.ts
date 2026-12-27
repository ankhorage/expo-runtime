/*** Accept only an explicit root loopback HTTP host without credentials, a path, query, or fragment. */
export function resolveLocalHost(host: string | undefined): undefined | URL {
  try {
    const url = new URL(host ?? '');
    return url.protocol === 'http:' &&
      url.hostname === '127.0.0.1' &&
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
