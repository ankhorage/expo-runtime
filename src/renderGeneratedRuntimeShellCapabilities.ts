import { renderGeneratedRuntimeBottomSheet } from './features/bottomSheet/renderGeneratedRuntimeBottomSheet';
import { renderGeneratedRuntimeShellDeviceAuthentication } from './renderGeneratedRuntimeShellDeviceAuthentication';
import { renderGeneratedRuntimeStatePersistence } from './renderGeneratedRuntimeStatePersistence';

/*** Wrap the composed shell with its optional device-authentication, persistence, and sheet hosts. */
export function renderGeneratedRuntimeShellCapabilities(
  source: string,
  options: GeneratedRuntimeShellCapabilities,
): string {
  return renderGeneratedRuntimeBottomSheet(
    renderGeneratedRuntimeStatePersistence(
      renderGeneratedRuntimeShellDeviceAuthentication(source, options.deviceAuthenticationEnabled),
      options.statePersistenceEnabled,
      options.statePersistenceSource,
    ),
    options.bottomSheetEnabled,
  );
}

interface GeneratedRuntimeShellCapabilities {
  readonly bottomSheetEnabled: boolean;
  readonly deviceAuthenticationEnabled: boolean;
  readonly statePersistenceEnabled: boolean;
  readonly statePersistenceSource: string;
}
