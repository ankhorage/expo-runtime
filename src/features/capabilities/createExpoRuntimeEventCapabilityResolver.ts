import { isCapabilityId } from '@ankhorage/capability';
import type { RuntimeEventCapabilityResolver } from '@ankhorage/runtime';
import type { ZoraComponentMetaRegistry } from '@ankhorage/zora/metadata';

/*** Bind the Runtime event resolver to the supplied ZORA component metadata. */
export function createExpoRuntimeEventCapabilityResolver(
  metadata: ZoraComponentMetaRegistry,
): RuntimeEventCapabilityResolver {
  return ({ eventName, node }) => {
    const component = Object.entries(metadata).find(([name]) => name === node.type)?.[1];
    const eventType = Object.entries(component?.events ?? {}).find(
      ([name]) => name === eventName,
    )?.[1].eventType;
    return isCapabilityId(eventType) ? eventType : undefined;
  };
}
