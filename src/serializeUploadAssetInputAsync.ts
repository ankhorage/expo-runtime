import type { BindingValue } from '@ankhorage/contracts';

interface LocalUploadAsset {
  readonly kind: 'local';
  readonly uri: string;
  readonly contentType?: string | undefined;
  readonly fileName?: string | undefined;
}

interface UploadAssetSerializationOptions {
  readonly fetch?: typeof fetch | undefined;
  readonly maximumByteLength?: number | undefined;
  readonly readNativeBytes?: ((uri: string) => Promise<Uint8Array | null>) | undefined;
}

const MAXIMUM_UPLOAD_ASSET_BYTE_LENGTH = 2_000_000_000;

/*** Serialize local ZORA upload assets to the broker's declared base64 input while leaving all other input for server validation. */
export function serializeUploadAssetInputAsync(
  input: Readonly<Record<string, BindingValue>>,
  options?: UploadAssetSerializationOptions,
): Promise<Readonly<Record<string, BindingValue>> | undefined>;
export function serializeUploadAssetInputAsync(
  input: unknown,
  options?: UploadAssetSerializationOptions,
): Promise<unknown>;
export async function serializeUploadAssetInputAsync(
  input: unknown,
  options: UploadAssetSerializationOptions = {},
): Promise<unknown> {
  if (isLocalUploadAsset(input)) return await serializeLocalUploadAssetAsync(input, options);
  if (Array.isArray(input)) return await serializeUploadAssetArrayAsync(input, options);
  if (!isRecord(input)) return input;
  return await serializeUploadAssetRecordAsync(input, options);
}

/*** Serialize every value in one operation-input array without changing its order. */
async function serializeUploadAssetArrayAsync(
  input: readonly unknown[],
  options: UploadAssetSerializationOptions,
): Promise<readonly unknown[] | undefined> {
  const serialized = await Promise.all(
    input.map((entry) => serializeUploadAssetInputAsync(entry, options)),
  );
  return serialized.some((entry) => entry === undefined) ? undefined : serialized;
}

/*** Serialize every value in one JSON object without adding client-side validation or transport behavior. */
async function serializeUploadAssetRecordAsync(
  input: Readonly<Record<string, unknown>>,
  options: UploadAssetSerializationOptions,
): Promise<Readonly<Record<string, unknown>> | undefined> {
  const entries = await Promise.all(
    Object.entries(input).map(
      async ([key, value]) => [key, await serializeUploadAssetInputAsync(value, options)] as const,
    ),
  );
  return entries.some(([, value]) => value === undefined) ? undefined : Object.fromEntries(entries);
}

/*** Convert one bounded local upload asset to the existing authenticated broker payload shape. */
async function serializeLocalUploadAssetAsync(
  asset: LocalUploadAsset,
  options: UploadAssetSerializationOptions,
): Promise<Readonly<Record<string, string>> | undefined> {
  const bytes = await readLocalUploadAssetBytesAsync(asset.uri, options);
  if (bytes === undefined || bytes.byteLength > resolveMaximumByteLength(options)) return undefined;
  return {
    ...(asset.contentType === undefined ? {} : { contentType: asset.contentType }),
    ...(asset.fileName === undefined ? {} : { name: asset.fileName }),
    base64: encodeBase64(bytes),
  };
}

/*** Resolve the actual-byte ceiling before base64 encoding can increase an upload's memory footprint. */
function resolveMaximumByteLength(options: UploadAssetSerializationOptions): number {
  return options.maximumByteLength ?? MAXIMUM_UPLOAD_ASSET_BYTE_LENGTH;
}

/*** Read only a browser object URL or platform-local URI; remote and data URIs are never fetched. */
async function readLocalUploadAssetBytesAsync(
  uri: string,
  options: UploadAssetSerializationOptions,
): Promise<Uint8Array | undefined> {
  if (uri.startsWith('blob:')) return await readBrowserObjectUrlBytesAsync(uri, options.fetch);
  if (!isNativeLocalUri(uri)) return undefined;
  const readNativeBytes = options.readNativeBytes ?? readExpoLocalBytesAsync;
  return (await readNativeBytes(uri)) ?? undefined;
}

/*** Read a browser-created object URL through its in-memory Blob without treating arbitrary URLs as upload sources. */
async function readBrowserObjectUrlBytesAsync(
  uri: string,
  fetcher: typeof fetch | undefined,
): Promise<Uint8Array | undefined> {
  try {
    const response = await (fetcher ?? globalThis.fetch)(uri);
    return response.ok ? new Uint8Array(await response.arrayBuffer()) : undefined;
  } catch {
    return undefined;
  }
}

/*** Read a selected platform-local URI through Expo File's native byte API. */
async function readExpoLocalBytesAsync(uri: string): Promise<Uint8Array | null> {
  try {
    const { File } = await import('expo-file-system');
    return await new File(uri).bytes();
  } catch {
    return null;
  }
}

/*** Accept URI schemes Expo can resolve as local platform assets. */
function isNativeLocalUri(uri: string): boolean {
  return /^(?:assets-library|content|file|ph):/u.test(uri);
}

/*** Identify the one local UploadAsset variant this client boundary is allowed to resolve. */
function isLocalUploadAsset(value: unknown): value is LocalUploadAsset {
  return (
    isRecord(value) &&
    value.kind === 'local' &&
    typeof value.uri === 'string' &&
    (value.contentType === undefined || typeof value.contentType === 'string') &&
    (value.fileName === undefined || typeof value.fileName === 'string')
  );
}

/*** Identify JSON object input without accepting arrays as upload-asset records. */
function isRecord(value: unknown): value is Readonly<Record<string, unknown>> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/*** Encode upload bytes as standard base64 without relying on Node-only globals in generated Expo applications. */
function encodeBase64(bytes: Uint8Array): string {
  return globalThis.btoa(createBinaryString(bytes));
}

/*** Build a browser-compatible binary string in bounded chunks before native base64 encoding. */
function createBinaryString(bytes: Uint8Array): string {
  const chunkSize = 8_192;
  const chunks = Array.from({ length: Math.ceil(bytes.byteLength / chunkSize) }, (_, index) =>
    String.fromCharCode(...bytes.subarray(index * chunkSize, (index + 1) * chunkSize)),
  );
  return chunks.join('');
}
