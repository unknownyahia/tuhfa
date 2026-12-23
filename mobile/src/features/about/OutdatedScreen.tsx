import React from 'react';
import { Linking, Platform } from 'react-native';

import { env } from '../../config/env';
import { useCopy } from '../../i18n/copy';
import { BRAND } from '../../shared';
import { Button } from '../../ui/Button';
import { Mark } from '../../ui/Mark';
import { Frame } from '../../ui/Page';
import { Centre } from '../../ui/States';

const STORE = Platform.select<string | null>({
  android: `https://play.google.com/store/apps/details?id=${BRAND.appId}`,
  ios: env.appStoreUrl,
  default: null,
});

/** Instead of everything else, when this version is older than config/public allows. */
export function OutdatedScreen() {
  const c = useCopy();
  const isWeb = Platform.OS === 'web';
  return (
    <Frame>
      <Centre picture={<Mark size={132} />} title={c('outdated.title')} body={c('outdated.body')}>
        {isWeb || STORE ? (
          <Button label={c('outdated.update')} onPress={() => (isWeb ? globalThis.location.reload() : void Linking.openURL(STORE ?? '').catch(() => undefined))} />
        ) : null}
      </Centre>
    </Frame>
  );
}
