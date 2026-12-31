import type { AppManifest, UiNode } from '@ankhorage/contracts';

/*** Collect every screen root, nested child, declared slot, and repeat-empty fallback node. */
export function collectManifestNodes(
  manifest: Partial<Pick<AppManifest, 'screens'>>,
): readonly UiNode[] {
  return Object.values(manifest.screens ?? {}).flatMap(({ root }) => collectNodes(root));
}

/*** Traverse the serializable UiNode references Runtime can render without treating arbitrary props as executable UI. */
function collectNodes(node: UiNode): readonly UiNode[] {
  return [
    node,
    ...(node.children?.flatMap(collectNodes) ?? []),
    ...Object.values(node.slots ?? {}).flatMap((slotNodes) => slotNodes.flatMap(collectNodes)),
    ...(node.repeat?.empty?.flatMap(collectNodes) ?? []),
  ];
}
