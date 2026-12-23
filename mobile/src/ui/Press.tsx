import React from 'react';
import { Platform, Pressable, type GestureResponderEvent, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';

import { FOLDER } from '../navigation/folder';

export type PressProps = Omit<PressableProps, 'style' | 'onPress' | 'children'> & {
  onPress?: () => void;
  /**
   * Where this goes, such as `/places/abc`. In browsers it becomes a real link that can be copied
   * or opened in a new tab. `onPress` still does the moving.
   */
  to?: string;
  style?: StyleProp<ViewStyle>;
  children?: React.ReactNode;
};

function wantsNewTab(event: GestureResponderEvent) {
  const mouse = event as unknown as { metaKey?: boolean; ctrlKey?: boolean; shiftKey?: boolean };
  return Boolean(mouse.metaKey || mouse.ctrlKey || mouse.shiftKey);
}

/** Phones read `accessibilityState`. Browsers know only the ARIA names, and call a chosen button "pressed". */
function toState(state: PressableProps['accessibilityState'], role: string): object {
  if (Platform.OS !== 'web' || !state) {
    return { accessibilityState: state };
  }
  return {
    'aria-busy': state.busy || undefined,
    'aria-checked': state.checked,
    'aria-disabled': state.disabled || undefined,
    'aria-expanded': state.expanded,
    [role === 'button' ? 'aria-pressed' : 'aria-selected']: state.selected,
  };
}

/** Everything that can be pressed. */
export const Press = React.forwardRef<React.ComponentRef<typeof Pressable>, PressProps>(function Press(
  { onPress, to, style, disabled, accessibilityRole, accessibilityState, ...props },
  ref
) {
  const role = accessibilityRole ?? (to ? 'link' : 'button');
  const link = Platform.OS === 'web' && to ? ({ href: FOLDER + to } as object) : null;

  return (
    <Pressable
      ref={ref}
      accessibilityRole={role}
      disabled={disabled}
      {...link}
      {...toState(accessibilityState, role)}
      {...props}
      onPress={(event) => {
        if (link) {
          if (wantsNewTab(event)) {
            return;
          }
          event.preventDefault();
        }
        onPress?.();
      }}
      style={({ pressed }) => [style, pressed ? { opacity: 0.7 } : null]}
    />
  );
});
