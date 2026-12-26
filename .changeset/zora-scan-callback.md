---
'@ankhorage/expo-runtime': patch
---

Require `@ankhorage/zora` `^36.9.2`, also in generated apps. `ExpoBarcodeScannerAdapter` now takes ZORA's `onBarcodeScanned` callback, typed as `BarcodeScanResult` (`data` and optional `type`). Callbacks annotated with Expo Camera's `BarcodeScanningResult` must use the ZORA type.
