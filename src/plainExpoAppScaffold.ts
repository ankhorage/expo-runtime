import {
  type ExpoRuntimeExpoProjectIdentity,
  resolveExpoRuntimeExpoProjectSources,
} from './generatedExpoProjectSources';

export interface ExpoRuntimePlainExpoAppScaffoldFile {
  readonly relativePath:
    'package.json' | 'app.config.ts' | 'expo-env.d.ts' | 'tsconfig.json' | 'app/index.tsx';
  readonly source: string;
}

export interface ExpoRuntimePlainExpoAppScaffold {
  readonly files: readonly ExpoRuntimePlainExpoAppScaffoldFile[];
}

/*** Emit the complete filesystem-independent inventory for a minimal universal Expo application from its explicit name, slug, and version. */
export function resolveExpoRuntimePlainExpoAppScaffold(
  identity: ExpoRuntimeExpoProjectIdentity,
): ExpoRuntimePlainExpoAppScaffold {
  const project = resolveExpoRuntimeExpoProjectSources(identity, {});

  return {
    files: [
      { relativePath: 'package.json', source: project.packageSource },
      { relativePath: 'app.config.ts', source: createExpoConfigSource(identity) },
      { relativePath: 'tsconfig.json', source: project.typeScriptConfigSource },
      { relativePath: 'expo-env.d.ts', source: project.expoEnvironmentDeclarationSource },
      { relativePath: 'app/index.tsx', source: createPlainScreenSource() },
    ],
  };
}

/*** Render the universal Expo configuration without manifest-driven native configuration. */
function createExpoConfigSource(identity: ExpoRuntimeExpoProjectIdentity): string {
  return `export default {
  expo: {
    name: ${toSourceStringLiteral(identity.name)},
    slug: ${toSourceStringLiteral(identity.slug)},
    scheme: ${toSourceStringLiteral(identity.slug)},
    platforms: ['ios', 'android', 'web'],
    web: { output: 'static' },
  },
} as const;
`;
}

/*** Render the minimal cross-platform React Native route without Runtime or application dependencies. */
function createPlainScreenSource(): string {
  return `import { SafeAreaView, StyleSheet, Text, View } from 'react-native';

export default function Index() {
  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.content}>
        <Text style={styles.title}>Welcome to Expo</Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  content: {
    alignItems: 'center',
    flex: 1,
    justifyContent: 'center',
  },
  title: {
    fontSize: 24,
    fontWeight: '600',
  },
});
`;
}

/*** Render a generated TypeScript string without relying on consumer-local formatting. */
function toSourceStringLiteral(value: string): string {
  return `'${value.replaceAll('\\', '\\\\').replaceAll("'", "\\'")}'`;
}
