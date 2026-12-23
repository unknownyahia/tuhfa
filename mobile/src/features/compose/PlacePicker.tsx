import React from 'react';
import { StyleSheet, View } from 'react-native';

import { useLocalization } from '../../context/LocalizationContext';
import { useCopy } from '../../i18n/copy';
import { TextButton } from '../../ui/Button';
import { Field } from '../../ui/Field';
import { Icon } from '../../ui/Icon';
import { useReveal } from '../../ui/Page';
import { Press } from '../../ui/Press';
import { useTheme } from '../../ui/theme';
import { T } from '../../ui/T';
import { AreaSheet } from '../discovery/AreaSheet';
import { getArea, getItemTitle } from '../discovery/itemText';
import { Scene } from '../discovery/Scene';
import type { usePlaceField } from './usePlaceField';

/** "Where is this?": a place we know, or an area. Never a guess, and never the exact position. */
export function PlacePicker({ place, label }: { place: ReturnType<typeof usePlaceField>; label: string }) {
  const theme = useTheme();
  const c = useCopy();
  const { language } = useLocalization();
  const [isChoosing, setIsChoosing] = React.useState(false);
  const offer = React.useRef<React.ComponentRef<typeof View>>(null);
  const reveal = useReveal();
  const count = place.suggestions.length;

  // They open below the box, which on a phone is where the keyboard is.
  React.useEffect(() => {
    if (count > 0) {
      reveal(offer);
    }
  }, [count, reveal]);

  return (
    <View style={styles.stack}>
      <View ref={offer} collapsable={false} style={styles.stack}>
        <Field label={label} icon="pin" value={place.text} onChangeText={place.setText} placeholder={c('post.whereExample')} autoCorrect={false} />
        {count > 0 ? (
          <View style={[styles.list, { backgroundColor: theme.shell }]}>
            {place.suggestions.map((item, index) => (
              <Press key={item.itemId} onPress={() => place.choosePlace(item)} style={[styles.option, index > 0 ? { borderTopColor: theme.line, borderTopWidth: 1 } : null]}>
                <Scene id={item.itemId} categoryId={item.categoryId} imageUrl={item.imageUrl} style={styles.picture} />
                <View style={styles.words}>
                  <T kind="label" dir="name">
                    {getItemTitle(item, language)}
                  </T>
                  <T kind="caption" tone="ink3">
                    {getArea(item, language)}
                  </T>
                </View>
              </Press>
            ))}
          </View>
        ) : null}
      </View>
      {place.isUnknown || place.hint ? (
        <T kind="caption" tone="ink2" accessibilityLiveRegion="polite">
          {place.message}
        </T>
      ) : null}
      <View style={styles.ways}>
        <TextButton label={c('post.nearby')} icon="locate" tone="sea" disabled={place.isLocating} onPress={() => void place.chooseNearest()} />
        <TextButton label={c('post.chooseArea')} icon="map" tone="sea" onPress={() => setIsChoosing(true)} />
      </View>
      <AreaSheet isOpen={isChoosing} hasAnywhere={false} onClose={() => setIsChoosing(false)} onChoose={(areaId) => areaId && place.chooseArea(areaId)} />
    </View>
  );
}

/** Says what other people will see, before anything is sent. */
export function PlacePromise({ message }: { message: string }) {
  return (
    <View style={styles.promise}>
      <Icon name="lock" size={18} tone="sidra" />
      <T kind="caption" tone="ink3" accessibilityLiveRegion="polite" style={styles.words}>
        {message}
      </T>
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { gap: 10 },
  list: { borderRadius: 20, paddingHorizontal: 12 },
  option: { alignItems: 'center', flexDirection: 'row', gap: 12, minHeight: 62, paddingVertical: 8 },
  picture: { borderRadius: 12, height: 44, width: 44 },
  words: { flex: 1, minWidth: 0 },
  ways: { columnGap: 24, flexDirection: 'row', flexWrap: 'wrap' },
  promise: { alignItems: 'flex-start', flexDirection: 'row', gap: 10 },
});
