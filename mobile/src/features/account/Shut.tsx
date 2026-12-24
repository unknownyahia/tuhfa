import React from 'react';
import { useNavigation } from '@react-navigation/native';

import { useLocalization } from '../../context/LocalizationContext';
import { FAILURE_COPY, fill, useCopy } from '../../i18n/copy';
import { PATHS } from '../../navigation/linking';
import type { RootNavigation } from '../../navigation/types';
import { Button } from '../../ui/Button';
import { ShutShell } from '../../ui/Mark';
import { Centre } from '../../ui/States';
import { ContributeStep, useContributeStep } from './ContributeStep';

/** Instead of a page for organizers or staff, for everyone else. It says no only when it knows who is there. */
export function Shut() {
  const c = useCopy();
  const { language } = useLocalization();
  const navigation = useNavigation<RootNavigation>();
  const step = useContributeStep();
  const isGuest = step === 'signIn';

  if (step === 'wait' || step === 'retry') {
    return <ContributeStep step={step} heading={2} />;
  }
  return (
    <Centre picture={<ShutShell />} title={fill(FAILURE_COPY[isGuest ? 'sign_in_required' : 'not_allowed'][language], language)} heading={2}>
      {isGuest ? <Button label={c('auth.signIn')} to={PATHS.signIn} onPress={() => navigation.navigate('Login')} /> : null}
    </Centre>
  );
}
