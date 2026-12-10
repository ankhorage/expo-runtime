import { EXPO_PLATFORM } from '../../src/platform';

/*** Project the runtime packages shared by the existing Expo application fixtures. */
export function getExpoFixtureRuntimeDependencies(): Record<string, string> {
  return Object.fromEntries(
    [
      EXPO_PLATFORM.packages.metroRuntime,
      EXPO_PLATFORM.navigation.safeArea,
      ...Object.values(EXPO_PLATFORM.runtime),
    ].map(({ name, version }) => [name, version]),
  );
}
