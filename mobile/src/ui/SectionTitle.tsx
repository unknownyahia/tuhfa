import React from 'react';
import { StyleSheet, View } from 'react-native';

import { TextButton } from './Button';
import { H } from './T';

type SectionTitleProps = { children: string; action?: string; to?: string; onAction?: () => void };

/** A heading, and across from it the way to more of the same. */
export function SectionTitle({ children, action, to, onAction }: SectionTitleProps) {
  return (
    <View style={styles.row}>
      <H style={styles.title}>{children}</H>
      {action ? <TextButton label={action} accessibilityLabel={`${action}: ${children}`} to={to} onPress={onAction} style={styles.action} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { alignItems: 'center', flexDirection: 'row', gap: 16, justifyContent: 'space-between' },
  title: { flex: 1 },
  // Easy to hit without pushing the heading away from what follows.
  action: { marginVertical: -7 },
});
