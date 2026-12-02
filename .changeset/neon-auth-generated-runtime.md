---
'@ankhorage/expo-runtime': minor
---

Generate the Neon Auth client (`createNeonAuthAdapter` from `@ankhorage/auth-neon`, configured by `EXPO_PUBLIC_NEON_AUTH_URL`) and its trusted API transport for manifests that select Neon Auth. The transport sends the signed Neon session as a bearer token to the same-origin `/api/runtime/external/...` broker unless `EXPO_PUBLIC_ANKH_RUNTIME_HOST_URL` is set. Supabase generation is unchanged.
