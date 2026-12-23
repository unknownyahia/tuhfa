import React from 'react';
import type { ImageSourcePropType, StyleProp, ViewStyle } from 'react-native';

import type { CategoryId } from '../../shared';
import { Picture, type Crop } from '../../ui/Picture';

/** Drawn for this app, one for each category. The sources are in design/art at the top of the repository. */
const LARGE: Record<CategoryId, ImageSourcePropType> = {
  coffee: require('../../../assets/art/coffee.webp'),
  food: require('../../../assets/art/food.webp'),
  study: require('../../../assets/art/study.webp'),
  outdoors: require('../../../assets/art/outdoors.webp'),
  fishing: require('../../../assets/art/fishing.webp'),
  camping: require('../../../assets/art/camping.webp'),
  events: require('../../../assets/art/events.webp'),
  family: require('../../../assets/art/family.webp'),
  sights: require('../../../assets/art/sights.webp'),
};
/** A third of the size. Enough for everything but the picture a page opens with. */
const CARD: Record<CategoryId, ImageSourcePropType> = {
  coffee: require('../../../assets/art/coffee-card.webp'),
  food: require('../../../assets/art/food-card.webp'),
  study: require('../../../assets/art/study-card.webp'),
  outdoors: require('../../../assets/art/outdoors-card.webp'),
  fishing: require('../../../assets/art/fishing-card.webp'),
  camping: require('../../../assets/art/camping-card.webp'),
  events: require('../../../assets/art/events-card.webp'),
  family: require('../../../assets/art/family-card.webp'),
  sights: require('../../../assets/art/sights-card.webp'),
};

/** The whole scene first, then details that stand on their own: two cups, a lantern, the tent. */
const CROPS: Record<CategoryId, readonly Crop[]> = {
  coffee: [{ at: [50, 46] }, { at: [82, 78], zoom: 1.9 }, { at: [8, 86], zoom: 2.1 }],
  food: [{ at: [50, 50] }, { at: [88, 12], zoom: 1.9 }, { at: [80, 70], zoom: 2 }, { at: [10, 80], zoom: 1.9 }],
  study: [{ at: [50, 74] }, { at: [80, 72], zoom: 1.8 }, { at: [50, 24], zoom: 1.7 }],
  outdoors: [{ at: [50, 70] }, { at: [58, 74], zoom: 1.8 }, { at: [100, 100], zoom: 1.7 }],
  fishing: [{ at: [50, 62] }, { at: [56, 60], zoom: 1.8 }, { at: [90, 40], zoom: 1.6 }],
  camping: [{ at: [50, 88] }, { at: [34, 88], zoom: 1.8 }, { at: [88, 94], zoom: 1.9 }],
  events: [{ at: [50, 40] }, { at: [50, 92], zoom: 1.5 }, { at: [10, 14], zoom: 1.9 }, { at: [94, 14], zoom: 1.9 }],
  family: [{ at: [50, 80] }, { at: [46, 96], zoom: 1.8 }, { at: [78, 14], zoom: 1.8 }],
  sights: [{ at: [50, 70] }, { at: [66, 84], zoom: 1.8 }, { at: [10, 62], zoom: 1.7 }],
};

/** The same number for the same id, on every phone and in every list. */
export function hash(text: string): number {
  let value = 2166136261;
  for (let index = 0; index < text.length; index += 1) {
    value = Math.imul(value ^ text.charCodeAt(index), 16777619);
  }
  return (value ^ (value >>> 15)) >>> 0;
}

type SceneProps = {
  /** Decides the crop, so a place looks the same everywhere and its neighbour rarely looks alike. */
  id: string;
  categoryId: CategoryId;
  /** A real photo takes the same frame. The scene comes back if it does not load. */
  imageUrl?: string | null;
  /** Large pictures show the whole scene, whatever the cards show. */
  isWhole?: boolean;
  /** The picture a page opens with. */
  isFirst?: boolean;
  isFaded?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function Scene({ id, categoryId, imageUrl, isWhole = false, isFirst, isFaded, style }: SceneProps) {
  const [hasFailed, setHasFailed] = React.useState(false);
  React.useEffect(() => setHasFailed(false), [imageUrl]);

  if (imageUrl && !hasFailed) {
    return <Picture source={{ uri: imageUrl }} ratio={1.5} isFaded={isFaded} isFirst={isFirst} onError={() => setHasFailed(true)} style={style} />;
  }

  const crops = CROPS[categoryId];
  const seed = hash(id);
  const crop = isWhole ? crops[0] : crops[seed % crops.length];
  return <Picture source={(isFirst ? LARGE : CARD)[categoryId]} ratio={1} crop={{ ...crop, mirrored: !isWhole && Math.floor(seed / 7) % 2 === 1 }} isFaded={isFaded} isFirst={isFirst} style={style} />;
}
