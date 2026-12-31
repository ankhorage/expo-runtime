import { EXPO_PLATFORM } from './platform';

/*** Resolve the package dependencies required by Runtime-generated screens and their provider shell. */
export function getGeneratedAppScreenSourceDependencies(): Readonly<Record<string, string>> {
  return {
    '@ankhorage/contracts': '^31.17.1',
    '@ankhorage/navigator': '^3.18.1',
    '@ankhorage/permissions': '^0.4.41',
    '@ankhorage/runtime': '^6.15.9',
    '@ankhorage/zora': '^36.17.1',
    'expo-image': EXPO_PLATFORM.packages.image.version,
    'expo-local-authentication': '~58.0.3',
  };
}
