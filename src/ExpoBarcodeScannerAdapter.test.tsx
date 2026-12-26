import { describe, expect, it } from 'bun:test';

import type { BarcodeScanningResult, CameraViewProps } from 'expo-camera';

import type { BarcodeScannerViewProps, BarcodeScanResult } from '@ankhorage/zora';

import {
  BARCODE_SCANNER_TYPES,
  mapPermissionStatusToCameraPermissionStatus,
} from './barcodeScanRuntime';
import type { ExpoBarcodeScannerAdapterProps } from './ExpoBarcodeScannerAdapter';

const SCAN: BarcodeScanningResult = {
  bounds: { origin: { x: 0, y: 0 }, size: { height: 0, width: 0 } },
  cornerPoints: [],
  data: '4006381333931',
  type: 'ean13',
};

describe('Expo barcode adapter scan callback compatibility', () => {
  it('keeps Expo Camera-typed callbacks valid at the adapter boundary', () => {
    const received: BarcodeScanningResult[] = [];
    const callback: NonNullable<CameraViewProps['onBarcodeScanned']> = (result) => {
      received.push(result);
    };
    const props: ExpoBarcodeScannerAdapterProps = {
      onBarcodeScanned: callback,
      permissionStatus: 'granted',
    };

    props.onBarcodeScanned?.(SCAN);

    expect(received).toEqual([SCAN]);
  });

  it('accepts ZORA scan callbacks and delivers the Expo Camera payload to them', () => {
    const received: BarcodeScanResult[] = [];
    const callback: NonNullable<BarcodeScannerViewProps['onBarcodeScanned']> = (result) => {
      received.push(result);
    };
    const props: ExpoBarcodeScannerAdapterProps = {
      onBarcodeScanned: callback,
      permissionStatus: 'granted',
    };

    props.onBarcodeScanned?.(SCAN);

    expect(received).toEqual([SCAN]);
  });

  it('accepts every prop the canonical registry passes to BarcodeScannerView', () => {
    const acceptsRegistryProps: BarcodeScannerViewProps extends ExpoBarcodeScannerAdapterProps
      ? true
      : false = true;

    expect(acceptsRegistryProps).toBe(true);
  });
});

describe('Expo barcode adapter configuration', () => {
  it('maps permission states into the ZORA camera permission surface', () => {
    expect(mapPermissionStatusToCameraPermissionStatus('unknown', false)).toBe('unknown');
    expect(mapPermissionStatusToCameraPermissionStatus('granted', false)).toBe('granted');
    expect(mapPermissionStatusToCameraPermissionStatus('denied', false)).toBe('denied');
    expect(mapPermissionStatusToCameraPermissionStatus('blocked', true)).toBe('requesting');
  });

  it('configures the Expo camera for the capability-supported barcode formats', () => {
    expect(BARCODE_SCANNER_TYPES).toEqual([
      'aztec',
      'codabar',
      'code39',
      'code93',
      'code128',
      'datamatrix',
      'ean13',
      'ean8',
      'itf14',
      'pdf417',
      'qr',
      'upc_a',
      'upc_e',
    ]);
  });
});
