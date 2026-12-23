import React from 'react';
import { StyleSheet, View } from 'react-native';

import { useCopy } from '../../i18n/copy';
import { CONTENT_RULES, type ContentRule } from '../../shared';
import { Chip } from '../../ui/Chip';
import { T } from '../../ui/T';

/** Which rule something breaks. Whoever wrote it reads the same rule in their notifications. */
export function RulePicker({ value, onChange }: { value: ContentRule | null; onChange: (rule: ContentRule) => void }) {
  const c = useCopy();
  return (
    <View style={styles.stack}>
      <T kind="label">{c('staff.rule')}</T>
      <View accessibilityRole="radiogroup" accessibilityLabel={c('staff.rule')} style={styles.rules}>
        {CONTENT_RULES.map((rule) => (
          <Chip
            key={rule}
            label={c(`report.reason.${rule}`)}
            isOn={rule === value}
            height={40}
            accessibilityRole="radio"
            accessibilityState={{ checked: rule === value }}
            onPress={() => onChange(rule)}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { gap: 10 },
  rules: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
