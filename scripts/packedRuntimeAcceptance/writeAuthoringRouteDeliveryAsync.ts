import path from 'node:path';

/*** Assert packed Runtime route delivery composes canonical manifest screens through explicit Runtime modules. */
export async function writeAuthoringRouteDeliveryAsync(consumerRoot: string): Promise<void> {
  await Bun.write(
    path.join(consumerRoot, 'src/authoringRouteDelivery.ts'),
    AUTHORING_ROUTE_DELIVERY_SOURCE,
  );
}

/*** Expectations come from the Templates owner configuration, never from the generated files. */
const AUTHORING_ROUTE_DELIVERY_SOURCE = `import { getExpoAuthoringRouteFiles } from '@ankhorage/expo-runtime/route-delivery';
import { createAnkhAuthoringConfiguration } from '@ankhorage/templates/authoring';

const configuration = createAnkhAuthoringConfiguration({
  screenMetadata: { id: 'screen', name: 'Screen' },
  screenRequirements: {},
  statePaths: {
    screenMetadata: ['authoring', 'screenMetadata'],
    screenRequirements: ['authoring', 'screenRequirements'],
    theme: ['authoring', 'theme'],
  },
  theme: {
    dark: { harmony: 'analogous', primaryColor: '#000000' },
    id: 'default',
    light: { harmony: 'analogous', primaryColor: '#ffffff' },
    name: 'Default',
  },
});
const files = getExpoAuthoringRouteFiles(configuration, {
  componentRegistryExportName: 'runtimeComponentRegistry',
  componentRegistryModuleSpecifier: '@/generated/runtimeComponentRegistry',
  manifestModuleSpecifier: '@/ankh.manifest',
});

const readyRoutes = configuration.routes.filter((route) => route.availability === 'manifest-ready');
const expectedRoutes = readyRoutes.map((route) => ({
  id: route.id,
  pathname: route.pathname,
  relativePath:
    route.pathname
      .split('/')
      .slice(1)
      .map((segment) => (segment.startsWith(':') ? '[' + segment.slice(1) + ']' : segment))
      .join('/') + '.tsx',
  screenSource:
    'const screen: ScreenSpec = ' +
    JSON.stringify(
      { id: route.id, name: route.id, root: Reflect.get(configuration.screens, route.id) },
      null,
      2,
    ) +
    ';',
}));
const compositionSources = [
  "import { RuntimeScreen } from '@ankhorage/runtime';",
  'import runtimeManifest from "@/ankh.manifest";',
  'import { runtimeComponentRegistry } from "@/generated/runtimeComponentRegistry";',
  'const manifest: AppManifest = runtimeManifest;',
  '<RuntimeScreen manifest={manifest} registry={runtimeComponentRegistry} screen={screen} />',
];

const canonicalRoutes = [
  { id: 'screen-detail', relativePath: 'ankh/screens/[screenId].tsx' },
  { id: 'theme', relativePath: 'ankh/theme.tsx' },
  { id: 'theme-colors', relativePath: 'ankh/theme/colors.tsx' },
];

if (
  !canonicalRoutes.every((canonical) =>
    expectedRoutes.some(
      (route) => route.id === canonical.id && route.relativePath === canonical.relativePath,
    ),
  ) ||
  files.length !== expectedRoutes.length ||
  new Set(files.map((file) => file.relativePath)).size !== files.length ||
  !expectedRoutes.every((expected) => {
    const matches = files.filter((file) => file.route.id === expected.id);
    const file = matches[0];
    return (
      matches.length === 1 &&
      file !== undefined &&
      file.route.pathname === expected.pathname &&
      file.relativePath === expected.relativePath &&
      file.source.includes(expected.screenSource) &&
      compositionSources.every((source) => file.source.includes(source))
    );
  }) ||
  files.some((file) => file.source.includes('studio-authoring'))
) {
  throw new Error('Packed Expo Runtime did not deliver canonical manifest Authoring routes.');
}
`;
