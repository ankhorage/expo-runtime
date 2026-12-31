---
'@ankhorage/expo-runtime': patch
---

Compose the generated manifest, renderer and binding contexts around the ZORA overlay host, so
registered components rendered in overlays keep the manifest, shared state and renderer
configuration. An inline `Popover` now enables the bottom-sheet host.
