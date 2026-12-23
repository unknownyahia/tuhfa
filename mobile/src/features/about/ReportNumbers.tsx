import React from 'react';
import { StyleSheet, View } from 'react-native';

import { useCopy, type CopyKey } from '../../i18n/copy';
import { useTheme } from '../../ui/theme';
import { T } from '../../ui/T';
import { useOpenNumbers } from '../config/useOpenNumbers';

/** How reports were answered in the last days. The staff and everyone else read the same numbers. */
export function ReportNumbers() {
  const c = useCopy();
  const numbers = useOpenNumbers();
  if (!numbers) {
    return null;
  }
  const { reports, secondLooks, days } = numbers;
  const rows: Array<[CopyKey, number]> = [
    ['how.received', reports.received],
    ['how.answered', reports.answered],
    ['how.withinDay', reports.withinDay],
    ['how.hidden', reports.hidden],
    ['how.corrected', reports.corrected],
    ['how.kept', reports.kept],
    ['how.secondLooks', secondLooks.asked],
    ['how.changed', secondLooks.changed],
  ];
  return (
    <View>
      <T kind="label" heading={3} style={styles.title}>
        {c('how.lastDays', { days })}
      </T>
      <Lines rows={rows.map(([key, count]) => ({ key, label: c(key), value: String(count) }))} />
    </View>
  );
}

/** Words on one side, a number on the other. Read out together. */
export function Lines({ rows }: { rows: Array<{ key: string; label: string; value: string }> }) {
  const theme = useTheme();
  return (
    <View role="list">
      {rows.map(({ key, label, value }, index) => (
        <View key={key} role="listitem" style={[styles.line, index === rows.length - 1 ? null : { borderBottomColor: theme.line, borderBottomWidth: 1 }]}>
          <T style={styles.grow}>{label}</T>
          <T kind="strong">{value}</T>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  title: { marginBottom: 2 },
  line: { alignItems: 'center', flexDirection: 'row', gap: 16, minHeight: 46, paddingVertical: 8 },
  grow: { flex: 1, minWidth: 0 },
});
