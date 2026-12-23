import { useNavigation } from '@react-navigation/native';
import React from 'react';
import { StyleSheet, View } from 'react-native';

import { useAuth } from '../../context/AuthContext';
import { useLocalization } from '../../context/LocalizationContext';
import { sayCount, useCopy } from '../../i18n/copy';
import type { RootNavigation } from '../../navigation/types';
import { callApi } from '../../repositories/apiClient';
import { getAreaName, type ApiResponse, type CategoryId } from '../../shared';
import { Button } from '../../ui/Button';
import { Notice } from '../../ui/Notice';
import { useTheme } from '../../ui/theme';
import { T } from '../../ui/T';
import { getFailureMessage } from '../../utils/failureMessage';

/** A few lines about an area right now, on request. The backend picks the sources and says how it was written. */
export function AreaSummary({ areaId, categoryId }: { areaId: string; categoryId: CategoryId | null }) {
  const theme = useTheme();
  const c = useCopy();
  const { language } = useLocalization();
  const { user } = useAuth();
  const navigation = useNavigation<RootNavigation>();
  const [answer, setAnswer] = React.useState<ApiResponse<'getAreaSummary'> | null>(null);
  const [isBusy, setIsBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const ask = async () => {
    if (!user) {
      navigation.navigate('Login');
      return;
    }
    setIsBusy(true);
    setError(null);
    try {
      setAnswer(await callApi('getAreaSummary', { areaId, locale: language, ...(categoryId ? { categoryId } : {}) }));
    } catch (caught) {
      setError(getFailureMessage(caught, language));
    } finally {
      setIsBusy(false);
    }
  };

  if (!answer) {
    return (
      <View style={styles.stack}>
        <Button label={c('summary.ask', { place: getAreaName(areaId)[language] })} tone="quiet" height={48} loading={isBusy} onPress={() => void ask()} />
        {error ? <Notice tone="bad">{error}</Notice> : null}
      </View>
    );
  }

  return (
    <View accessibilityLiveRegion="polite" style={[styles.answer, { backgroundColor: theme.shell }]}>
      <T kind="lead" dir="own">
        {answer.summary}
      </T>
      <T kind="caption" tone="ink3">
        {c(answer.mode === 'generated' ? 'summary.generated' : 'summary.digest', { sources: sayCount('sources', answer.sourceItemIds.length, language) })}
      </T>
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { gap: 10 },
  answer: { borderRadius: 24, gap: 10, padding: 20 },
});
