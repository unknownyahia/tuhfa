import React from 'react';
import type { StyleProp, ViewStyle } from 'react-native';

import { useCopy } from '../../i18n/copy';
import { IconButton } from '../../ui/Button';
import { useSaved } from './SavedContext';

/** `itemId` is a public item id. `name` tells screen readers what the button belongs to. */
export function SaveButton({ itemId, name, look = 'float', style }: { itemId: string; name: string; look?: 'float' | 'shell'; style?: StyleProp<ViewStyle> }) {
  const c = useCopy();
  const { set, toggle } = useSaved();
  const isSaved = set.has(itemId);
  return (
    <IconButton
      icon="save"
      label={`${c(isSaved ? 'item.unsave' : 'item.save')}: ${name}`}
      look={look}
      isOn={isSaved}
      onPress={() => toggle(itemId)}
      style={style}
    />
  );
}
