import React from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { useLocalization } from '../../context/LocalizationContext';
import type { Daylight } from '../../shared';
import { Picture } from '../../ui/Picture';
import { Defs, RadialGradient, Rect, Stop, Svg } from '../../ui/svg';
import { useSvgId } from '../../ui/useSvgId';
import { TALL, WIDE } from './bayPictures';

type BayProps = {
  light: Daylight;
  isWide?: boolean;
  /** Where to look when the frame has another shape, in percent. */
  at?: readonly [number, number];
  /** How much the sky behind the words is darkened, 0 to 1. */
  shade?: number;
  /** False when it does not open the page. */
  isFirst?: boolean;
  style?: StyleProp<ViewStyle>;
};

const SHADE: Record<Daylight, string | null> = { dawn: '#1D3A50', day: '#0A4A56', dusk: '#26284A', night: null };

/** A soft shadow behind the words, on the side away from the sun, so white text stays readable. */
function Shade({ light, strength, isWide }: { light: Daylight; strength: number; isWide: boolean }) {
  const id = useSvgId();
  const color = SHADE[light];
  if (!color) {
    return null;
  }
  return (
    <View style={StyleSheet.absoluteFill}>
      <Svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none">
        <Defs>
          <RadialGradient id={id} cx="50%" cy="50%" r="50%">
            <Stop offset="0.5" stopColor={color} stopOpacity={strength} />
            <Stop offset="1" stopColor={color} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        {/* The sun of the wide day picture stands at two thirds. The shadow ends before it. */}
        <Rect x={-40} y={-12} width={isWide && light === 'day' ? 100 : 130} height={78} fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}

export function Bay({ light, isWide = false, at = [50, 100], shade = 0, isFirst = true, style }: BayProps) {
  const { direction } = useLocalization();
  return (
    <Picture
      source={(isWide ? WIDE : TALL)[light]}
      ratio={isWide ? 2 : 1170 / 1212}
      crop={{ at, mirrored: direction === 'rtl' }}
      isFirst={isFirst}
      style={style}
    >
      {shade > 0 ? <Shade light={light} strength={shade} isWide={isWide} /> : null}
    </Picture>
  );
}
