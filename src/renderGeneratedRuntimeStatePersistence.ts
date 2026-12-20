/*** Substitute selected state persistence wiring while leaving ordinary in-memory generated shells unchanged. */
export function renderGeneratedRuntimeStatePersistence(
  source: string,
  statePersistenceEnabled: boolean,
  statePersistenceSource: string,
): string {
  return source
    .replace(
      '__STATE_PERSISTENCE_SOURCE__\n',
      statePersistenceEnabled ? `${statePersistenceSource.trimEnd()}\n` : '',
    )
    .replace(
      '__STATE_CONFIG_DECLARATION__',
      statePersistenceEnabled
        ? '  const { stateAdapter, statePersistenceStatus } = useGeneratedRuntimeStateAdapter();'
        : '  const stateAdapter = useMemo(createRuntimeMemoryStateAdapter, []);',
    )
    .replace(
      '__STATE_CONFIG_RETURN__',
      statePersistenceEnabled
        ? 'executeCapability, routeContext, stateAdapter, statePersistenceStatus'
        : 'executeCapability, routeContext, stateAdapter',
    )
    .replace(
      '__STATE_STATUS_DESTRUCTURE__',
      statePersistenceEnabled ? ', statePersistenceStatus' : '',
    )
    .replace(
      '__STATE_DEPENDENT_CONTENT_START__\n',
      statePersistenceEnabled
        ? '        <GeneratedRuntimeStatePersistenceBoundary status={statePersistenceStatus}>\n'
        : '',
    )
    .replace(
      '__STATE_DEPENDENT_CONTENT_END__\n',
      statePersistenceEnabled ? '        </GeneratedRuntimeStatePersistenceBoundary>\n' : '',
    );
}
