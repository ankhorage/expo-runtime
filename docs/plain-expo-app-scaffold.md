# Plain Expo application scaffold

`resolveExpoRuntimePlainExpoAppScaffold` is the public, filesystem-independent owner API for a
minimal universal Expo application. It accepts the application's explicit `name`, `slug`, and
`version`, then returns a deterministic complete inventory for an empty target directory:

- `package.json`
- `app.config.ts`
- `tsconfig.json`
- `expo-env.d.ts`
- `app/index.tsx`

The generated route uses React Native primitives and the generated Expo configuration declares
iOS, Android, and web. Its package manifest follows `EXPO_PLATFORM`; it has no ZORA, Surface,
manifest-rendering, authentication, API, or optional-infrastructure dependencies.
