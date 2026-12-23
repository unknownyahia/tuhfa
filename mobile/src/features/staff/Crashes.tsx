import React from 'react';
import { StyleSheet, View } from 'react-native';

import { useLocalization } from '../../context/LocalizationContext';
import { sayCount, useCopy } from '../../i18n/copy';
import { asLtr, formatAgo } from '../../i18n/format';
import { getCrashes } from '../../services/analyticsService';
import type { CrashReport } from '../../types/analytics';
import { Press } from '../../ui/Press';
import { Sheet } from '../../ui/Sheet';
import { useTheme } from '../../ui/theme';
import { T } from '../../ui/T';

/** The latest mistakes in the app, each once, with how often and where it happened. */
export function Crashes() {
  const theme = useTheme();
  const c = useCopy();
  const { language } = useLocalization();
  const [crashes, setCrashes] = React.useState<CrashReport[] | null>(null);
  const [open, setOpen] = React.useState<CrashReport | null>(null);

  React.useEffect(() => {
    getCrashes()
      .then(setCrashes)
      .catch(() => undefined);
  }, []);

  if (!crashes) {
    return null;
  }
  const describe = ({ count, screen, platform, releases }: CrashReport) =>
    c('numbers.crash', { times: sayCount('times', count, language), screen, platform, release: asLtr(releases[releases.length - 1]) });

  return (
    <View>
      <T kind="label" heading={3}>
        {c('numbers.crashes')}
      </T>
      {crashes.length === 0 ? <T tone="ink3">{c('numbers.noCrashes')}</T> : null}
      {crashes.map((crash, index) => (
        <Press key={crash.id} onPress={() => setOpen(crash)} style={[styles.crash, index < crashes.length - 1 ? { borderBottomColor: theme.line, borderBottomWidth: 1 } : null]}>
          <T kind="strong" size={15} dir="ltr" numberOfLines={2}>
            {crash.message}
          </T>
          <T kind="caption" tone="ink3">
            {describe(crash)}
          </T>
          <T kind="caption" tone="ink3">
            {formatAgo(crash.lastSeenAt, Date.now(), language)}
          </T>
        </Press>
      ))}
      <Sheet title={c('numbers.crashes')} isOpen={open !== null} onClose={() => setOpen(null)}>
        {open ? (
          <>
            <T kind="strong" dir="ltr" selectable>
              {open.message}
            </T>
            <T tone="ink3">{describe(open)}</T>
            <T kind="caption" dir="ltr" selectable tone="ink2">
              {open.stack}
            </T>
          </>
        ) : null}
      </Sheet>
    </View>
  );
}

const styles = StyleSheet.create({
  crash: { gap: 2, minHeight: 60, paddingVertical: 10 },
});
