import { Image, type ImageRef } from 'expo-image';
import { type ImageURISource, PixelRatio } from 'react-native';

/*** Load native marker artwork at the pixel dimensions required by the published Maps contract. */
export function loadExpoRuntimeNativeMapMarkerImageAsync(
  source: ImageURISource | number | string,
): Promise<ImageRef> {
  const maximumDimension = MAP_MARKER_IMAGE_SIZE * PixelRatio.get();
  return Image.loadAsync(source, { maxHeight: maximumDimension, maxWidth: maximumDimension });
}

const MAP_MARKER_IMAGE_SIZE = 50;
