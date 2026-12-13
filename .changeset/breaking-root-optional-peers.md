---
'@ankhorage/expo-runtime': major
---

Remove optional-peer-backed APIs from the package root. Import scanner APIs from
`@ankhorage/expo-runtime/barcode-scanner`, Clipboard from
`@ankhorage/expo-runtime/clipboard`, providers from
`@ankhorage/expo-runtime/providers`, icon-font APIs from
`@ankhorage/expo-runtime/icon-fonts`, and `resolveExpoRuntimePlan` from
`@ankhorage/expo-runtime/planning`. The peer-independent
`resolveExpoRuntimeLayoutIntegration`, `ExpoRuntimeLayoutIntegrationPlan`,
`ExpoRuntimeAdapterId`, `ExpoRuntimePlan`, and `ExpoRuntimeProviderId` remain
available from the package root.
