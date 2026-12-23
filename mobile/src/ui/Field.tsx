import React from 'react';
import { Platform, StyleSheet, TextInput, View, type TextInputProps, type TextStyle } from 'react-native';

import { useLocalization } from '../context/LocalizationContext';
import { directionOf, type Direction } from '../i18n';
import { useCopy } from '../i18n/copy';
import { FACES } from './fonts';
import type { IconName } from './icons';
import { Icon } from './Icon';
import { IconButton } from './Button';
import { radius, useTheme } from './theme';
import { T } from './T';

/**
 * The side a text box starts on. Unlike Text, a text box does not turn "left" around by itself in
 * Arabic, on iOS or on Android, so this names the real side.
 */
export function useInputDirection(value: string, fixed?: Direction) {
  const { direction } = useLocalization();
  const own = fixed ?? directionOf(value, direction);
  const style: TextStyle = { textAlign: own === 'rtl' ? 'right' : 'left', writingDirection: own };
  return { style, web: Platform.OS === 'web' ? ({ dir: own } as object) : null };
}

/** The box around the text shows the focus, so app.css draws no second ring inside it. */
export const INSIDE_BOX = Platform.OS === 'web' ? ({ dataSet: { boxed: true } } as object) : null;

/** The name of a box whose placeholder says the same. An iPhone reads both while the box is empty, so then it has none. */
export function nameOnce(name: string, value: string) {
  return Platform.OS === 'ios' && value === '' ? undefined : name;
}

type FieldProps = Omit<TextInputProps, 'style'> & {
  label: string;
  value: string;
  icon?: IconName;
  hint?: string | null;
  error?: string | null;
  /** It stands on a quiet box, so it takes the colour of the page to be seen there. */
  onShell?: boolean;
  /** Emails, links and codes read left to right in both languages. */
  dir?: Direction;
};

/** A labelled text box. What people write decides which way it reads. */
export const Field = React.forwardRef<TextInput, FieldProps>(function Field(
  { label, icon, hint, error, onShell = false, dir, multiline, secureTextEntry, value, onFocus, onBlur, ...props },
  ref
) {
  const theme = useTheme();
  const c = useCopy();
  const box = React.useRef<TextInput>(null);
  React.useImperativeHandle(ref, () => box.current as TextInput, []);
  const [isHidden, setIsHidden] = React.useState(true);
  const [isFocused, setIsFocused] = React.useState(false);
  const direction = useInputDirection(value, dir);
  const note = error ?? hint;
  const noteId = React.useId();
  const back = onShell ? theme.ground : theme.shell;
  const about = Platform.OS === 'web' ? ({ 'aria-describedby': note ? noteId : undefined, 'aria-invalid': error ? true : undefined } as object) : { accessibilityHint: note ?? undefined };

  return (
    <View style={styles.field}>
      {/* Many people press the words. Screen readers get them from the box itself. */}
      <T kind="label" accessible={false} onPress={() => box.current?.focus()}>
        {label}
      </T>
      <View style={[styles.box, multiline ? styles.tall : null, { backgroundColor: back, borderColor: error ? theme.danger : isFocused ? theme.sea : back }]}>
        {icon ? <Icon name={icon} size={21} tone="ink3" /> : null}
        <TextInput
          ref={box}
          accessibilityLabel={label}
          {...about}
          placeholderTextColor={theme.ink3}
          selectionColor={theme.accent}
          multiline={multiline}
          secureTextEntry={secureTextEntry && isHidden}
          value={value}
          {...INSIDE_BOX}
          {...direction.web}
          {...props}
          onFocus={(event) => {
            setIsFocused(true);
            onFocus?.(event);
          }}
          onBlur={(event) => {
            setIsFocused(false);
            onBlur?.(event);
          }}
          style={[styles.input, FACES.text, { color: theme.ink }, multiline ? styles.inputTall : null, direction.style]}
        />
        {secureTextEntry ? (
          <IconButton
            icon={isHidden ? 'eye' : 'eyeOff'}
            label={c(isHidden ? 'auth.showPassword' : 'auth.hidePassword')}
            look="plain"
            tone="ink3"
            onPress={() => setIsHidden((now) => !now)}
            style={styles.reveal}
          />
        ) : null}
      </View>
      {note ? (
        <T nativeID={noteId} kind="caption" tone={error ? 'danger' : 'ink3'} accessibilityLiveRegion={error ? 'polite' : undefined}>
          {note}
        </T>
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  field: { gap: 6 },
  box: { alignItems: 'center', borderRadius: radius.sm, borderWidth: 2, flexDirection: 'row', gap: 10, minHeight: 52, paddingHorizontal: 14 },
  tall: { alignItems: 'flex-start', paddingVertical: 12 },
  input: { flex: 1, fontSize: 16, minWidth: 0, minHeight: 48, padding: 0 },
  inputTall: { lineHeight: 24, minHeight: 72, textAlignVertical: 'top' },
  reveal: { marginEnd: -10 },
});
