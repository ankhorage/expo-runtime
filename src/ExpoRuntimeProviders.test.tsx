import { describe, expect, it, mock } from 'bun:test';

import React from 'react';

const permissionClient = { name: 'permission-client' };
const PermissionsProvider = ({
  children,
  client,
}: {
  children: React.ReactNode;
  client: unknown;
}) => React.createElement('permissions-provider', { client }, children);

// Bun keeps module mocks for the whole run and the component creates its client on first import,
// so every case shares this one mock.
void mock.module('./permissionRuntime', () => ({
  PermissionsProvider,
  createPermissionClient: () => permissionClient,
}));

describe('ExpoRuntimeProviders', () => {
  it('returns children unchanged when no runtime providers are enabled', async () => {
    const { ExpoRuntimeProviders } = await import('./ExpoRuntimeProviders');
    const child = React.createElement('child');
    const element = ExpoRuntimeProviders({ children: child, providers: [] });

    expect(React.isValidElement(element)).toBe(true);
    if (!React.isValidElement(element)) throw new Error('expected a React element');
    expect(element.props.children).toBe(child);
  });

  it('wraps children in PermissionsProvider when the permissions runtime is enabled', async () => {
    const { ExpoRuntimeProviders } = await import('./ExpoRuntimeProviders');
    const child = React.createElement('child');
    const element = ExpoRuntimeProviders({
      children: child,
      providers: ['permissions'],
    });

    expect(React.isValidElement(element)).toBe(true);
    if (!React.isValidElement(element)) {
      throw new Error('expected a React element');
    }

    expect(element.type).toBe(PermissionsProvider);
    expect(element.props.client).toBe(permissionClient);
    expect(element.props.children).toBe(child);
  });
});
