import React from 'react';
import { ScrollView, type ScrollViewProps } from 'react-native';

import { useLocalization } from '../context/LocalizationContext';

/**
 * A row that scrolls sideways. A plain one would also take whatever height the page has left. In the other language it
 * is a new row: Android keeps the old position, and then it would open at its end.
 */
export function Shelf({ style, ...props }: ScrollViewProps) {
  const { direction } = useLocalization();
  return <ScrollView key={direction} horizontal showsHorizontalScrollIndicator={false} {...props} style={[{ flexGrow: 0 }, style]} />;
}
