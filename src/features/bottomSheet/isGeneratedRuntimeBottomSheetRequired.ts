import type { AppManifest, UiNode } from '@ankhorage/contracts';

import { collectManifestNodes } from '../../utils/collectManifestNodes';

// These ZORA components call the shared sheet host on at least one platform.
const BOTTOM_SHEET_COMPONENT_TYPES: ReadonlySet<string> = new Set([
  'BottomSheet',
  'ColorPicker',
  'DatePicker',
  'Select',
  'TimePicker',
]);

/*** Detect a manifest composition that needs ZORA's optional bottom-sheet capability. */
export function isGeneratedRuntimeBottomSheetRequired(
  manifest: Partial<Pick<AppManifest, 'screens'>>,
): boolean {
  return collectManifestNodes(manifest).some(isBottomSheetNode);
}

/*** Match sheet-backed components; a Popover mounts a sheet with its responsive or inline presentation. */
function isBottomSheetNode({ props, type }: UiNode): boolean {
  return (
    BOTTOM_SHEET_COMPONENT_TYPES.has(type) ||
    (type === 'Popover' && ['inline', 'responsive'].includes(String(props?.presentation)))
  );
}
