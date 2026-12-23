import React from 'react';
import { StyleSheet, View } from 'react-native';

import { useLocalization } from '../../context/LocalizationContext';
import { sayCount, useCopy } from '../../i18n/copy';
import { loadLeaderboard } from '../../services/leaderboardService';
import type { LeaderboardEntry } from '../../types/leaderboard';
import { SectionTitle } from '../../ui/SectionTitle';
import { useTheme } from '../../ui/theme';
import { T } from '../../ui/T';

/** People who asked to be listed, by points. An admin turns it on in config/public. */
export function Leaderboard() {
  const theme = useTheme();
  const c = useCopy();
  const { language } = useLocalization();
  const [entries, setEntries] = React.useState<LeaderboardEntry[]>([]);

  React.useEffect(() => {
    let active = true;
    loadLeaderboard(5)
      .then((next) => active && setEntries(next))
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  if (entries.length === 0) {
    return null;
  }
  return (
    <View>
      <SectionTitle>{c('leaderboard.title')}</SectionTitle>
      <View role="list" style={styles.list}>
        {entries.map((entry, index) => (
          <View key={entry.rank} role="listitem" style={[styles.row, index < entries.length - 1 ? { borderBottomColor: theme.line, borderBottomWidth: 1 } : null]}>
            <T kind="heading" size={20} tone={entry.isCurrentUser ? 'accent' : 'ink3'} dir="ltr" align="center" style={styles.rank}>
              {entry.rank}
            </T>
            <T kind="strong" dir="name" style={styles.name}>
              {entry.displayName}
            </T>
            <T tone="ink3">{sayCount('points', entry.xp, language)}</T>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  list: { paddingTop: 6 },
  row: { alignItems: 'center', flexDirection: 'row', gap: 12, minHeight: 52 },
  rank: { width: 32 },
  name: { flex: 1, minWidth: 0 },
});
