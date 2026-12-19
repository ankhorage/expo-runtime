import { afterEach, expect, mock, test } from 'bun:test';

import React from 'react';

afterEach(() => {
  mock.restore();
});

test('returns children unchanged when no runtime providers are enabled', async () => {
  void mock.module('./permissionRuntime', () => ({
    PermissionsProvider: ({ children }: { children: React.ReactNode }) => children,
    createPermissionClient: () => ({ name: 'permission-client' }),
  }));
  void mock.module('./deviceAuthentication', () => ({
    ExpoDeviceAuthenticationProvider: ({ children }: { children: React.ReactNode }) => children,
  }));
  const { ExpoRuntimeProviders } = await import('./ExpoRuntimeProviders');
  const child = React.createElement('child');
  const element = ExpoRuntimeProviders({ children: child, providers: [] });

  expect(React.isValidElement(element)).toBe(true);
  if (!React.isValidElement(element)) throw new Error('expected a React element');
  expect(element.props.children).toBe(child);
});
