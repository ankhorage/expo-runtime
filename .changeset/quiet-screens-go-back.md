---
'@ankhorage/expo-runtime': minor
---

Generated apps now resolve `navigator.route.canGoBack` for every screen through Navigator's
`useNavigatorBack()`, and `navigator.back` dispatched from a screen performs that same back. A
manifest can bind `AppBar.showBack` and `AppBar.back` without further glue. Generated apps declare
`@ankhorage/navigator` `^3.18.1`.
Generated dependency floors for `@ankhorage/contracts`, `@ankhorage/permissions` and
`@ankhorage/runtime` now satisfy the package's own ranges.
