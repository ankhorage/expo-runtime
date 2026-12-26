---
'@ankhorage/expo-runtime': patch
---

Require `@ankhorage/zora` `^36.9.2`, also in generated apps. `ExpoBarcodeScannerAdapter` keeps its Expo Camera `onBarcodeScanned` signature under ZORA 36.9, so existing `BarcodeScanningResult` callbacks stay valid and ZORA `BarcodeScanResult` callbacks are accepted too.
