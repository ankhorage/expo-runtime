import type {
  GeneratedCognitoConfiguration,
  GeneratedProtectedSessionConfiguration,
} from './generatedRuntimeAuthSource';

/*** Render the native Cognito host composition around the shared protected-session lifecycle. */
export function createGeneratedRuntimeCognitoAuthSource(
  cognito: GeneratedCognitoConfiguration,
  protectedSession: GeneratedProtectedSessionConfiguration | undefined,
  lifecycleSource: string,
): string {
  return [
    createCognitoPreludeSource(cognito, protectedSession),
    createCognitoVerificationSource(),
    createCognitoAdapterSource(),
    createCognitoContextSource(lifecycleSource),
  ].join('\n');
}

/*** Render imports and public User Pool configuration without any credential material. */
function createCognitoPreludeSource(
  cognito: GeneratedCognitoConfiguration,
  protectedSession: GeneratedProtectedSessionConfiguration | undefined,
): string {
  const publicConfiguration = {
    clientId: cognito.clientId,
    ...(cognito.hostedDomain === undefined ? {} : { hostedDomain: cognito.hostedDomain }),
    ...(cognito.oauthProviders === undefined ? {} : { oauthProviders: cognito.oauthProviders }),
    ...(cognito.redirectUris === undefined ? {} : { redirectUris: cognito.redirectUris }),
    region: cognito.region,
    ...(cognito.scopes === undefined ? {} : { scopes: cognito.scopes }),
    userPoolId: cognito.userPoolId,
  };
  return `import type { AuthSession } from '@ankhorage/contracts/auth';
import type { AuthPort, CreateProtectedClientSessionLifecycle, ProtectedClientSessionLifecyclePort } from '@ankhorage/auth';
import { createCognitoAuthAdapter } from '@ankhorage/auth-cognito/native';
import { CognitoIdentityProviderClient } from '@aws-sdk/client-cognito-identity-provider';
import { base64url, createRemoteJWKSet, jwtVerify } from 'jose';
import { install } from 'react-native-quick-crypto';
import { createAppSecureStore, createSecureStore } from '@ankhorage/store-secure-store';

const appId = ${JSON.stringify(protectedSession?.appId ?? '')};
const selectorStore = createAppSecureStore({ appId, namespace: 'protected-session-selector' });
const selectorKey = 'account-id';
const publicConfiguration = ${JSON.stringify(publicConfiguration)} as const;
const issuer = \`https://cognito-idp.\${publicConfiguration.region}.amazonaws.com/\${publicConfiguration.userPoolId}\`;
const jwks = createRemoteJWKSet(new URL(\`\${issuer}/.well-known/jwks.json\`));
const client = new CognitoIdentityProviderClient({ region: publicConfiguration.region });
const authorizationAttempts = new Map();
let session: AuthSession | null = null;`;
}

/*** Render JWT verification that requires Cognito signature, issuer, audience, use, and subject claims. */
function createCognitoVerificationSource(): string {
  return `
const unavailable = () =>
  Promise.resolve({
    error: { code: 'missing-auth-config', message: 'Authentication is unavailable.' },
    ok: false,
  } as const);

const verifyJwt = async (token: string, tokenUse: 'access' | 'id') => {
  const verified = await jwtVerify(token, jwks, {
    algorithms: ['RS256'],
    issuer,
    requiredClaims: ['exp'],
    ...(tokenUse === 'id' ? { audience: publicConfiguration.clientId } : {}),
  });
  const { payload } = verified;
  if (
    payload.token_use !== tokenUse ||
    (tokenUse === 'access' && payload.client_id !== publicConfiguration.clientId) ||
    typeof payload.sub !== 'string' ||
    payload.sub.length === 0
  ) {
    throw new Error('Cognito JWT claims are invalid.');
  }
  return { sub: payload.sub, ...(typeof payload.nonce === 'string' ? { nonce: payload.nonce } : {}) };
};`;
}

/*** Render the injected adapter ports for secure one-time OAuth attempts and in-memory ordinary sessions. */
function createCognitoAdapterSource(): string {
  return `
const createCognitoAdapter = () => {
  try {
    install();
    return createCognitoAuthAdapter({
      authorizationAttempts: {
        consume: async (attemptId, now) => {
          const attempt = authorizationAttempts.get(attemptId);
          authorizationAttempts.delete(attemptId);
          return attempt?.expiresAt > now ? attempt : null;
        },
        create: async (attempt) => {
          authorizationAttempts.set(attempt.attemptId, attempt);
        },
      },
      client,
      createAttemptId: () => globalThis.crypto.randomUUID(),
      oauthValues: {
        createPkceChallengeAsync: async (verifier) =>
          base64url.encode(
            new Uint8Array(
              await globalThis.crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier)),
            ),
          ),
        createRandomToken: () => base64url.encode(globalThis.crypto.getRandomValues(new Uint8Array(32))),
      },
      protectedClientSession: { mode: 'deferred' },
      public: publicConfiguration,
      sessions: {
        clear: async () => {
          session = null;
        },
        read: async () => session,
        write: async (next) => {
          session = next;
        },
      },
      verifyJwt,
    });
  } catch {
    return undefined;
  }
};`;
}

/*** Render the deferred account-bound lifecycle attachment without persisting ordinary credentials. */
function createCognitoContextSource(lifecycleSource: string): string {
  return `
type ProtectedSessionContext = {
  readonly adapter:
    | (Pick<AuthPort, 'getSession' | 'signIn' | 'signOut'> & {
        readonly createProtectedClientSessionLifecycle?: CreateProtectedClientSessionLifecycle;
      })
    | undefined;
  lifecycle: ProtectedClientSessionLifecyclePort | undefined;
  lifecycleAccountId: string | undefined;
};

const createProtectedSessionContext = (): ProtectedSessionContext => ({
  adapter: createCognitoAdapter(),
  lifecycle: undefined,
  lifecycleAccountId: undefined,
});

let protectedSessionContext = createProtectedSessionContext();

const resetProtectedSessionContext = () => {
  protectedSessionContext = createProtectedSessionContext();
};

export const runtimeAuthPort: Pick<AuthPort, 'getSession' | 'signIn' | 'signOut'> = {
  getSession: () => protectedSessionContext.adapter?.getSession() ?? unavailable(),
  signIn: async (input) => {
    if (protectedSessionContext.lifecycle !== undefined) {
      const cleared = await clearProtectedSessionAsync('account_switch');
      if (!cleared) return unavailable();
    }
    return protectedSessionContext.adapter?.signIn(input) ?? unavailable();
  },
  signOut: () => protectedSessionContext.adapter?.signOut() ?? unavailable(),
};
${lifecycleSource}`;
}
