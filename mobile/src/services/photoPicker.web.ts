import { createRequestId } from '../repositories/apiClient';
import type { LocalPhoto, PhotoSource } from './photo';

/** One button: a phone's browser asks by itself whether to use the camera. */
export const PHOTO_SOURCES: readonly PhotoSource[] = ['library'];

const LONGEST_SIDE = 2000;

function chooseFile(): Promise<File | null> {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.hidden = true;
    const finish = () => {
      input.remove();
      resolve(input.files?.[0] ?? null);
    };
    input.addEventListener('change', finish);
    input.addEventListener('cancel', finish);
    document.body.append(input);
    input.click();
  });
}

/** Null when the person changed their mind. Throws when the browser cannot open the file. */
export async function pickPhoto(_source: PhotoSource): Promise<LocalPhoto | null> {
  const file = await chooseFile();
  if (!file) {
    return null;
  }

  // Drawn again here, so that a large photo is quick to send and leaves its hidden details behind.
  const picture = await createImageBitmap(file);
  const scale = Math.min(1, LONGEST_SIDE / Math.max(picture.width, picture.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(picture.width * scale);
  canvas.height = Math.round(picture.height * scale);
  const pen = canvas.getContext('2d');
  if (!pen) {
    throw new Error('No canvas');
  }
  // A see-through picture would turn black as a JPEG.
  pen.fillStyle = '#FFFFFF';
  pen.fillRect(0, 0, canvas.width, canvas.height);
  pen.drawImage(picture, 0, 0, canvas.width, canvas.height);
  picture.close();

  const blob = await new Promise<Blob | null>((resolve) => {
    canvas.toBlob(resolve, 'image/jpeg', 0.85);
  });
  if (!blob) {
    throw new Error('No picture');
  }
  return { id: createRequestId(), uri: URL.createObjectURL(blob), ratio: canvas.width / canvas.height, type: blob.type, load: async () => blob };
}
