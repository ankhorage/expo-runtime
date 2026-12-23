import { type DataOperationConfig, isSerializableValue } from '@ankhorage/contracts';
import type { RuntimeCapabilityExecutionResult } from '@ankhorage/runtime';

import { readAuthenticatedMediaResponseAsync } from '../../uploadAsset';

/***
 * Resolve a local host response to serializable data or a host code declared by the operation.
 *
 * @security A failed response exposes only an `error.code` enumerated by the declared HTTP 400 response.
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

/*** Accept a host validation code only when the declared HTTP 400 response enumerates it. */
async function readDeclaredFailureAsync(
  operation: DataOperationConfig,
  response: Response,
): Promise<RuntimeCapabilityExecutionResult | undefined> {
  if (response.status !== 400 || Number(operation.response?.status) !== 400) return undefined;
  const declaredCodes = operation.response?.schema?.properties?.error?.properties?.code?.enum;
  if (declaredCodes === undefined) return undefined;

  const code = readErrorCode(await response.json().catch(() => undefined));
  if (code === undefined || !declaredCodes.includes(code)) return undefined;

  return {
    diagnostics: [{ code, message: 'The API operation was rejected.', severity: 'error' }],
    ok: false,
  };
}

/*** Read only an identifier-shaped `error.code` from an untrusted response body. */
function readErrorCode(body: unknown): string | undefined {
  if (typeof body !== 'object' || body === null || !('error' in body)) return undefined;
  const { error } = body;
  if (typeof error !== 'object' || error === null || !('code' in error)) return undefined;
  const { code } = error;
  return typeof code === 'string' && /^[a-z][a-z0-9_]{0,63}$/u.test(code) ? code : undefined;
}
