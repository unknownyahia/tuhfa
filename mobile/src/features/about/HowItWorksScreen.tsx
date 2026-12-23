import React from 'react';
import { StyleSheet, View } from 'react-native';

import { useLocalization } from '../../context/LocalizationContext';
import { useCopy } from '../../i18n/copy';
import { CONTENT_RULES, POINTS, SPONSORED_SPACING } from '../../shared';
import { TextButton } from '../../ui/Button';
import { Page } from '../../ui/Page';
import { useTheme } from '../../ui/theme';
import { H, T } from '../../ui/T';
import { writeToUs } from '../../utils/writeToUs';
import { Lines, ReportNumbers } from './ReportNumbers';

/** Earned a little at a time. The others are all or nothing. */
const GRADUAL: ReadonlyArray<keyof typeof POINTS> = ['time', 'near', 'talk'];

/**
 * What anyone may ask: where things come from, why this order, what happens to a report, what we
 * count. The points and the numbers are the ones the product works with, so the page stays true.
 */
export function HowItWorksScreen() {
  const theme = useTheme();
  const c = useCopy();
  const { language } = useLocalization();
  const points = (Object.keys(POINTS) as Array<keyof typeof POINTS>).map((id) => ({
    key: id,
    label: c(`how.points.${id}`),
    value: GRADUAL.includes(id) ? c('how.upTo', { points: POINTS[id] }) : String(POINTS[id]),
  }));

  return (
    <Page title={c('settings.how')}>
      <View style={styles.stack}>
        <Part title={c('how.sources')} body={c('how.sourcesBody')} />
        <Part title={c('how.checked')} body={c('how.checkedBody')} />
        <Part title={c('how.order')} body={c('how.orderBody', { spacing: SPONSORED_SPACING })}>
          <Lines rows={points} />
        </Part>
        <Part title={c('how.rules')}>
          <View role="list" style={styles.rules}>
            {CONTENT_RULES.map((rule) => (
              <View key={rule} role="listitem" style={[styles.rule, { backgroundColor: theme.shell }]}>
                <T kind="label" size={16}>
                  {c(`report.reason.${rule}`)}
                </T>
                <T tone="ink2">{c(`rule.${rule}`)}</T>
              </View>
            ))}
          </View>
        </Part>
        <Part title={c('how.reports')} body={c('how.reportsBody')}>
          <ReportNumbers />
        </Part>
        <Part title={c('how.counting')} body={c('how.countingBody')} />
        <TextButton
          label={c('how.tellUs')}
          icon="mail"
          accessibilityRole="link"
          onPress={() => writeToUs(language)}
          style={styles.tell}
        />
      </View>
    </Page>
  );
}

function Part({ title, body, children }: React.PropsWithChildren<{ title: string; body?: string }>) {
  return (
    <View style={styles.part}>
      <H>{title}</H>
      {body ? (
        <T kind="lead" size={17} tone="ink2">
          {body}
        </T>
      ) : null}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { gap: 36 },
  part: { gap: 10 },
  rules: { gap: 8 },
  rule: { borderRadius: 18, gap: 2, paddingHorizontal: 16, paddingVertical: 12 },
  tell: { alignSelf: 'flex-start' },
});
