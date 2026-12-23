import React from 'react';

import { useLocalization } from '../../context/LocalizationContext';
import { say } from '../../i18n/copy';
import type { LocalPhoto, PhotoSource } from '../../services/photo';
import { pickPhoto } from '../../services/photoPicker';
import type { PhotoTarget } from '../../services/photoService';
import type { PhotoChange } from '../../shared';

type Shown = { uri: string; ratio: number | null };

/** The photo of something that is being written. `stored` is the one it already has. */
export function usePhoto(stored: Shown | null = null) {
  const { language } = useLocalization();
  /** Undefined: as it was. Null: taken away. */
  const [picked, setPicked] = React.useState<LocalPhoto | null | undefined>(undefined);
  const [error, setError] = React.useState<string | null>(null);
  const shown: Shown | null = picked === undefined ? stored : picked;
  const startOver = React.useCallback(() => {
    setError(null);
    setPicked(undefined);
  }, []);

  return {
    shown,
    error,
    choose: async (source: PhotoSource) => {
      setError(null);
      try {
        const photo = await pickPhoto(source);
        if (photo) {
          setPicked(photo);
        }
      } catch {
        setError(say(source === 'camera' ? 'photo.noCamera' : 'photo.cannotOpen', language));
      }
    },
    remove: () => setPicked(null),
    startOver,
    /** Sends a new photo ahead. What this returns goes to the backend as `photoId`. */
    send: async (target: PhotoTarget): Promise<PhotoChange | undefined> => {
      if (!picked) {
        return picked;
      }
      // Fetched when it is needed: most visits never add a photo.
      const { sendPhoto } = await import('../../services/photoService');
      return sendPhoto(picked, target);
    },
  };
}
