import React from 'react';
import { StatusBar } from 'react-native';
import { useIsFocused } from '@react-navigation/native';

import { useTheme } from './theme';

/** The phone's own clock and battery, readable on whatever is behind them. */
export function StatusStyle({ onPicture = false }: { onPicture?: boolean }) {
  const { isNight } = useTheme();
  const isFocused = useIsFocused();
  return isFocused ? <StatusBar translucent backgroundColor="transparent" barStyle={onPicture || isNight ? 'light-content' : 'dark-content'} /> : null;
}
