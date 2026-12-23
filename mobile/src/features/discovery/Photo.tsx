import React from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';

import { Picture } from '../../ui/Picture';
import { radius } from '../../ui/theme';

/** Very tall and very wide photos are cropped a little, so that the words stay near. */
const [TALLEST, WIDEST] = [0.75, 1.9];

type PhotoProps = {
  url: string;
  ratio: number | null;
  /** Read by screen readers. Leave it out where the words beside it already say enough. */
  label?: string;
  maxHeight?: number;
  /** For a frame of a fixed size. */
  style?: StyleProp<ViewStyle>;
};

/** A photo someone added. Without a connection there is no empty frame, only the words. */
export function Photo({ url, ratio, label, maxHeight = 560, style }: PhotoProps) {
  const [failedUrl, setFailedUrl] = React.useState<string | null>(null);
  if (failedUrl === url) {
    return null;
  }

  const shape = Math.min(WIDEST, Math.max(TALLEST, ratio ?? 4 / 3));
  return (
    <View accessible={Boolean(label)} accessibilityRole={label ? 'image' : undefined} accessibilityLabel={label}>
      <Picture
        source={{ uri: url }}
        ratio={ratio ?? shape}
        onError={() => setFailedUrl(url)}
        style={style ?? { aspectRatio: shape, borderRadius: radius.md, maxHeight, width: '100%' }}
      />
    </View>
  );
}
