import React from 'react';
import { View } from 'react-native';

import type { PictureProps } from './Picture';

/** The same as Picture.tsx, done by the browser: it crops before the page has been measured. */
export function Picture({ source, crop, isFaded, isFirst = false, onError, style, children }: PictureProps) {
  const { at, zoom = 1, mirrored } = crop ?? { at: [50, 50] as const };
  const position = `${at[0]}% ${at[1]}%`;
  const address = typeof source === 'string' ? source : (source as { uri?: string }).uri;

  return (
    <View aria-hidden pointerEvents="none" style={[{ overflow: 'hidden' }, style, mirrored ? { transform: [{ scaleX: -1 }] } : null]}>
      <img
        key={address}
        alt=""
        src={address}
        decoding="async"
        draggable={false}
        fetchPriority={isFirst ? 'high' : 'auto'}
        loading={isFirst ? 'eager' : 'lazy'}
        onError={(event) => {
          // An empty frame is better than the browser's torn picture.
          event.currentTarget.style.visibility = 'hidden';
          onError?.();
        }}
        style={{
          display: 'block',
          filter: isFaded ? 'grayscale(1) contrast(.85) opacity(.8)' : undefined,
          height: '100%',
          left: 0,
          objectFit: 'cover',
          objectPosition: position,
          position: 'absolute',
          top: 0,
          transform: zoom === 1 ? undefined : `scale(${zoom})`,
          transformOrigin: position,
          width: '100%',
        }}
      />
      {children}
    </View>
  );
}

export type { Crop, PictureProps } from './Picture';
