import { EXPO_PLATFORM } from './platform';

/*** Resolve the package dependencies required by Runtime-generated screens and their provider shell. */
export function getGeneratedAppScreenSourceDependencies(): Readonly<Record<string, string>> {
  return {
    '@ankhorage/contracts': '^31.11.0',
    '@ankhorage/permissions': '^0.4.24',
    '@ankhorage/runtime': '^6.13.1',
    '@ankhorage/zora': '^36.10.9',
    'expo-image': EXPO_PLATFORM.packages.image.version,
    'expo-local-authentication': '~58.0.3',
  };
}
