import React from 'react';
import { StyleSheet, View } from 'react-native';

import { useCopy } from '../../i18n/copy';
import type { PhotoSource } from '../../services/photo';
import { PHOTO_SOURCES } from '../../services/photoPicker';
import { IconButton, TextButton } from '../../ui/Button';
import type { IconName } from '../../ui/icons';
import { T } from '../../ui/T';
import { useFlags } from '../config/PublicConfigContext';
import { Photo } from '../discovery/Photo';
import type { usePhoto } from './usePhoto';

const WAYS: Record<PhotoSource, { icon: IconName; label: 'photo.take' | 'photo.add' }> = {
  camera: { icon: 'camera', label: 'photo.take' },
  library: { icon: 'photo', label: 'photo.add' },
};

/** Add a photo, see it, take it away again. Nothing is sent before the rest is. */
export function PhotoField({ photo, disabled = false }: { photo: ReturnType<typeof usePhoto>; disabled?: boolean }) {
  const c = useCopy();
  const { photos } = useFlags();
  const { shown } = photo;

  if (shown) {
    return (
      <View style={styles.stack}>
        <View>
          <Photo url={shown.uri} ratio={shown.ratio} maxHeight={320} label={c('photo.yours')} />
          <IconButton icon="close" label={c('photo.remove')} look="float" disabled={disabled} onPress={photo.remove} style={styles.remove} />
        </View>
        <T kind="caption" tone="ink3">
          {c('photo.promise')}
        </T>
      </View>
    );
  }
  if (!photos) {
    return null;
  }
  return (
    <View>
      <View style={styles.ways}>
        {PHOTO_SOURCES.map((source) => (
          <TextButton key={source} label={c(WAYS[source].label)} icon={WAYS[source].icon} tone="sea" disabled={disabled} onPress={() => void photo.choose(source)} />
        ))}
      </View>
      {photo.error ? (
        <T kind="caption" tone="danger" accessibilityLiveRegion="polite">
          {photo.error}
        </T>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { gap: 8 },
  remove: { end: 10, position: 'absolute', top: 10 },
  ways: { columnGap: 24, flexDirection: 'row', flexWrap: 'wrap' },
});
