import React from 'react';
import { StyleSheet, View } from 'react-native';

import { Icon } from './Icon';
import { Press } from './Press';
import { floating, TOUCH, useTheme } from './theme';
import { T } from './T';

/** On or off, at once. */
export function Toggle({ label, value, onChange, disabled }: { label: string; value: boolean; onChange: (next: boolean) => void; disabled?: boolean }) {
  const theme = useTheme();
  return (
    <Press
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityState={{ checked: value, disabled }}
      disabled={disabled}
      hitSlop={5}
      onPress={() => onChange(!value)}
      style={[styles.track, { alignItems: value ? 'flex-end' : 'flex-start', backgroundColor: value ? theme.sea : theme.isNight ? '#3B6069' : '#B9CCC9' }]}
    >
      <View style={styles.knob} />
    </Press>
  );
}

type Option<Id extends string> = { id: Id; label: string };

/** Two or three choices side by side. */
export function Segments<Id extends string>({ label, options, value, onChange }: { label: string; options: ReadonlyArray<Option<Id>>; value: Id; onChange: (id: Id) => void }) {
  const theme = useTheme();
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label} style={[styles.segments, { backgroundColor: theme.shell }]}>
      {options.map((option) => {
        const isOn = option.id === value;
        return (
          <Press
            key={option.id}
            accessibilityRole="radio"
            accessibilityLabel={option.label}
            accessibilityState={{ checked: isOn }}
            onPress={() => onChange(option.id)}
            style={[styles.segment, isOn ? [{ backgroundColor: theme.float }, floating(theme, 'low')] : null]}
          >
            <T kind="strong" tone={isOn ? 'ink' : 'ink3'} align="center">
              {option.label}
            </T>
          </Press>
        );
      })}
    </View>
  );
}

/** One of several, each on its own line. */
export function RadioList<Id extends string>({ label, options, value, onChange }: { label: string; options: ReadonlyArray<Option<Id>>; value: Id | null; onChange: (id: Id) => void }) {
  const theme = useTheme();
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label}>
      {options.map((option, index) => {
        const isOn = option.id === value;
        return (
          <Press
            key={option.id}
            accessibilityRole="radio"
            accessibilityLabel={option.label}
            accessibilityState={{ checked: isOn }}
            onPress={() => onChange(option.id)}
            style={[styles.radio, index > 0 ? { borderTopColor: theme.line, borderTopWidth: 1 } : null]}
          >
            <View style={[styles.circle, isOn ? { borderColor: theme.fill, borderWidth: 7 } : { borderColor: theme.ink3, borderWidth: 2 }]} />
            <T kind="lead" style={styles.grow}>
              {option.label}
            </T>
          </Press>
        );
      })}
    </View>
  );
}

/** A box to tick. `children` is the sentence beside it, which may hold links. */
export function Checkbox({ label, value, onChange, children }: React.PropsWithChildren<{ label: string; value: boolean; onChange: (next: boolean) => void }>) {
  const theme = useTheme();
  return (
    <View style={styles.check}>
      <Press
        accessibilityRole="checkbox"
        accessibilityLabel={label}
        accessibilityState={{ checked: value }}
        hitSlop={10}
        onPress={() => onChange(!value)}
        style={[styles.tick, value ? { backgroundColor: theme.fill, borderColor: theme.fill } : { borderColor: theme.ink3 }]}
      >
        {value ? <Icon name="check" size={17} tone="white" weight={3} /> : null}
      </Press>
      <View style={styles.grow}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  track: { borderRadius: 17, height: 34, justifyContent: 'center', padding: 4, width: 56 },
  knob: { backgroundColor: '#FFFFFF', borderRadius: 13, height: 26, width: 26 },
  segments: { borderRadius: 28, flexDirection: 'row', gap: 4, padding: 4 },
  segment: { alignItems: 'center', borderRadius: 24, flex: 1, justifyContent: 'center', minHeight: 48 },
  radio: { alignItems: 'center', flexDirection: 'row', gap: 14, minHeight: 52 },
  circle: { borderRadius: 12, height: 24, width: 24 },
  grow: { flex: 1, minWidth: 0 },
  check: { alignItems: 'flex-start', flexDirection: 'row', gap: 14, minHeight: TOUCH },
  tick: { alignItems: 'center', borderRadius: 8, borderWidth: 2, height: 26, justifyContent: 'center', width: 26 },
});
