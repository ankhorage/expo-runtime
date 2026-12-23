---
'@ankhorage/expo-runtime': patch
---

Forward host validation codes from the local and generated authenticated operation transports when
the operation declares them as `error.code` enum values of an HTTP 400 `response`. All other
failures keep the generic diagnostic.
