import React from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import type { IconName } from './icons';
import { Icon } from './Icon';
import { Pearls } from './Pearls';
import { Press, type PressProps } from './Press';
import { floating, TOUCH, useTheme, type Palette } from './theme';
import { T, type Tone } from './T';

type ButtonTone = 'primary' | 'quiet' | 'line' | 'text' | 'danger' | 'light';

const TEXT_TONE: Record<ButtonTone, Tone> = {
  primary: 'white',
  quiet: 'ink',
  line: 'ink',
  text: 'accent',
  danger: 'danger',
  light: 'ink',
};

function background(tone: ButtonTone, theme: Palette): ViewStyle {
  switch (tone) {
    case 'primary':
      return { backgroundColor: theme.fill };
    case 'quiet':
      return { backgroundColor: theme.shell };
    case 'line':
      return { borderColor: theme.line, borderWidth: 1.5 };
    case 'danger':
      return { backgroundColor: theme.dangerSoft };
    case 'light':
      return { backgroundColor: theme.float, ...floating(theme) };
    default:
      return {};
  }
}

type ButtonProps = Omit<PressProps, 'children' | 'style'> & {
  label: string;
  tone?: ButtonTone;
  icon?: IconName;
  loading?: boolean;
  /** Takes the whole width. Off for buttons that stand in a row. */
  full?: boolean;
  height?: number;
  style?: StyleProp<ViewStyle>;
};

export function Button({ label, tone = 'primary', icon, loading = false, full = true, height = 52, disabled, style, ...props }: ButtonProps) {
  const theme = useTheme();
  const isOff = Boolean(disabled) || loading;

  return (
    <Press
      accessibilityLabel={label}
      accessibilityState={{ disabled: isOff, busy: loading }}
      {...props}
      disabled={isOff}
      style={[
        styles.button,
        { borderRadius: height / 2, minHeight: height, paddingHorizontal: tone === 'text' ? 8 : 22 },
        background(tone, theme),
        full ? styles.full : styles.fit,
        disabled && !loading ? styles.off : null,
        style,
      ]}
    >
      {loading ? <Pearls tone={TEXT_TONE[tone]} /> : icon ? <Icon name={icon} size={21} tone={TEXT_TONE[tone]} /> : null}
      <T kind="strong" tone={TEXT_TONE[tone]} align="center" style={styles.label}>
        {label}
      </T>
    </Press>
  );
}

type IconButtonProps = Omit<PressProps, 'children' | 'style'> & {
  icon: IconName;
  /** Read by screen readers. Icons alone say nothing to them. */
  label: string;
  /** `float` lies on a picture or a map, `shell` on the page. */
  look?: 'float' | 'shell' | 'plain' | 'primary';
  /** Filled in. The label must say what a press does now, such as "Remove from saved". */
  isOn?: boolean;
  tone?: Tone;
  size?: number;
  /** A dot for something new. */
  dot?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function IconButton({ icon, label, look = 'shell', isOn, tone, size = TOUCH, dot = false, style, ...props }: IconButtonProps) {
  const theme = useTheme();
  const color: Tone = tone ?? (look === 'primary' ? 'white' : isOn ? 'accent' : 'ink');
  const paint: Record<NonNullable<IconButtonProps['look']>, ViewStyle> = {
    float: { backgroundColor: theme.float, ...floating(theme) },
    shell: { backgroundColor: theme.shell },
    plain: {},
    primary: { backgroundColor: theme.fill },
  };

  return (
    <Press
      accessibilityLabel={label}
      {...props}
      style={[styles.icon, { borderRadius: size / 2, height: size, width: size }, paint[look], props.disabled ? styles.off : null, style]}
    >
      <Icon name={icon} size={size >= 52 ? 24 : 22} tone={color} filled={isOn} />
      {dot ? <View style={[styles.dot, { backgroundColor: theme.accent, borderColor: look === 'float' ? theme.float : theme.shell }]} /> : null}
    </Press>
  );
}

/** A quiet line of text that does something, such as "See all". */
export function TextButton({ label, tone = 'accent', icon, style, ...props }: Omit<PressProps, 'children' | 'style'> & { label: string; tone?: Tone; icon?: IconName; style?: StyleProp<ViewStyle> }) {
  return (
    <Press accessibilityLabel={label} hitSlop={6} {...props} style={[styles.text, style]}>
      {icon ? <Icon name={icon} size={20} tone={tone} /> : null}
      <T kind="label" tone={tone}>
        {label}
      </T>
    </Press>
  );
}

const styles = StyleSheet.create({
  button: { alignItems: 'center', flexDirection: 'row', gap: 10, justifyContent: 'center', paddingVertical: 8 },
  full: { alignSelf: 'stretch' },
  fit: { alignSelf: 'flex-start' },
  label: { flexShrink: 1 },
  off: { opacity: 0.5 },
  icon: { alignItems: 'center', justifyContent: 'center' },
  dot: { borderRadius: 7, borderWidth: 2, height: 14, position: 'absolute', end: 7, top: 6, width: 14 },
  text: { alignItems: 'center', flexDirection: 'row', gap: 8, minHeight: TOUCH },
});
