import type { TextStyle } from 'react-native';

type Face = Pick<TextStyle, 'fontFamily' | 'fontWeight'>;

const DISPLAY = "Kufam, 'IBM Plex Sans Arabic', system-ui, sans-serif";
const TEXT = "'IBM Plex Sans Arabic', system-ui, sans-serif";

/** Loaded in index.web.js. Browsers fetch only the scripts a page uses. */
export const FACES = {
  title: { fontFamily: DISPLAY, fontWeight: '700' },
  name: { fontFamily: DISPLAY, fontWeight: '600' },
  text: { fontFamily: TEXT, fontWeight: '400' },
  medium: { fontFamily: TEXT, fontWeight: '500' },
  strong: { fontFamily: TEXT, fontWeight: '600' },
} as const satisfies Record<string, Face>;
