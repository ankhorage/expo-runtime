/*** Decode JSON operation responses or expose authenticated media through a token-free browser or native file URL. */
export async function readAuthenticatedMediaResponseAsync(response: Response): Promise<unknown> {
  if (isJsonResponse(response)) return await response.json();
  const fileName = readContentDispositionFileName(response.headers.get('content-disposition'));
  const blob = await response.blob();
  const url = createBrowserObjectUrl(blob) ?? (await createNativeFileUrlAsync(blob, fileName));
  return url === undefined ? undefined : { ...(fileName === undefined ? {} : { fileName }), url };
}

/*** Identify JSON responses before selecting the browser Blob rendering path. */
function isJsonResponse(response: Response): boolean {
  const contentType = response.headers.get('content-type')?.toLowerCase() ?? '';
  return contentType.includes('application/json') || contentType.includes('+json');
}

/*** Create a browser-local media URL without disclosing an authenticated request credential in the URL. */
function createBrowserObjectUrl(blob: Blob): string | undefined {
  const url = globalThis.URL;
  return typeof url.createObjectURL === 'function' ? url.createObjectURL(blob) : undefined;
}

/*** Persist authenticated response bytes with Expo's native file API when browser object URLs are unavailable. */
async function createNativeFileUrlAsync(
  blob: Blob,
  fileName: string | undefined,
): Promise<string | undefined> {
  try {
    const { File, Paths } = await import('expo-file-system');
    const file = new File(Paths.cache, createNativeFileName(fileName));
    await file.write(new Uint8Array(await blob.arrayBuffer()));
    return file.uri;
  } catch {
    return undefined;
  }
}

/*** Allocate a cache filename without allowing a response header to select a path outside the Expo cache. */
function createNativeFileName(fileName: string | undefined): string {
  return fileName ?? `download-${createNativeFileIdentifier()}`;
}

/*** Create a cache identifier without requiring a platform-specific random API. */
function createNativeFileIdentifier(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

/*** Read one safe filename from a standard Content-Disposition attachment header. */
function readContentDispositionFileName(header: null | string): string | undefined {
  if (header === null) return undefined;
  const parameters = readContentDispositionParameters(header);
  return sanitizeFileName(
    readExtendedFileName(parameters.get('filename*')) ?? parameters.get('filename'),
  );
}

/*** Parse disposition parameters while preserving quoted values that contain delimiter characters. */
function readContentDispositionParameters(header: string): ReadonlyMap<string, string> {
  const parameters = new Map<string, string>();
  const entries =
    header.match(/(?:^|;)\s*([^=;\s]+)\s*=\s*(?:"((?:[^"\\]|\\.)*)"|([^;]*))/gu) ?? [];
  for (const entry of entries) {
    const match = /(?:^|;)\s*([^=;\s]+)\s*=\s*(?:"((?:[^"\\]|\\.)*)"|([^;]*))/u.exec(entry);
    const name = match?.[1]?.toLowerCase();
    const value = match?.[2]?.replace(/\\(.)/gu, '$1') ?? match?.[3]?.trim();
    if (name !== undefined && value !== undefined && !parameters.has(name)) {
      parameters.set(name, value);
    }
  }
  return parameters;
}

/*** Decode the UTF-8 RFC 5987 filename form while rejecting malformed percent encodings and other charsets. */
function readExtendedFileName(value: string | undefined): string | undefined {
  if (value === undefined) return undefined;
  const match = /^utf-8''(.+)$/iu.exec(value);
  if (match?.[1] === undefined) return undefined;
  try {
    return decodeURIComponent(match[1]);
  } catch {
    return undefined;
  }
}

/*** Accept only one non-empty filename, never a path, URL, control-containing value, or reserved filename. */
function sanitizeFileName(value: string | undefined): string | undefined {
  if (
    value === undefined ||
    value.length > 255 ||
    value === '.' ||
    value === '..' ||
    /[\p{Cc}\\/:<>"|?*]/u.test(value)
  ) {
    return undefined;
  }
  const fileName = value.trim();
  return fileName.length === 0 || fileName === '.' || fileName === '..' ? undefined : fileName;
}
