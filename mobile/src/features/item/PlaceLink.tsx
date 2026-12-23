import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';

import { useLocalization } from '../../context/LocalizationContext';
import { formatDistance } from '../../i18n/format';
import { explorePath, itemPath } from '../../navigation/linking';
import type { RootNavigation } from '../../navigation/types';
import { Icon } from '../../ui/Icon';
import { Press } from '../../ui/Press';
import { useTheme } from '../../ui/theme';
import { T } from '../../ui/T';
import { observeItem, type ItemView } from '../discovery/discoveryRepository';
import { getArea, joinWords } from '../discovery/itemText';
import { Scene } from '../discovery/Scene';
import { useDeviceLocation } from '../discovery/useDeviceLocation';

type PlaceLinkProps = {
  /** An update or an event. */
  item: ItemView;
  size?: number;
  /** On its own tinted ground, for a page that is all words. */
  isCard?: boolean;
};

/** Where an update or an event is: the place when one is named, otherwise the area. Both lead on. */
export function PlaceLink({ item, size = 56, isCard = false }: PlaceLinkProps) {
  const theme = useTheme();
  const { language } = useLocalization();
  const { origin } = useDeviceLocation();
  const navigation = useNavigation<RootNavigation>();
  const { placeId, areaId } = item;
  const [place, setPlace] = React.useState<ItemView | null>(null);

  React.useEffect(() => (placeId ? observeItem('place', placeId, setPlace, () => undefined) : undefined), [placeId]);

  const area = getArea(item, language);
  const name = item.placeName ? item.placeName[language] || item.placeName.en : null;
  const small = joinWords([name ? area : null, item.precision === 'area' ? null : formatDistance(item.point, origin, language)], language);
  const link = placeId
    ? { to: itemPath('place', placeId), onPress: () => navigation.navigate('Place', { id: placeId }) }
    : { to: explorePath({ areaId }), onPress: () => navigation.navigate('Main', { screen: 'Explore', params: { areaId } }) };
  const frame = { borderRadius: isCard ? 14 : 16, height: size, width: size };

  return (
    <Press {...link} style={[styles.row, isCard ? [styles.card, { backgroundColor: theme.shell }] : null]}>
      {place ? (
        <Scene id={place.itemId} categoryId={place.categoryId} imageUrl={place.imageUrl} style={frame} />
      ) : (
        <View style={[styles.pin, frame, { backgroundColor: theme.seaSoft }]}>
          <Icon name="pin" size={26} tone="sea" />
        </View>
      )}
      <View style={styles.words}>
        <T kind="name" dir="name">
          {name ?? area}
        </T>
        {small ? <T tone="ink3">{small}</T> : null}
      </View>
      <Icon name="next" size={20} tone="ink3" />
    </Press>
  );
}

const styles = StyleSheet.create({
  row: { alignItems: 'center', flexDirection: 'row', gap: 14 },
  card: { borderRadius: 22, paddingEnd: 14, paddingStart: 10, paddingVertical: 10 },
  pin: { alignItems: 'center', justifyContent: 'center' },
  words: { flex: 1, gap: 2, minWidth: 0 },
});
