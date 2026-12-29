/*** Substitute the configured extension declarations and hand the shared state to the executor hook. */
export function renderGeneratedRuntimeHostExtensions(
  source: string,
  extensions: {
    readonly applicationExecutorEnabled: boolean;
    readonly source: string;
  },
): string {
  const { applicationExecutorEnabled } = extensions;
  return source
    .replace('__HOST_EXTENSION_SOURCES__\n', () => extensions.source)
    .replace(
      '__EXECUTOR_STATE_PARAMETER__',
      applicationExecutorEnabled ? 'stateAdapter: StateAdapter | undefined' : '',
    )
    .replace('__EXECUTOR_STATE_ARGUMENT__', applicationExecutorEnabled ? 'stateAdapter' : '')
    .replace('__EXECUTOR_STATE_DEPENDENCY__', applicationExecutorEnabled ? ', stateAdapter' : '');
}
