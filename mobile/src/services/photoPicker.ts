import { launchCamera, launchImageLibrary, type CameraOptions } from 'react-native-image-picker';

import { createRequestId } from '../repositories/apiClient';
import type { LocalPhoto, PhotoSource } from './photo';

export const PHOTO_SOURCES: readonly PhotoSource[] = ['camera', 'library'];

/** `compatible` turns the iPhone's own format into JPEG. The backend draws it once more. */
const OPTIONS: CameraOptions = { mediaType: 'photo', maxWidth: 2000, maxHeight: 2000, quality: 0.8, assetRepresentationMode: 'compatible' };

/** Null when the person changed their mind. Browsers: see photoPicker.web.ts. */
export async function pickPhoto(source: PhotoSource): Promise<LocalPhoto | null> {
  const answer = await (source === 'camera' ? launchCamera(OPTIONS) : launchImageLibrary({ ...OPTIONS, selectionLimit: 1 }));
  if (answer.didCancel) {
    return null;
  }
  const picture = answer.assets?.[0];
  if (!picture?.uri || !picture.width || !picture.height) {
    throw new Error(answer.errorMessage ?? answer.errorCode ?? 'No picture');
  }
  const { uri, width, height, type } = picture;
  return { id: createRequestId(), uri, ratio: width / height, type: type ?? 'image/jpeg', load: async () => (await fetch(uri)).blob() };
}
