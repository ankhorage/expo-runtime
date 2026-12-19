import {
  ANKHORAGE_PERMISSION_NAMES,
  type AnkhorageCapabilityName,
  type DeviceAuthenticationPolicy,
  type ScreenRequirements,
} from '@ankhorage/contracts';
import {
  EXPO_PERMISSION_SUPPORT,
  type ExpoPermissionMetadata,
  type PermissionSupport,
} from '@ankhorage/permissions/expo/manifest';
import { isPermission, type Permission } from '@ankhorage/permissions/registry';

import { collectExpoRuntimeManifestRequirements } from './collectExpoRuntimeManifestRequirements';
import {
  EXPO_CAPABILITY_RUNTIME_REGISTRY,
  EXPO_RUNTIME_PACKAGE_PEERS,
  EXPO_RUNTIME_PROVIDER_PACKAGES,
  type ExpoRuntimeAdapterId,
  type ExpoRuntimeCapabilityMetadata,
  type ExpoRuntimeConfigPlugin,
  type ExpoRuntimeDiagnostic,
  type ExpoRuntimeProviderId,
  findCapabilityMetadata,
  findConfigHintMetadata,
  GENERATED_RUNTIME_DEPENDENCY_VERSIONS,
  unknownCapabilityDiagnostic,
  unknownPermissionDiagnostic,
  unsupportedPermissionDiagnostic,
} from './expoRuntimePlanningMetadata';
import type {
  ExpoRuntimeCapabilityRequirement,
  ExpoRuntimeDependency,
  ExpoRuntimePermissionRequirement,
  ExpoRuntimePlanningContext,
  ExpoRuntimePlanningState,
} from './types/expoRuntimePlanning';

export type { ExpoRuntimeAdapterId, ExpoRuntimeProviderId };

export interface ExpoRuntimePlanningScreen {
  readonly requires?: ScreenRequirements;
}

export interface ExpoRuntimePlanningManifest {
  readonly screens: Readonly<Record<string, ExpoRuntimePlanningScreen>>;
  readonly deviceAuthentication?: DeviceAuthenticationPolicy;
}

export interface ExpoRuntimePlan {
  readonly capabilities: readonly ExpoRuntimeCapabilityRequirement[];
  readonly dependencies: readonly ExpoRuntimeDependency[];
  readonly diagnostics: readonly ExpoRuntimeDiagnostic[];
  readonly impliedPermissions: readonly ExpoRuntimePermissionRequirement[];
  readonly nativeConfig: {
    readonly androidPermissions: readonly string[];
    readonly configHints: readonly string[];
    readonly plugins: readonly ExpoRuntimeConfigPlugin[];
  };
  readonly needsPermissionsProvider: boolean;
  readonly permissions: readonly ExpoRuntimePermissionRequirement[];
  readonly providers: readonly ExpoRuntimeProviderId[];
  readonly runtimeAdapters: readonly ExpoRuntimeAdapterId[];
  readonly usesExpoRuntimeRegistry: boolean;
}

interface ResolveExpoRuntimePlanOptions {
  readonly capabilityRegistry?: Readonly<
    Partial<Record<AnkhorageCapabilityName, ExpoRuntimeCapabilityMetadata>>
  >;
  readonly dependencyVersions?: Readonly<Record<string, string>>;
  readonly permissionSupport?: Readonly<Record<Permission, ExpoPermissionMetadata>>;
}

const EXPO_RUNTIME_PACKAGE_NAME = '@ankhorage/expo-runtime';

export function resolveExpoRuntimePlan(
  manifest: ExpoRuntimePlanningManifest,
  options: ResolveExpoRuntimePlanOptions = {},
): ExpoRuntimePlan {
  const state = createExpoRuntimePlanningState(manifest);
  const context: ExpoRuntimePlanningContext = {
    state,
    capabilityRegistry: options.capabilityRegistry ?? EXPO_CAPABILITY_RUNTIME_REGISTRY,
    dependencyVersions: options.dependencyVersions ?? GENERATED_RUNTIME_DEPENDENCY_VERSIONS,
    permissionSupport: options.permissionSupport ?? EXPO_PERMISSION_SUPPORT,
  };
  addImpliedPermissions(context);
  planDeviceAuthentication(context, manifest.deviceAuthentication);
  planPermissions(context);
  planCapabilities(context);
  if (state.providers.size > 0 || state.runtimeAdapters.size > 0) {
    addDependency(context, EXPO_RUNTIME_PACKAGE_NAME, 'runtime:expo');
  }
  return buildPlan(state);
}

/*** Plans the native-only device-authentication adapter from the published manifest policy. */
function planDeviceAuthentication(
  context: ExpoRuntimePlanningContext,
  policy: DeviceAuthenticationPolicy | undefined,
): void {
  if (policy === undefined) return;

  if (policy.protectedSession === true) {
    context.state.diagnostics.push({
      severity: 'warning',
      requirementType: 'configHint',
      requirement: 'deviceAuthentication.protectedSession',
      message: 'Protected-session restoration is not available in the Expo runtime.',
    });
  }

  if (!usesNativeDeviceAuthentication(policy)) return;
  context.state.permissions.set('biometrics', { permission: 'biometrics' });
  addProvider(context, 'deviceAuthentication', 'deviceAuthentication');
}

/*** Selects only policy fields that require this PR's native authentication adapter. */
function usesNativeDeviceAuthentication(policy: DeviceAuthenticationPolicy): boolean {
  return (
    policy.appLock !== undefined ||
    policy.biometricSecurityLevel !== undefined ||
    policy.deviceCredentialFallback === true
  );
}

function createExpoRuntimePlanningState(
  manifest: ExpoRuntimePlanningManifest,
): ExpoRuntimePlanningState {
  const requirements = collectExpoRuntimeManifestRequirements(manifest.screens);
  return {
    permissions: requirements.permissions,
    capabilities: requirements.capabilities,
    impliedPermissions: new Map(),
    diagnostics: [],
    dependencies: new Map(),
    pluginOptions: new Map(),
    configHints: new Set(),
    androidPermissions: new Set(),
    providers: new Set(),
    runtimeAdapters: new Set(),
  };
}

function addImpliedPermissions(context: ExpoRuntimePlanningContext): void {
  const { state } = context;
  for (const capability of state.capabilities.values()) {
    const metadata = findCapabilityMetadata(context.capabilityRegistry, capability.capability);
    for (const permission of ANKHORAGE_PERMISSION_NAMES) {
      const implied = Object.hasOwn(metadata?.impliedPermissions ?? {}, permission);
      if (!implied) continue;
      const requirement = { permission };
      if (!state.permissions.has(permission)) {
        state.permissions.set(permission, requirement);
        state.impliedPermissions.set(permission, requirement);
      }
    }
  }
}

function planPermissions(context: ExpoRuntimePlanningContext): void {
  for (const requirement of context.state.permissions.values()) {
    planPermission(context, requirement);
  }
}

function planPermission(
  context: ExpoRuntimePlanningContext,
  requirement: ExpoRuntimePermissionRequirement,
): void {
  if (!isPermission(requirement.permission)) {
    context.state.diagnostics.push(unknownPermissionDiagnostic(requirement.permission));
    return;
  }
  const metadata = findPermissionSupport(context.permissionSupport, requirement.permission);
  if (isUnsupported(metadata.support)) {
    context.state.diagnostics.push(
      unsupportedPermissionDiagnostic(requirement.permission, metadata.support),
    );
    return;
  }
  if (metadata.support === 'notRequired') {
    return;
  }
  const reason = `permission:${requirement.permission}`;
  if (metadata.support !== 'manifestOnly') addProvider(context, 'permissions', reason);
  metadata.requiredPackages.forEach((name) => addDependency(context, name, reason));
  metadata.configHints.forEach((hint) => applyConfigHint(context.state, hint));
}

function planCapabilities(context: ExpoRuntimePlanningContext): void {
  for (const requirement of context.state.capabilities.values()) {
    const metadata = findCapabilityMetadata(context.capabilityRegistry, requirement.capability);
    if (metadata === undefined) {
      context.state.diagnostics.push(unknownCapabilityDiagnostic(requirement.capability));
      continue;
    }
    const reason = `capability:${requirement.capability}`;
    metadata.requiredPackages?.forEach((name) => addDependency(context, name, reason));
    metadata.providers?.forEach((provider) => addProvider(context, provider, reason));
    metadata.runtimeAdapters?.forEach((adapter) => context.state.runtimeAdapters.add(adapter));
    metadata.androidPermissions?.forEach((permission) =>
      context.state.androidPermissions.add(permission),
    );
    metadata.plugins?.forEach((plugin) => addPlugin(context.state, plugin));
  }
}

function applyConfigHint(state: ExpoRuntimePlanningState, configHint: string): void {
  state.configHints.add(configHint);
  const metadata = findConfigHintMetadata(configHint);
  if (metadata === undefined) {
    state.diagnostics.push({
      severity: 'warning',
      requirementType: 'configHint',
      requirement: configHint,
      message: `Config hint '${configHint}' is not translated into generated Expo config yet.`,
    });
    return;
  }
  metadata.androidPermissions?.forEach((permission) => state.androidPermissions.add(permission));
  if (metadata.plugin !== undefined) {
    addPlugin(state, metadata.plugin);
  }
}

function addDependency(context: ExpoRuntimePlanningContext, name: string, reason: string): void {
  const version = findDependencyVersion(context.dependencyVersions, name);
  if (version === undefined) {
    context.state.diagnostics.push({
      severity: 'warning',
      requirementType: 'package',
      requirement: name,
      message: `No generated-app dependency version is registered for '${name}'.`,
    });
    return;
  }
  const existing = context.state.dependencies.get(name);
  context.state.dependencies.set(name, {
    name,
    version,
    reasons: existing === undefined ? [reason] : Array.from(new Set([...existing.reasons, reason])),
  });
  const requiredPeers = Object.entries(EXPO_RUNTIME_PACKAGE_PEERS).find(
    ([packageName]) => packageName === name,
  )?.[1];
  for (const peerName of requiredPeers ?? []) {
    addDependency(context, peerName, `peer:${name}`);
  }
}

function addProvider(
  context: ExpoRuntimePlanningContext,
  provider: ExpoRuntimeProviderId,
  reason: string,
): void {
  context.state.providers.add(provider);
  const packageName = Object.entries(EXPO_RUNTIME_PROVIDER_PACKAGES).find(
    ([name]) => name === String(provider),
  )?.[1];
  if (packageName === undefined) {
    throw new Error(`Runtime package metadata is missing for provider '${provider}'.`);
  }
  addDependency(context, packageName, reason);
}

function addPlugin(state: ExpoRuntimePlanningState, plugin: ExpoRuntimeConfigPlugin): void {
  const existingOptions = state.pluginOptions.get(plugin.name) ?? {};
  state.pluginOptions.set(plugin.name, { ...existingOptions, ...(plugin.options ?? {}) });
}

function buildPlan(state: ExpoRuntimePlanningState): ExpoRuntimePlan {
  const plugins = Array.from(state.pluginOptions, ([name, options]) => ({
    name,
    options: Object.keys(options).length > 0 ? options : undefined,
  })).sort((left, right) => left.name.localeCompare(right.name));
  return {
    permissions: Array.from(state.permissions.values()).sort((left, right) =>
      left.permission.localeCompare(right.permission),
    ),
    capabilities: Array.from(state.capabilities.values()).sort((left, right) =>
      left.capability.localeCompare(right.capability),
    ),
    impliedPermissions: Array.from(state.impliedPermissions.values()).sort((left, right) =>
      left.permission.localeCompare(right.permission),
    ),
    dependencies: Array.from(state.dependencies.values()).sort((left, right) =>
      left.name.localeCompare(right.name),
    ),
    nativeConfig: {
      androidPermissions: Array.from(state.androidPermissions).sort(),
      configHints: Array.from(state.configHints).sort(),
      plugins,
    },
    providers: Array.from(state.providers).sort(),
    runtimeAdapters: Array.from(state.runtimeAdapters).sort(),
    usesExpoRuntimeRegistry: state.runtimeAdapters.size > 0,
    needsPermissionsProvider: state.providers.has('permissions'),
    diagnostics: state.diagnostics,
  };
}

function findPermissionSupport(
  registry: Readonly<Record<Permission, ExpoPermissionMetadata>>,
  permission: Permission,
): ExpoPermissionMetadata {
  const metadata = Object.entries(registry).find(([name]) => name === String(permission))?.[1];
  if (metadata === undefined) {
    throw new Error(`Permission metadata is missing for '${permission}'.`);
  }
  return metadata;
}

function findDependencyVersion(
  versions: Readonly<Record<string, string>>,
  name: string,
): string | undefined {
  return Object.entries(versions).find(([candidate]) => candidate === name)?.[1];
}

function isUnsupported(support: PermissionSupport): boolean {
  return support === 'unsupported' || support === 'notImplemented' || support === 'limited';
}
