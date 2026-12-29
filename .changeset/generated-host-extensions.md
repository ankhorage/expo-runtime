---
'@ankhorage/expo-runtime': minor
---

Add two opt-in extensions to the generated Runtime shell. `sameOriginInternalApiIds` sends the named internal APIs of a web application to the page's own origin with the browser cookie session, through the new `createSameOriginInternalRuntimeOperationTransport`. `applicationCapabilityExecutor` composes one statically imported application executor, which receives the shared `StateAdapter` and only the capabilities that Runtime and the host do not own. Generated output is unchanged without these options.
