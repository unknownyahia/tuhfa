import React from 'react';
import { StyleSheet } from 'react-native';

import type { IconName } from './icons';
import { Icon } from './Icon';
import { Press, type PressProps } from './Press';
import { TOUCH, useTheme } from './theme';
import { T } from './T';

type ChipProps = Omit<PressProps, 'children' | 'style'> & {
  label: string;
  icon?: IconName;
  isOn?: boolean;
  /** `remove` takes a filter away, `open` shows a list to choose from. */
  end?: 'remove' | 'open';
  height?: number;
};

export function Chip({ label, icon, isOn = false, end, height = TOUCH, ...props }: ChipProps) {
  const theme = useTheme();
  const ink = isOn ? 'ground' : 'ink';

  return (
    <Press
      accessibilityLabel={label}
      {...props}
      hitSlop={(TOUCH - height) / 2}
      style={[
        styles.chip,
        {
          backgroundColor: isOn ? theme.ink : theme.shell,
          borderRadius: height / 2,
          minHeight: height,
          paddingEnd: end ? 12 : 18,
          paddingStart: icon ? 12 : 18,
        },
      ]}
    >
      {icon ? <Icon name={icon} size={22} tone={isOn ? ink : 'sea'} weight={1.7} /> : null}
      <T kind="label" tone={ink}>
        {label}
      </T>
      {end ? <Icon name={end === 'remove' ? 'close' : 'down'} size={16} tone={isOn ? ink : 'ink3'} /> : null}
    </Press>
  );
}

const styles = StyleSheet.create({
  chip: { alignItems: 'center', flexDirection: 'row', gap: 8 },
});
