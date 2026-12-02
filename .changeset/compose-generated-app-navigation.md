---
'@ankhorage/expo-runtime': minor
---

Complete generated application composition: apply the manifest's active theme and mode through `ZoraProvider`, provide one application-lifetime Runtime state adapter through `ManifestProvider`, execute `navigator.navigate` on the host's existing Expo Router instance, and expose the observed route to Runtime bindings as `navigator.route`. The capability bridge publishes `createExpoRuntimeNavigationExecutor`, `resolveExpoRuntimeRouteContext` and `parseExpoRuntimeRouteParams`; API and state capability execution remain delegated unchanged.
