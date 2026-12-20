import { expect, test } from 'bun:test';

import type { AppManifest } from '@ankhorage/contracts';

import { resolveExpoRuntimeGeneratedAppScaffold } from './generatedAppScaffold';

const MANIFEST: Pick<AppManifest, 'metadata'> &
  Partial<Pick<AppManifest, 'deviceAuthentication' | 'infra' | 'localStores'>> = {
  deviceAuthentication: { protectedSession: true },
  infra: {
    environments: {
      local: {
        auth: {
          clientId: 'client-id',
          provider: 'cognito',
          region: 'eu-central-1',
          userPoolId: 'eu-central-1_pool',
        },
      },
    },
    modules: {},
  },
  localStores: { consumers: { protected: { authSession: { store: 'auth-session' } } } },
  metadata: {
    category: 'utilities_tools',
    name: 'Generated App',
    slug: 'generated-app',
    themeId: 'default',
    version: '1.2.3',
  },
};

test('emits Cognito native protected-session dependencies only for an explicitly selected pool', () => {
  const { files } = resolveExpoRuntimeGeneratedAppScaffold(MANIFEST, undefined, {
    environment: 'local',
  });
  const native = files.find(
    ({ relativePath }) => relativePath === 'src/generated/runtimeAuth.native.ts',
  );
  const web = files.find(({ relativePath }) => relativePath === 'src/generated/runtimeAuth.web.ts');
  const packageSource = files.find(({ relativePath }) => relativePath === 'package.json')?.source;

  expect(native?.source).toContain("from 'react-native-quick-crypto'");
  expect(web?.source).not.toContain('react-native-quick-crypto');
  expect(packageSource).toContain('"@ankhorage/auth-cognito": "^0.4.0"');
  expect(packageSource).toContain('"@aws-sdk/client-cognito-identity-provider": "^3.1194.0"');
  expect(packageSource).toContain('"jose": "^6.1.3"');
  expect(packageSource).toContain('"react-native-nitro-modules": "^0.36.5"');
  expect(packageSource).toContain('"react-native-quick-base64": "^3.0.0"');
  expect(packageSource).toContain('"react-native-quick-crypto": "^1.1.11"');
});
