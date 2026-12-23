import React from 'react';
import { StyleSheet, View } from 'react-native';

import { useTheme } from '../../ui/theme';

export function YouAreHere() {
  const theme = useTheme();
  return (
    <View style={styles.halo}>
      <View style={[styles.dot, { backgroundColor: theme.sea }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  halo: { alignItems: 'center', backgroundColor: 'rgba(14, 107, 117, 0.22)', borderRadius: 18, height: 36, justifyContent: 'center', width: 36 },
  dot: { borderColor: '#FFFFFF', borderRadius: 10, borderWidth: 3, height: 20, width: 20 },
});
