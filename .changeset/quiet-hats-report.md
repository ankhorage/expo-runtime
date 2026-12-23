---
'@ankhorage/expo-runtime': patch
---

Forward host validation codes from the local and generated authenticated operation transports for
HTTP 400 responses when the code is listed in the operation's `validationError`. All other failures
keep the generic diagnostic. Requires `@ankhorage/contracts` 29.27.0, also in generated apps.
