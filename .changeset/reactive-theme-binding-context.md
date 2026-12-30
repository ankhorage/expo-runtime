---
'@ankhorage/expo-runtime': minor
---

Generated shells now treat the manifest theme mode as the initial mode, so theme mode toggles and
theme settings take effect at runtime and the status bar follows the rendered mode. Add the opt-in
`applicationBindingContext` generation option, which derives the Runtime binding context from the
shared application state and resolves it again when a declared state path changes.

Raise the `@ankhorage/*` dependency floors, including those of generated applications, to the latest
published releases. The `@ankhorage/permissions`, `@ankhorage/runtime` and `@ankhorage/zora` peer
minimums move up accordingly.
