/*** Decode JSON operation responses or expose authenticated browser media as a token-free object URL. */
export async function readAuthenticatedMediaResponseAsync(response: Response): Promise<unknown> {
  if (isJsonResponse(response)) return await response.json();
  const objectUrl = createBrowserObjectUrl(await response.blob());
  return objectUrl === undefined ? undefined : { url: objectUrl };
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
