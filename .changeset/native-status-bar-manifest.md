---
'@ankhorage/expo-runtime': minor
---

Apply the manifest `StatusBarSpec` in generated Expo apps: app-level defaults with field-wise screen overrides, `auto` resolved against the effective light or dark theme, and restoration on navigation through the native `expo-status-bar`. Web renders no status bar. Generated apps now depend on `expo-status-bar`, and `@ankhorage/expo-runtime/capability-bridge` exports `resolveExpoRuntimeStatusBar`.
