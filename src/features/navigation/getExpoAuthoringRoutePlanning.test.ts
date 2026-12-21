import { describe, expect, test } from 'bun:test';

import type { ExpoAuthoringRouteConfiguration } from '../../types/expoAuthoringRouteDelivery';

import { getExpoAuthoringRoutePlanning } from './getExpoAuthoringRoutePlanning';

const configuration = {
  dataBindings: {},
  manifestMutationCapabilities: [],
  ownerGaps: [{ routeIds: ['media'], summary: 'Media remains unavailable.' }],
  routes: [
    { availability: 'manifest-ready', id: 'screen-detail', pathname: '/ankh/screens/:screenId' },
    {
      availability: 'unavailable',
      id: 'media',
      pathname: '/ankh/media',
      reason: 'No authorized media capability.',
    },
  ],
  screens: {
    'screen-detail': { id: 'ankh-screen-detail', type: 'Screen' },
    theme: { id: 'ankh-theme', type: 'Screen' },
  },
} satisfies ExpoAuthoringRouteConfiguration;

describe('getExpoAuthoringRoutePlanning', () => {
  test('preserves canonical manifest readiness and route parameters from the host configuration', () => {
    expect(getExpoAuthoringRoutePlanning(configuration)).toEqual([
      {
        route: {
          availability: 'manifest-ready',
          id: 'screen-detail',
          pathname: '/ankh/screens/:screenId',
        },
        status: 'manifest-ready',
      },
      {
        route: {
          availability: 'unavailable',
          id: 'media',
          pathname: '/ankh/media',
          reason: 'No authorized media capability.',
        },
        status: 'unavailable',
      },
    ]);
  });
});
