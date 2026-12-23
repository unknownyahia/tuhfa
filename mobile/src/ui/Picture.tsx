import React from 'react';
import { Image, StyleSheet, View, type ImageSourcePropType, type LayoutChangeEvent, type StyleProp, type ViewStyle } from 'react-native';

import { LEFT_TO_RIGHT } from './DirectionRoot';

export type Crop = {
  /** The point of the picture to keep in view, in percent from the left and the top. */
  at: readonly [number, number];
  /** 1 shows as much as fits. 2 shows a detail. */
  zoom?: number;
  mirrored?: boolean;
};

export type PictureProps = {
  source: ImageSourcePropType;
  /** Width divided by height of the file. */
  ratio: number;
  crop?: Crop;
  /** Grey and quiet, for something that is over. */
  isFaded?: boolean;
  /** The picture a page opens with. In browsers it is fetched first, and all others only when they come near. */
  isFirst?: boolean;
  onError?: () => void;
  /** Gives the frame its size and corners. */
  style?: StyleProp<ViewStyle>;
  /** Lies over the picture and is mirrored with it. */
  children?: React.ReactNode;
};

const CENTRE: Crop = { at: [50, 50] };

/**
 * A picture that fills its frame, cropped where we say. Decoration: the words beside it carry the
 * meaning, so screen readers skip it. Browsers do this with `object-fit`: see Picture.web.tsx.
 */
export function Picture({ source, ratio, crop = CENTRE, isFaded, onError, style, children }: PictureProps) {
  const [frame, setFrame] = React.useState<{ width: number; height: number } | null>(null);
  const measure = ({ nativeEvent: { layout } }: LayoutChangeEvent) => {
    if (layout.width !== frame?.width || layout.height !== frame.height) {
      setFrame({ width: layout.width, height: layout.height });
    }
  };

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      pointerEvents="none"
      onLayout={measure}
      // In Arabic too: an iPhone would count `left` from the right.
      style={[LEFT_TO_RIGHT, styles.frame, style, crop.mirrored ? styles.mirrored : null]}
    >
      {frame ? (
        <Image source={source} onError={onError} resizeMode="cover" fadeDuration={150} style={[place(frame, ratio, crop), isFaded ? styles.faded : null]} />
      ) : null}
      {children}
    </View>
  );
}

function place(frame: { width: number; height: number }, ratio: number, { at, zoom = 1 }: Crop) {
  const width = Math.max(frame.width, frame.height * ratio) * zoom;
  const height = width / ratio;
  return {
    position: 'absolute' as const,
    height,
    width,
    left: ((frame.width - width) * at[0]) / 100,
    top: ((frame.height - height) * at[1]) / 100,
  };
}

const styles = StyleSheet.create({
  frame: { overflow: 'hidden' },
  mirrored: { transform: [{ scaleX: -1 }] },
  faded: { opacity: 0.45 },
});
