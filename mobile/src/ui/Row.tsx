import React from 'react';
import { StyleSheet, View } from 'react-native';

import { Icon } from './Icon';
import type { IconName } from './icons';
import { Press } from './Press';
import { useTheme } from './theme';
import { T } from './T';

type RowProps = {
  label: string;
  hint?: string;
  /** A switch or a small button. Without one the whole row is pressed. */
  end?: React.ReactNode;
  icon?: IconName;
  onPress?: () => void;
  to?: string;
  isLink?: boolean;
  isBusy?: boolean;
  isLast?: boolean;
};

/** One line of the settings: what it is, what it does, and where it leads. */
export function Row({ label, hint, end, icon = 'next', onPress, to, isLink, isBusy, isLast = false }: RowProps) {
  const theme = useTheme();
  const style = [styles.row, isLast ? null : { borderBottomColor: theme.line, borderBottomWidth: 1 }];
  const words = (
    <View style={styles.words}>
      <T kind="label" size={16}>
        {label}
      </T>
      {hint ? (
        <T kind="caption" tone="ink3">
          {hint}
        </T>
      ) : null}
    </View>
  );

  if (!onPress) {
    return (
      <View style={style}>
        {words}
        {end}
      </View>
    );
  }
  return (
    <Press to={to} accessibilityRole={isLink ? 'link' : undefined} disabled={isBusy} onPress={onPress} style={style}>
      {words}
      <Icon name={icon} size={icon === 'next' ? 20 : 22} tone={icon === 'next' ? 'ink3' : 'sea'} />
    </Press>
  );
}

const styles = StyleSheet.create({
  row: { alignItems: 'center', flexDirection: 'row', gap: 14, minHeight: 60, paddingVertical: 10 },
  words: { flex: 1, minWidth: 0 },
});
