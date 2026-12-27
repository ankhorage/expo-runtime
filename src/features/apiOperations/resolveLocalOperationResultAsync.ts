import { type DataOperationConfig, isSerializableValue } from '@ankhorage/contracts';
import type { RuntimeCapabilityExecutionResult } from '@ankhorage/runtime';
import { projectRuntimeOperationFailureDetail } from '@ankhorage/runtime/bindings';

import { readAuthenticatedMediaResponseAsync } from '../../uploadAsset';

/***
 * Resolve a local host response to serializable data, a host code declared by the operation or a declared failure detail.
 *
 * A failed response exposes only a code listed by the operation's `validationError` for HTTP 400 or by its
 * `conflictError` for HTTP 409, and the typed values Runtime projects for a matching `failureDetail` case.
 * The body, host message and credentials of a failed response are never forwarded.
 *
 * @security resolveLocalOperationResultAsync.test.ts#exposes only a host code declared for the response status
 * @security resolveLocalOperationFailureDetail.test.ts#forwards only the declared failure detail of a matching response
 */
export async function resolveLocalOperationResultAsync(
  operation: DataOperationConfig,
  response: Response,
  fallback: RuntimeCapabilityExecutionResult,
): Promise<RuntimeCapabilityExecutionResult> {
  if (!response.ok) return readDeclaredFailureAsync(operation, response, fallback);
  if (response.status === 204) return { data: null, diagnostics: [], ok: true };
  const data = await readAuthenticatedMediaResponseAsync(response);
  return isSerializableValue(data) ? { data, diagnostics: [], ok: true } : fallback;
}

/*** Read a failed response body once, and only when the operation declares a disclosure for its status. */
async function readDeclaredFailureAsync(
  operation: DataOperationConfig,
  response: Response,
  fallback: RuntimeCapabilityExecutionResult,
): Promise<RuntimeCapabilityExecutionResult> {
  const { status } = response;
  const declared =
    status === 400
      ? operation.validationError
      : status === 409
        ? operation.conflictError
        : undefined;
  const declaresDetail =
    operation.failureDetail?.cases.some((candidate) => candidate.status === status) === true;
  if (declared === undefined && !declaresDetail) return fallback;

  const body: unknown = await response.json().catch(() => undefined);
  const result = readDeclaredRejection(declared, body) ?? fallback;
  const failureDetail = projectRuntimeOperationFailureDetail({ body, operation, status });
  return result.ok || failureDetail === undefined ? result : { ...result, failureDetail };
}

/*** Accept a host code only as an exact entry of the allow-list the operation declares for that status. */
function readDeclaredRejection(
  declared: DataOperationConfig['validationError'],
  body: unknown,
): RuntimeCapabilityExecutionResult | undefined {
  if (declared === undefined) return undefined;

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
