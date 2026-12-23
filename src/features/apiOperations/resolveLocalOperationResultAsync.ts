import { type DataOperationConfig, isSerializableValue } from '@ankhorage/contracts';
import type { RuntimeCapabilityExecutionResult } from '@ankhorage/runtime';

import { readAuthenticatedMediaResponseAsync } from '../../uploadAsset';

/***
 * Resolve a local host response to serializable data or a host code declared by the operation.
 *
 * A failed response exposes only a code listed by the operation's `validationError`, and only for HTTP 400.
 * The body, host message and credentials of a failed response are never forwarded.
 *
 * @security resolveLocalOperationResultAsync.test.ts#exposes only a declared host code of an HTTP 400 response
 */
export async function resolveLocalOperationResultAsync(
  operation: DataOperationConfig,
  response: Response,
  fallback: RuntimeCapabilityExecutionResult,
): Promise<RuntimeCapabilityExecutionResult> {
  if (!response.ok) return (await readDeclaredFailureAsync(operation, response)) ?? fallback;
  if (response.status === 204) return { data: null, diagnostics: [], ok: true };
  const data = await readAuthenticatedMediaResponseAsync(response);
  return isSerializableValue(data) ? { data, diagnostics: [], ok: true } : fallback;
}

/*** Accept a host validation code only for HTTP 400 and an exact entry of the operation's allow-list. */
async function readDeclaredFailureAsync(
  operation: DataOperationConfig,
  response: Response,
): Promise<RuntimeCapabilityExecutionResult | undefined> {
  const declared = operation.validationError;
  if (response.status !== 400 || declared === undefined) return undefined;

  const body: unknown = await response.json().catch(() => undefined);
  const value = readOwnPath(body, declared.codePath);
  const code = declared.codes.find((candidate) => candidate === value);
  if (code === undefined || !/^[a-z][a-z0-9_]{0,63}$/u.test(code)) return undefined;

  return {
    diagnostics: [{ code, message: 'The API operation was rejected.', severity: 'error' }],
    ok: false,
  };
}

/*** Follow a dot-separated chain of own properties through an untrusted parsed response body. */
function readOwnPath(body: unknown, path: string): unknown {
  return path
    .split('.')
    .reduce<unknown>(
      (value, key) =>
        typeof value === 'object' && value !== null
          ? Object.getOwnPropertyDescriptor(value, key)?.value
          : undefined,
      body,
    );
}
