import React from 'react';
import { Platform, Text, type TextProps, type TextStyle } from 'react-native';

import { useLocalization } from '../context/LocalizationContext';
import { directionOf, hasArabic, type Direction } from '../i18n';
import { FACES } from './fonts';
import { useTheme, type Palette } from './theme';

type Kind = {
  face: keyof typeof FACES;
  size: number;
  /** Line height for Latin, and for Arabic, which needs more room. */
  latin: number;
  arabic: number;
  spacing?: number;
  /** How far the phone's own text size may stretch it. Reading text may double. */
  stretch?: number;
};

const KINDS = {
  display: { face: 'title', size: 42, latin: 46, arabic: 58, spacing: -0.9, stretch: 1.25 },
  page: { face: 'title', size: 30, latin: 36, arabic: 46, spacing: -0.5, stretch: 1.4 },
  title: { face: 'title', size: 29, latin: 35, arabic: 44, spacing: -0.4, stretch: 1.4 },
  heading: { face: 'title', size: 23, latin: 30, arabic: 34, spacing: -0.3, stretch: 1.5 },
  name: { face: 'name', size: 17, latin: 23, arabic: 28 },
  lead: { face: 'text', size: 17, latin: 26, arabic: 29 },
  strong: { face: 'strong', size: 16, latin: 24, arabic: 26 },
  body: { face: 'text', size: 15, latin: 22, arabic: 25 },
  label: { face: 'medium', size: 15, latin: 22, arabic: 25 },
  caption: { face: 'text', size: 13, latin: 20, arabic: 21 },
} as const satisfies Record<string, Kind>;

/** Browsers share the words of a heading out over its lines, so none is left alone on the last. */
const BALANCED = Platform.OS === 'web' ? ({ textWrap: 'balance' } as object) : null;

/**
 * Arabic letters reach beyond their own width: the arm of ك in front, the tail of ر behind. An iPhone cuts them off
 * where the text ends. So the text is a little wider there, and takes that room back from what is around it. Android
 * has another way, in styles.xml. Browsers cut nothing.
 */
const ROOM = { marginHorizontal: -6, paddingHorizontal: 6 };

export type TextKind = keyof typeof KINDS;
export type Tone = { [K in keyof Palette]: Palette[K] extends string ? K : never }[keyof Palette] | 'white';

type TProps = Omit<TextProps, 'dir'> & {
  kind?: TextKind;
  tone?: Tone;
  /** Another size of the same kind. The line height follows. */
  size?: number;
  align?: 'start' | 'center' | 'end';
  /**
   * `own` is for what people write: an Arabic update reads right to left in the English app too.
   * `name` is for a name among our own words: read its own way, but kept on the app's side.
   * Everything else follows the app.
   */
  dir?: Direction | 'own' | 'name';
  /** Marks a heading, and its level for screen readers. */
  heading?: 1 | 2 | 3;
};

function plainText(children: React.ReactNode): string {
  return React.Children.toArray(children)
    .filter((child) => typeof child === 'string' || typeof child === 'number')
    .join('');
}

/** All text goes through here: the right face, line height, side and reading direction in both languages. */
export function T({ kind = 'body', tone = 'ink', size, align = 'start', dir, heading, style, ...props }: TProps) {
  const theme = useTheme();
  const { direction } = useLocalization();
  const look: Kind = KINDS[kind];
  const words = plainText(props.children);
  const own = dir === 'own' || dir === 'name' ? directionOf(words, direction) : (dir ?? direction);
  const side = dir === 'name' ? direction : own;
  const fontSize = size ?? look.size;
  const lineHeight = Math.round((own === 'rtl' ? look.arabic : look.latin) * (fontSize / look.size));

  const text: TextStyle = {
    ...FACES[look.face],
    color: tone === 'white' ? '#FFFFFF' : theme[tone],
    fontSize,
    lineHeight,
    letterSpacing: own === 'ltr' && look.spacing ? look.spacing * (fontSize / look.size) : undefined,
    ...(look.face === 'title' ? BALANCED : null),
  };

  return (
    <Text
      maxFontSizeMultiplier={look.stretch ?? 2}
      {...(heading ? headingProps(heading) : null)}
      {...props}
      {...(Platform.OS === 'web' ? ({ dir: own } as object) : null)}
      style={[text, Platform.OS === 'ios' && hasArabic(words) ? ROOM : null, sideStyle(own, side, direction, align), style]}
    />
  );
}

export const H = (props: TProps) => <T kind="heading" heading={2} {...props} />;

function headingProps(level: number) {
  return { accessibilityRole: 'header', 'aria-level': level } as TextProps;
}

/**
 * On phones "left" means "the side the app starts on", so it turns by itself in Arabic. Browsers
 * mean the real left. `side` is the direction whose start and end count.
 */
function sideStyle(own: Direction, side: Direction, app: Direction, align: TProps['align']): TextStyle {
  if (align === 'center') {
    return { textAlign: 'center', writingDirection: own };
  }
  const base = Platform.OS === 'web' ? 'ltr' : app;
  return { textAlign: (align === 'start') === (side === base) ? 'left' : 'right', writingDirection: own };
}
