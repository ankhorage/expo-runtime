import { expect, test } from 'bun:test';

import type { AppManifest } from '@ankhorage/contracts';
import { RuntimeScreen } from '@ankhorage/runtime';

import { ExpoAuthoringRouteScreen } from './ExpoAuthoringRouteScreen';
import { resolveExpoAuthoringRouteDelivery } from './resolveExpoAuthoringRouteDelivery';

const manifest: AppManifest = {
  activeThemeId: 'default',
  infra: {
    environments: {
      local: {
        deployment: { compute: { provider: 'local' }, runtime: { provider: 'minikube' } },
      },
    },
    modules: {},
  },
  metadata: {
    category: 'utilities_tools',
    name: 'Live authoring host',
    slug: 'live-authoring-host',
    themeId: 'default',
    version: '1.0.0',
  },
  navigator: { routes: [{ name: 'home', screenId: 'home' }], type: 'stack' },
  screens: { home: { id: 'home', name: 'Home', root: { id: 'home-root', type: 'Screen' } } },
  settings: { localization: { defaultLocale: 'en', locales: ['en'] } },
  themes: {
    default: {
      dark: { harmony: 'analogous', primaryColor: '#000000' },
      id: 'default',
      light: { harmony: 'analogous', primaryColor: '#ffffff' },
      name: 'Default',
    },
  },
};

const configuration = {
  dataBindings: {
    selectedNode: { expression: { kind: 'state', path: 'authoring.selectedNode' }, nodeId: 'root' },
  },
  routes: [
    { availability: 'manifest-ready', id: 'screen-detail', pathname: '/ankh/screens/:screenId' },
    { availability: 'manifest-ready', id: 'screen-list', pathname: '/ankh/screens' },
    {
      availability: 'unavailable',
      id: 'media',
      pathname: '/ankh/media',
      reason: 'No authorized media capability.',
    },
  ],
  screens: {
    'screen-detail': { id: 'authoring-screen', type: 'Screen' },
    'screen-list': { id: 'authoring-screen-list', type: 'Screen' },
  },
} satisfies Parameters<typeof resolveExpoAuthoringRouteDelivery>[0];

const host = {
  capabilityExecutor: () => Promise.resolve({ data: null, ok: true as const }),
  componentRegistry: { Screen: 'Screen' },
  manifest,
  projectRevision: { projectId: 'project-1', revisionId: 'revision-2' },
  route: {
    expoRouterPath: 'ankh/screens/[screenId]',
    id: 'screen-detail',
    parameters: { path: [{ location: 'path', name: 'screenId' }], query: [] },
    pathname: '/ankh/screens/[screenId]',
  },
  routeParameters: { screenId: 'screen-3' },
  selectedNodes: { selected: { id: 'selected-node', type: 'Text' } },
} satisfies Parameters<typeof resolveExpoAuthoringRouteDelivery>[1];

test('delivers host-injected live authoring configuration through the ordinary RuntimeScreen path', () => {
  const delivery = resolveExpoAuthoringRouteDelivery(configuration, host);

  expect(delivery).toMatchObject({
    manifest: { dataBindings: configuration.dataBindings },
    route: host.route,
    routeParameters: host.routeParameters,
    screen: {
      id: 'screen-detail',
      name: 'screen-detail',
      root: configuration.screens['screen-detail'],
    },
    status: 'available',
  });
  if (delivery.status !== 'available') throw new Error(delivery.reason);
  expect(delivery.rendererConfig.executeCapability).toBe(host.capabilityExecutor);
  expect(delivery.rendererConfig.bindingContext).toEqual({
    authoring: {
      projectRevision: host.projectRevision,
      route: { declared: host.route, values: host.routeParameters },
      selectedNodes: host.selectedNodes,
    },
  });

  expect(ExpoAuthoringRouteScreen({ delivery })).toMatchObject({
    props: {
      children: {
        props: {
          manifest: delivery.manifest,
          registry: host.componentRegistry,
          screen: delivery.screen,
        },
        type: RuntimeScreen,
      },
    },
  });
});

test('delivers static routes when Navigator preserves the declared pathname', () => {
  const route = {
    expoRouterPath: 'ankh/screens',
    id: 'screen-list',
    parameters: { path: [], query: [] },
    pathname: '/ankh/screens',
  } as const;

  expect(
    resolveExpoAuthoringRouteDelivery(configuration, {
      ...host,
      route,
      routeParameters: {},
    }),
  ).toMatchObject({ route, status: 'available' });
});

test('keeps mutation routes unavailable when their host omits the scoped executor', () => {
  expect(
    resolveExpoAuthoringRouteDelivery(
      { ...configuration, manifestMutationCapabilities: ['templates.screen.upsert'] },
      { ...host, capabilityExecutor: undefined },
    ),
  ).toMatchObject({
    reason: "Authoring route 'screen-detail' has no scoped capability executor.",
    status: 'unavailable',
  });
});

test('keeps withheld routes and mismatched live parameters explicitly unavailable', () => {
  expect(
    resolveExpoAuthoringRouteDelivery(configuration, {
      ...host,
      route: {
        expoRouterPath: 'ankh/media',
        id: 'media',
        parameters: { path: [], query: [] },
        pathname: '/ankh/media',
      },
      routeParameters: {},
    }),
  ).toEqual({
    reason: 'No authorized media capability.',
    route: {
      expoRouterPath: 'ankh/media',
      id: 'media',
      parameters: { path: [], query: [] },
      pathname: '/ankh/media',
    },
    status: 'unavailable',
  });
  expect(
    resolveExpoAuthoringRouteDelivery(configuration, {
      ...host,
      routeParameters: { undeclared: 'value' },
    }),
  ).toMatchObject({
    reason: "Authoring route 'screen-detail' received undeclared parameter 'undeclared'.",
    status: 'unavailable',
  });
  expect(
    resolveExpoAuthoringRouteDelivery(configuration, { ...host, routeParameters: {} }),
  ).toMatchObject({
    reason: "Authoring route 'screen-detail' is missing path parameter 'screenId'.",
    status: 'unavailable',
  });
  expect(
    resolveExpoAuthoringRouteDelivery(configuration, {
      ...host,
      route: { ...host.route, pathname: '/ankh/screens/[differentScreenId]' },
    }),
  ).toMatchObject({
    reason: "Authoring route 'screen-detail' does not match its declared pathname.",
    status: 'unavailable',
  });
});
