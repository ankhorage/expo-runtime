import { createDeviceAuthenticationHostSource } from './generatedRuntimeShellDeviceAuthenticationSource';

/*** Substitute generated device authentication host fragments into the Runtime shell. */
export function renderGeneratedRuntimeShellDeviceAuthentication(
  source: string,
  deviceAuthenticationEnabled: boolean,
): string {
  return source
    .replace(
      '__DEVICE_AUTHENTICATION_IMPORTS__',
      createDeviceAuthenticationHostSource(deviceAuthenticationEnabled).trimEnd(),
    )
    .replace(
      '__DEVICE_AUTHENTICATION_PROVIDER_START__\n',
      deviceAuthenticationEnabled
        ? '          <ExpoDeviceAuthenticationProvider\n            lockedContent={renderGeneratedRuntimeLockedContent}\n            policy={manifest.deviceAuthentication}\n          >\n'
        : '',
    )
    .replace(
      '__DEVICE_AUTHENTICATION_PROVIDER_END__\n',
      deviceAuthenticationEnabled ? '          </ExpoDeviceAuthenticationProvider>\n' : '',
    );
}
