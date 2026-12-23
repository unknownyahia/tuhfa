import type { ImageSourcePropType } from 'react-native';

import type { Daylight } from '../../shared';

/** Doha Bay in the light outside. The sources are in design/art at the top of the repository. */
export const TALL: Record<Daylight, ImageSourcePropType> = {
  dawn: require('../../../assets/art/bay-dawn.webp'),
  day: require('../../../assets/art/bay-day.webp'),
  dusk: require('../../../assets/art/bay-dusk.webp'),
  night: require('../../../assets/art/bay-night.webp'),
};
export const WIDE: Record<Daylight, ImageSourcePropType> = {
  dawn: require('../../../assets/art/bay-dawn-wide.webp'),
  day: require('../../../assets/art/bay-day-wide.webp'),
  dusk: require('../../../assets/art/bay-dusk-wide.webp'),
  night: require('../../../assets/art/bay-night-wide.webp'),
};
