import { expect, test } from 'bun:test';

import type { AuthPort } from '@ankhorage/auth';
import type { RuntimeCapabilityExecutor } from '@ankhorage/runtime';

import { createExpoRuntimeAuthCapabilityExecutor } from '../../capabilityBridge';

const apiCapabilityExecutor: RuntimeCapabilityExecutor = () =>
  Promise.resolve({ data: { id: 1 }, ok: true });
const input = {
  identifier: { kind: 'email' as const, value: ' user@example.com ' },
  password: 'secret',
};

test('uses the supplied Auth port and returns only authentication status', async () => {
  const calls: unknown[] = [];
  const authPort: Pick<AuthPort, 'getSession' | 'signIn' | 'signOut'> = {
    getSession: () => Promise.resolve({ data: null, ok: true }),
    signIn: (credentials) => {
      calls.push(credentials);
      return Promise.resolve({ data: { accessToken: 'private-token' }, ok: true });
    },
    signOut: () => Promise.resolve({ ok: true }),
  };
  const execute = createExpoRuntimeAuthCapabilityExecutor({
    authPort,
    fallback: apiCapabilityExecutor,
  });

  expect(await execute({ capability: 'auth.signIn', input })).toEqual({
    data: { authenticated: true },
    ok: true,
  });
  expect(calls).toEqual([
    { identifier: { kind: 'email', value: 'user@example.com' }, password: 'secret' },
  ]);
  expect(await execute({ capability: 'auth.signOut' })).toEqual({
    data: { authenticated: false },
    ok: true,
  });
  expect(await execute({ capability: 'api.read' })).toEqual({ data: { id: 1 }, ok: true });
  expect(await execute({ capability: 'templates.manifest.read' })).toEqual({
    data: { id: 1 },
    ok: true,
  });
});

test('fails closed without configuration and preserves provider failures', async () => {
  const unavailable = createExpoRuntimeAuthCapabilityExecutor({ fallback: apiCapabilityExecutor });
  expect(await unavailable({ capability: 'auth.signIn', input })).toMatchObject({
    ok: false,
    diagnostics: [{ code: 'missing-auth-config' }],
  });
  const authPort: Pick<AuthPort, 'getSession' | 'signIn' | 'signOut'> = {
    getSession: () => Promise.resolve({ data: null, ok: true }),
    signIn: () =>
      Promise.resolve({ error: { code: 'invalid-credentials', message: 'sensitive' }, ok: false }),
    signOut: () =>
      Promise.resolve({ error: { code: 'missing-auth-config', message: 'sensitive' }, ok: false }),
  };
  const execute = createExpoRuntimeAuthCapabilityExecutor({
    authPort,
    fallback: apiCapabilityExecutor,
  });
  expect(await execute({ capability: 'auth.signIn', input })).toMatchObject({
    ok: false,
    diagnostics: [{ code: 'adapter-error', message: 'Sign-in failed.' }],
  });
  expect(await execute({ capability: 'auth.signOut' })).toMatchObject({
    ok: false,
    diagnostics: [{ code: 'missing-auth-config', message: 'Authentication is unavailable.' }],
  });
});

test('clears protected sessions on sign-out and rejects a failed clear', async () => {
  const authPort: Pick<AuthPort, 'getSession' | 'signIn' | 'signOut'> = {
    getSession: () => Promise.resolve({ data: null, ok: true }),
    signIn: () => Promise.resolve({ error: { code: 'unavailable', message: '' }, ok: false }),
    signOut: () => Promise.resolve({ ok: true }),
  };
  const execute = createExpoRuntimeAuthCapabilityExecutor({
    authPort,
    fallback: apiCapabilityExecutor,
    clearProtectedSessionAsync: () => Promise.resolve(false),
  });
  expect(await execute({ capability: 'auth.signOut' })).toMatchObject({
    ok: false,
    diagnostics: [{ code: 'adapter-error' }],
  });
});

test('signs up through the configured port without leaking the session or user', async () => {
  const calls: unknown[] = [];
  const authPort: Pick<AuthPort, 'getSession' | 'signIn' | 'signOut' | 'signUp'> = {
    getSession: () => Promise.resolve({ data: null, ok: true }),
    signIn: () => Promise.resolve({ error: { code: 'unavailable', message: '' }, ok: false }),
    signOut: () => Promise.resolve({ ok: true }),
    signUp: (value) => {
      calls.push(value);
      return Promise.resolve({ data: { id: 'private-user' }, ok: true });
    },
  };
  const execute = createExpoRuntimeAuthCapabilityExecutor({
    authPort,
    fallback: apiCapabilityExecutor,
  });
  expect(await execute({ capability: 'auth.signUp', input })).toEqual({
    data: { authenticated: false },
    ok: true,
  });
  expect(calls).toEqual([
    { identifier: { kind: 'email', value: 'user@example.com' }, password: 'secret' },
  ]);
  expect(
    await execute({ capability: 'auth.signUp', input: { identifier: input.identifier } }),
  ).toEqual({
    data: { authenticated: false },
    ok: true,
  });
  expect(calls[1]).toEqual({ identifier: { kind: 'email', value: 'user@example.com' } });
  expect(await execute({ capability: 'auth.signUp', input: {} })).toMatchObject({ ok: false });
});
