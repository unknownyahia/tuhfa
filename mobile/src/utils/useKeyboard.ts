import React from 'react';
import { Keyboard, Platform } from 'react-native';

/** Whether the phone's keyboard is open. What changes with it moves together with it. In browsers it is always false. */
export function useKeyboard(): boolean {
  const [isOpen, setIsOpen] = React.useState(false);

  React.useEffect(() => {
    // Only an iPhone says it before it moves.
    const [opens, closes] = Platform.OS === 'ios' ? (['keyboardWillShow', 'keyboardWillHide'] as const) : (['keyboardDidShow', 'keyboardDidHide'] as const);
    const watch = (name: typeof opens | typeof closes, next: boolean) =>
      Keyboard.addListener(name, (event) => {
        Keyboard.scheduleLayoutAnimation(event);
        setIsOpen(next);
      });
    const watching = [watch(opens, true), watch(closes, false)];
    return () => watching.forEach((subscription) => subscription.remove());
  }, []);

  return isOpen;
}
