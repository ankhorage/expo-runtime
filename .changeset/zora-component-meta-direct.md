---
'@ankhorage/expo-runtime': patch
---

Remove the lossy `createExpoRuntimeComponentMeta` projection and its `capability-bridge` export, and pass `ZORA_COMPONENT_META` directly to the generated Runtime renderer configuration, relying on the canonical `object` prop type published in `@ankhorage/contracts` 29.13.0. The generated application declares the corresponding minimum Ankhorage dependency ranges.
