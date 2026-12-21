import type { AppManifest } from '@ankhorage/contracts';

/*** Render selected ordinary Legend state persistence for the generated Runtime shell. */
export function createGeneratedRuntimeStatePersistenceSource(
  manifest: Pick<AppManifest, 'metadata'> & Partial<Pick<AppManifest, 'state'>>,
): string {
  return manifest.state?.persistence === undefined || manifest.state.persistence === false
    ? ''
    : GENERATED_RUNTIME_STATE_PERSISTENCE_SOURCE;
}

const GENERATED_RUNTIME_STATE_PERSISTENCE_SOURCE = `
type GeneratedRuntimeStatePersistenceStatus = 'failed' | 'hydrating' | 'ready' | 'unavailable';

/** Resolve the declared ordinary Store provider for selected application state. */
function createGeneratedRuntimeStateAdapter() {
  const persistence = manifest.state?.persistence;
  const reference = manifest.localStores?.consumers?.state;
  const store = reference === undefined ? undefined : manifest.localStores?.stores[reference.store];
  const provider = resolveGeneratedRuntimeStateStoreProvider(store?.providers);
  if (
    persistence === undefined ||
    persistence === false ||
    reference === undefined ||
    provider !== 'indexed-db'
  ) return undefined;
  return createLegendStateAdapter({
    persistence: {
      key: 'state',
      paths: persistence.paths,
      store: createIndexedDbStore({
        databaseName: manifest.metadata.slug,
        storeName: reference.store,
      }),
    },
  });
}
/** Read only the provider explicitly selected for the current platform. */
function resolveGeneratedRuntimeStateStoreProvider(
  providers: { readonly android?: { readonly provider: string }; readonly ios?: { readonly provider: string }; readonly web?: { readonly provider: string } } | undefined,
): string | undefined {
  return Platform.OS === 'android'
    ? providers?.android?.provider
    : Platform.OS === 'ios'
      ? providers?.ios?.provider
      : Platform.OS === 'web'
        ? providers?.web?.provider
        : undefined;
}
/** Create and hydrate the selected state adapter before any state-dependent content mounts. */
function useGeneratedRuntimeStateAdapter() {
  const stateAdapter = useMemo(createGeneratedRuntimeStateAdapter, []);
  const [statePersistenceStatus, setStatePersistenceStatus] = useState<GeneratedRuntimeStatePersistenceStatus>(
    stateAdapter === undefined ? 'unavailable' : 'hydrating',
  );
  useEffect(() => {
    if (stateAdapter?.persistence === undefined) return;
    const subscription = stateAdapter.persistence.subscribe((status) => {
      setStatePersistenceStatus(status.state === 'ready' ? 'ready' : 'failed');
    });
    void stateAdapter.persistence.hydrateAsync().then((result) => {
      if (!result.ok) setStatePersistenceStatus('failed');
    }).catch(() => setStatePersistenceStatus('failed'));
    return () => {
      void subscription.unsubscribe();
    };
  }, [stateAdapter]);
  return { stateAdapter, statePersistenceStatus };
}
/** Render explicit selected-state persistence progress and failure boundaries. */
function GeneratedRuntimeStatePersistenceBoundary({
  children,
  status,
}: {
  readonly children: ReactNode;
  readonly status: GeneratedRuntimeStatePersistenceStatus;
}) {
  if (status === 'ready') return children;
  const message =
    status === 'unavailable'
      ? 'Configured state persistence is unavailable on this platform.'
      : status === 'failed'
        ? 'Application state could not be restored.'
        : 'Restoring application state…';
  return (
    <View>
      <Text>{message}</Text>
    </View>
  );
}
`;
