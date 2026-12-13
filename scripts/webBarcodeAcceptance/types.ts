export interface BarcodeAcceptanceScenario {
  readonly asset: string;
  readonly generator: string;
  readonly type: 'ean8' | 'ean13' | 'qr';
  readonly value: string;
}

export interface BarcodeAcceptanceImage {
  readonly data: Uint8Array;
  readonly height: number;
  readonly width: number;
}

interface CanonicalBarcodeResult {
  readonly value: string;
  readonly type?: string;
}

export interface BarcodeAcceptanceWindow extends Window {
  __ankhorageScans: CanonicalBarcodeResult[];
}
