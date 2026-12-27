---
'@ankhorage/expo-runtime': minor
---

Add an authenticated client transport for the API invalidation SSE stream. Each accepted connection or reconnection refreshes the mounted read loaders once. Generated apps opt in with the `operationInvalidationSubscription` scaffold option, and `@ankhorage/expo-runtime/local-operation-transport` exports the local and authenticated invalidation source factories. Requires `@ankhorage/runtime` 6.10.0 or later.
