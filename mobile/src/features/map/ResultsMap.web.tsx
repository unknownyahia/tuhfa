import React from 'react';
import { StyleSheet, View } from 'react-native';

import { onDemand } from '../../ui/onDemand.web';
import { useTheme } from '../../ui/theme';
import type { ResultsMapHandle, ResultsMapProps } from './model';

function Water() {
  return <View style={[StyleSheet.absoluteFill, { backgroundColor: useTheme().water }]} />;
}

/** The map library is a large download, so it waits until someone looks at a map. */
export const ResultsMap = onDemand<ResultsMapProps & React.RefAttributes<ResultsMapHandle>>(
  async () => (await import('./LeafletMap')).LeafletMap,
  <Water />
);
