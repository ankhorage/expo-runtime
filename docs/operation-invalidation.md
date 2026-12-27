# Operation invalidation

A generated app can re-run the loaders of its mounted screen when an internal API announces that
their results are stale. The transport is the Server-Sent Event stream that
`@ankhorage/api-fastify` 0.5.0 publishes:

```text
GET <host><definition.basePath>/subscriptions/:operationId

event: invalidation
data: {"capabilities":["<owner capability id>"]}
```

## Host configuration

Supply the subscription to the generated-app scaffold. Nothing is subscribed without it.

```ts
resolveExpoRuntimeGeneratedAppScaffold(manifest, runtimePlan, {
  environment: 'production',
  operationInvalidationSubscription: {
    apiId: '<declared internal API id>',
    operationId: '<subscription id registered by that API>',
  },
});
```

The generated shell passes the source to Runtime as `operationInvalidationSource`.

Routing matches the operation transport:

| Target                  | Host                                        | Credential                                               |
| ----------------------- | ------------------------------------------- | -------------------------------------------------------- |
| `local` environment     | `EXPO_PUBLIC_ANKH_LOCAL_RUNTIME_HOST_URL`   | Optional `EXPO_PUBLIC_ANKH_LOCAL_RUNTIME_BEARER_TOKEN`   |
| Any other, with Auth    | `EXPO_PUBLIC_ANKH_RUNTIME_HOST_URL`         | Current session access token                             |
| Any other, without Auth | No subscription                             |                                                          |

The token travels only in the `authorization` header. The path is `basePath` plus
`/subscriptions/:operationId` at the host root, the same convention as operation requests, so an API
served under an additional Fastify `prefix` is not reachable.

## Capability identities

The server names owner capabilities, such as `example.items.list`. Screen loaders name
`api.<apiId>.<operationId>`. The source translates between them using only the selected API's
`handlers` whose target operation has the `read` intent. Other names are dropped.

## Lifecycle

- One stream is shared by all listeners and is aborted when the last one leaves.
- Every accepted connection, including a reconnection or restart, first invalidates all declared read
  identities once. Runtime then re-runs the mounted screen's loaders that name one of them.
- A dropped connection, and a `401`, `408`, `429`, or `5xx` response, is retried with exponential
  backoff up to 30 seconds. Any other rejection stays closed until the source is restarted or
  subscribed afresh.
- The generated shell restarts the stream after `auth.signIn`, `auth.signOut`, and protected session
  restore, suspend, and opt-out. Application code that changes the session by other means must remount
  the screen.

## Limits

- Invalidations sent while no stream was connected are not replayed. The refresh on the next accepted
  connection reads current data instead.
- A connection counts as accepted when the response headers reach the client. A server that holds
  them back until its first event delays that refresh until then.
- A silent token refresh does not restart an open stream. The server keeps authorizing it with the
  token it was opened with until the connection is replaced.
