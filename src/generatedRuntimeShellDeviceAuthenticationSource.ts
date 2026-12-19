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
    ? `/** Restore only through the selected account scope and drop local access when the app backgrounds. */
function useProtectedSessionLifecycle() {
  useEffect(() => {
    void restoreProtectedSessionAsync();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state !== 'active') void suspendProtectedSessionAsync();
    });
    return () => subscription.remove();
  }, []);
}`
    : '';
}
