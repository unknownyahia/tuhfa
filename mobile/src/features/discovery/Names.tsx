import React from 'react';
import { StyleSheet, View } from 'react-native';

import { useLocalization } from '../../context/LocalizationContext';
import { T, type TextKind } from '../../ui/T';

type NamesProps = {
  en: string;
  ar: string | null;
  size?: number;
  /** For the top of a page: each name on its own line. */
  isTitle?: boolean;
};

/** Both names, facing each other, the way signs are written here. The reader's language leads. */
export function Names({ en, ar, size = 17, isTitle = false }: NamesProps) {
  const { language } = useLocalization();
  const kind: TextKind = isTitle ? 'title' : 'name';

  if (!ar) {
    return (
      <T kind={kind} size={size} dir="name" heading={isTitle ? 1 : undefined}>
        {en}
      </T>
    );
  }

  const isArabic = language === 'ar';
  const small = isTitle ? size - 4 : Math.max(15, size - 3);
  const [lead, other] = isArabic ? ([ar, en] as const) : ([en, ar] as const);

  return (
    <View style={isTitle ? styles.stacked : styles.facing}>
      <T kind={kind} size={size} dir={isArabic ? 'rtl' : 'ltr'} heading={isTitle ? 1 : undefined} style={isTitle ? null : styles.name}>
        {lead}
      </T>
      <T kind={kind} size={small} tone="ink3" dir={isArabic ? 'ltr' : 'rtl'} style={isTitle ? null : styles.other}>
        {other}
      </T>
    </View>
  );
}

const styles = StyleSheet.create({
  facing: { alignItems: 'baseline', columnGap: 14, flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  stacked: { gap: 2 },
  name: { flexShrink: 1 },
  // Fills the rest of the line, or a line of its own, and starts from its own side either way.
  other: { flexGrow: 1, flexShrink: 1 },
});
