/*** Render the host-owned locked presentation only for apps that selected native device authentication. */
export function createDeviceAuthenticationHostSource(enabled: boolean): string {
  return enabled
    ? `/** Keep sensitive application content unmounted until the explicit retry completes. */
function renderGeneratedRuntimeLockedContent({
  unlockAsync,
}: ExpoDeviceAuthenticationLockedContentProps) {
  return (
    <View accessibilityRole="alert">
      <Text>This app is locked.</Text>
      <Pressable accessibilityRole="button" onPress={() => void unlockAsync()}>
        <Text>Unlock</Text>
      </Pressable>
    </View>
  );
}`
    : '';
}

/*** Render lifecycle cleanup only in native Supabase protected-session hosts. */
export function createProtectedSessionHostSource(
  enabled: boolean,
  restartsInvalidations = false,
): string {
  if (!enabled) return '';
  if (!restartsInvalidations) return PROTECTED_SESSION_HOST_SOURCE;
  // Restore, suspend, and opt-out change which session an open invalidation stream belongs to.
  const restart = 'runtimeOperationInvalidationSource.restart';
  return PROTECTED_SESSION_HOST_SOURCE.replace(
    'const next = lifecycleChainRef.current.then(operation, operation);',
    `const next = lifecycleChainRef.current.then(operation, operation);\n      void next.then(${restart}, ${restart});`,
  ).replace(
    'const disabled = await optOutProtectedSessionAsync();',
    `const disabled = await optOutProtectedSessionAsync();\n    ${restart}();`,
  );
}

const PROTECTED_SESSION_HOST_SOURCE = `/** Restore only through the selected account scope and expose native opt-in as a host-owned choice. */
function useProtectedSessionLifecycle() {
  const [protectedSessionEnabled, setProtectedSessionEnabled] = useState(false);
  const [protectedSessionError, setProtectedSessionError] = useState(false);
  const lifecycleChainRef = useRef(Promise.resolve());
  const transitionGenerationRef = useRef(0);
  const wasBackgroundedRef = useRef(false);
  useEffect(() => {
    const enqueueLifecycleAsync = (operation: () => Promise<void>) => {
      const next = lifecycleChainRef.current.then(operation, operation);
      lifecycleChainRef.current = next.then(
        () => undefined,
        () => undefined,
      );
      return next;
    };
    const restoreAsync = () => {
      const generation = transitionGenerationRef.current;
      return enqueueLifecycleAsync(async () => {
        if (generation !== transitionGenerationRef.current) return;
        const restored = await restoreProtectedSessionAsync();
        if (generation !== transitionGenerationRef.current) return;
        setProtectedSessionEnabled(restored);
        notifyRuntimeAuthSessionChanged();
      });
    };
    void restoreAsync();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'background') {
        transitionGenerationRef.current += 1;
        wasBackgroundedRef.current = true;
        void enqueueLifecycleAsync(suspendProtectedSessionAsync).then(notifyRuntimeAuthSessionChanged);
      }
      if (state === 'active' && wasBackgroundedRef.current) {
        wasBackgroundedRef.current = false;
        void restoreAsync();
      }
    });
    return () => subscription.remove();
  }, []);
  if (Platform.OS === 'web') return null;
  const enableProtectedSessionAsync = async () => {
    const enabled = await optInProtectedSessionAsync();
    setProtectedSessionEnabled(enabled);
    setProtectedSessionError(!enabled);
  };
  const disableProtectedSessionAsync = async () => {
    const disabled = await optOutProtectedSessionAsync();
    setProtectedSessionEnabled(!disabled);
    notifyRuntimeAuthSessionChanged();
    setProtectedSessionError(!disabled);
  };
  return (
    <View>
      {protectedSessionError ? <Text>Protected session is unavailable.</Text> : null}
      <Pressable
        accessibilityRole="button"
        onPress={() => void (protectedSessionEnabled ? disableProtectedSessionAsync() : enableProtectedSessionAsync())}
      >
        <Text>{protectedSessionEnabled ? 'Disable protected session' : 'Enable protected session'}</Text>
      </Pressable>
    </View>
  );
}`;
