---
'@ankhorage/expo-runtime': patch
---

Import `ZoraProvider` in the generated Runtime shell from the `@ankhorage/zora` root entrypoint. The `@ankhorage/zora/theme` entrypoint resolves to its headless Node variant under the Metro server environment, which does not export `ZoraProvider` and made Expo web SSR fail with `Element type is invalid`.
