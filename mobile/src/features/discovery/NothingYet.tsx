import React from 'react';
import { useNavigation } from '@react-navigation/native';

import { useCopy } from '../../i18n/copy';
import { PATHS } from '../../navigation/linking';
import type { RootNavigation } from '../../navigation/types';
import { Button } from '../../ui/Button';
import { EmptyShell } from '../../ui/Mark';
import { Centre } from '../../ui/States';
import { useFlags } from '../config/PublicConfigContext';

/** Nothing was published yet, as on a new server. Nobody filtered too much, so it does not say so. */
export function NothingYet() {
  const c = useCopy();
  const navigation = useNavigation<RootNavigation>();
  const { posting } = useFlags();
  return (
    <Centre picture={<EmptyShell />} title={c('feed.nothing')} body={c('feed.nothingHint')} heading={2}>
      {posting ? <Button label={c('home.share')} icon="post" to={PATHS.post} onPress={() => navigation.navigate('Main', { screen: 'Post' })} /> : null}
    </Centre>
  );
}
