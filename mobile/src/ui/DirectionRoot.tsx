import React from 'react';
import { Platform, View } from 'react-native';

import type { Direction } from '../i18n';

/**
 * Turns everything inside it around for Arabic, at once and without restarting the app.
 * Below it, write layouts once: `flexDirection: 'row'` and start/end, never left/right.
 *
 * Phones read the `direction` style, browsers read `dir`. A Modal needs its own one, because it is
 * drawn outside the app's tree.
 */
export function DirectionRoot({ direction, children }: React.PropsWithChildren<{ direction: Direction }>) {
  const browser = Platform.OS === 'web' ? ({ dir: direction } as object) : null;
  return (
    <View {...browser} style={{ direction, flex: 1 }}>
      {children}
    </View>
  );
}

/**
 * For what never turns around, such as a map: west is always on the left.
 * Use it as it is, because `StyleSheet.create` in the browser drops `direction`.
 */
export const LEFT_TO_RIGHT = { direction: 'ltr' } as const;
