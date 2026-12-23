import type { TextStyle } from 'react-native';

type Face = Pick<TextStyle, 'fontFamily' | 'fontWeight'>;

/**
 * The file names in assets/native/fonts, which are also the names inside the files: Android goes by
 * the first and iOS by the second. No fontWeight beside them, or phones thicken the letters again.
 */
export const FACES = {
  title: { fontFamily: 'Kufam-Bold' },
  name: { fontFamily: 'Kufam-SemiBold' },
  text: { fontFamily: 'IBMPlexSansArabic-Regular' },
  medium: { fontFamily: 'IBMPlexSansArabic-Medium' },
  strong: { fontFamily: 'IBMPlexSansArabic-SemiBold' },
} as const satisfies Record<string, Face>;
