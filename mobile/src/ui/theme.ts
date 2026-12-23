import { useColorScheme, useWindowDimensions, type ViewStyle } from 'react-native';

/**
 * Colours, sizes and spacing. One place, two palettes. The style guide page of the design canvas
 * shows each of them in use, and docs/specs/SCREENS.md says which screen follows which board.
 *
 * Every text colour here has a contrast of at least 4.5 to 1 on `ground` and on `shell`.
 */
export type Palette = {
  isNight: boolean;
  /** The page, and the quiet fields and chips on it. */
  ground: string;
  shell: string;
  line: string;
  /** Text: names, reading, small print. */
  ink: string;
  ink2: string;
  ink3: string;
  /** Bougainvillea: the one thing to press, and what is yours. `fill` carries white text. */
  accent: string;
  accentSoft: string;
  fill: string;
  fillPressed: string;
  /** Gulf: places and location. */
  sea: string;
  seaSoft: string;
  /** Karak: time. */
  karak: string;
  karakSoft: string;
  /** Sidra: checked and saved. */
  sidra: string;
  sidraSoft: string;
  danger: string;
  dangerSoft: string;
  /** Things that lie on a picture or a map. */
  float: string;
  land: string;
  landEdge: string;
  water: string;
  shoal: string;
  deep: string;
  scrim: string;
};

const DAY: Palette = {
  isNight: false,
  ground: '#FFFFFF', shell: '#EEF4F3', line: '#D9E4E2',
  ink: '#0F2A2E', ink2: '#35504F', ink3: '#50686A',
  accent: '#C2185B', accentSoft: '#FCE8EF', fill: '#C2185B', fillPressed: '#9C0F46',
  sea: '#0E6B75', seaSoft: '#E0F0EF',
  karak: '#8A5200', karakSoft: '#FDF0D8',
  sidra: '#23694A', sidraSoft: '#E2F2E8',
  danger: '#B3261E', dangerSoft: '#FCEAE8',
  float: '#FFFFFF',
  land: '#F6EFE2', landEdge: '#E6D8BF', water: '#CFE7E6', shoal: '#DDF0EE', deep: '#C2E0DF',
  scrim: 'rgba(10, 31, 39, 0.58)',
};

const NIGHT: Palette = {
  isNight: true,
  ground: '#0A1F27', shell: '#12303A', line: '#23454F',
  ink: '#F0F7F5', ink2: '#C6D8D6', ink3: '#9AB3B4',
  accent: '#FF7FAE', accentSoft: '#3A1B31', fill: '#CF1F63', fillPressed: '#A8164D',
  sea: '#7CCFCF', seaSoft: '#123F47',
  karak: '#F5BD63', karakSoft: '#3A2D18',
  sidra: '#86D3A8', sidraSoft: '#15392F',
  danger: '#FF9B8F', dangerSoft: '#3D2022',
  float: '#183B46',
  land: '#1B3F49', landEdge: '#2C5661', water: '#0C2832', shoal: '#14343F', deep: '#102E38',
  scrim: 'rgba(3, 12, 16, 0.68)',
};

/** Follows the phone's own light or dark setting. */
export function useTheme(): Palette {
  return useColorScheme() === 'dark' ? NIGHT : DAY;
}

/** Behind a white sign that lies on a picture. Dark, because every picture has bright places. */
export const GLASS = 'rgba(6, 40, 48, 0.36)';
/** Around a dark button that floats over the list: some cards are as dark as the button. */
export const EDGE = 'rgba(255, 255, 255, 0.28)';

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 28, xxxl: 40 } as const;

/** Pictures, fields and sheets. Buttons and chips are always fully round. */
export const radius = { sm: 14, md: 20, lg: 24, xl: 32 } as const;

/** The smallest thing a finger may be asked to hit. */
export const TOUCH = 44;

/** From this width the page has a bar on top and several columns. Below it, tabs at the bottom. */
const WIDE = 900;
export const PAGE_MAX = 1240;

export function useLayout() {
  const { width, height } = useWindowDimensions();
  const isWide = width >= WIDE;
  return { width, height, isWide, gutter: isWide ? space.lg + space.sm : space.xl };
}

/** The shadow of what lies on a picture or a map. `low` is for a knob on its own track. */
export function floating(theme: Palette, height: 'high' | 'low' = 'high'): ViewStyle {
  const isLow = height === 'low';
  return {
    shadowColor: theme.isNight ? '#000000' : '#0B373F',
    shadowOpacity: theme.isNight ? 0.45 : 0.18,
    shadowRadius: isLow ? 5 : 14,
    shadowOffset: { width: 0, height: isLow ? 2 : 5 },
    elevation: isLow ? 2 : 6,
  };
}
