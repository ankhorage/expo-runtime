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
export function createProtectedSessionHostSource(enabled: boolean): string {
  return enabled
    ? `/** Restore only through the selected account scope and expose native opt-in as a host-owned choice. */
function useProtectedSessionLifecycle() {
  const [protectedSessionEnabled, setProtectedSessionEnabled] = useState(false);
  const [protectedSessionError, setProtectedSessionError] = useState(false);
  useEffect(() => {
    const restore = async () => {
      const restored = await restoreProtectedSessionAsync();
      setProtectedSessionEnabled(restored);
    };
    void restore();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'background') void suspendProtectedSessionAsync();
      if (state === 'active') void restore();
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
}`
    : '';
}
