import React from 'react';
import { Linking } from 'react-native';
import { useNavigation } from '@react-navigation/native';

import { env } from '../../config/env';
import { useLocalization } from '../../context/LocalizationContext';
import { useCopy } from '../../i18n/copy';
import { PATHS } from '../../navigation/linking';
import type { RootNavigation } from '../../navigation/types';
import { Page } from '../../ui/Page';
import { Row } from '../../ui/Row';
import { T } from '../../ui/T';
import { writeToUs } from '../../utils/writeToUs';

export function HelpScreen() {
  const c = useCopy();
  const { language } = useLocalization();
  const navigation = useNavigation<RootNavigation>();
  const open = (url: string) => void Linking.openURL(url).catch(() => undefined);

  return (
    <Page title={c('settings.help')}>
      <Row label={c('settings.how')} isLink to={PATHS.howItWorks} onPress={() => navigation.navigate('HowItWorks')} />
      <Row label={c('settings.support')} hint={env.supportEmail} icon="mail" isLink onPress={() => writeToUs(language)} />
      <Row label={c('settings.terms')} icon="external" isLink onPress={() => open(`${env.webOrigin}${PATHS.terms}#${language}`)} />
      <Row label={c('settings.privacy')} icon="external" isLink isLast onPress={() => open(`${env.webOrigin}${PATHS.privacy}#${language}`)} />
      <T kind="caption" tone="ink3" style={{ marginTop: 24 }}>
        {c('settings.credits')}
      </T>
    </Page>
  );
}
