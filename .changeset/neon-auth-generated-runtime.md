---
'@ankhorage/expo-runtime': minor
---

Generate the Neon Auth client (`createNeonAuthAdapter` from `@ankhorage/auth-neon`, configured by `EXPO_PUBLIC_NEON_AUTH_URL`) and its trusted API transport for manifests that select Neon Auth. The transport sends the signed Neon session as a bearer token to the same-origin `/api/runtime/external/...` broker unless `EXPO_PUBLIC_ANKH_RUNTIME_HOST_URL` is set. Supabase generation is unchanged.

The Auth provider is selected from the environment passed as `options.environment` to `resolveExpoRuntimeGeneratedAppScaffold`, never by global provider precedence; without an environment no Auth client is generated. Declarative `auth.signIn` and `auth.signOut` capabilities execute through the generated Auth port without exposing session tokens.
