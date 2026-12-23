import React from 'react';
import { Linking, StyleSheet, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';

import { env } from '../../config/env';
import { useAuth } from '../../context/AuthContext';
import { useLocalization } from '../../context/LocalizationContext';
import { useCopy } from '../../i18n/copy';
import { PATHS } from '../../navigation/linking';
import type { RootNavigation } from '../../navigation/types';
import { acceptTerms, checkEmailVerified, resendVerificationEmail } from '../../services/authService';
import { Button } from '../../ui/Button';
import { Icon } from '../../ui/Icon';
import type { IconName } from '../../ui/icons';
import { Mark } from '../../ui/Mark';
import { Notice } from '../../ui/Notice';
import { Centre } from '../../ui/States';
import { useTheme } from '../../ui/theme';
import { getFailureMessage } from '../../utils/failureMessage';

type Step = 'signIn' | 'wait' | 'retry' | 'verify' | 'terms';

/**
 * What a person still has to do before they may contribute, or null when nothing is left.
 *
 * This is a courtesy. The backend makes the same checks and is the one that decides.
 */
export function useContributeStep(): Step | null {
  const { user, account, accountState } = useAuth();
  if (!user) {
    return 'signIn';
  }
  if (!account) {
    return accountState === 'needsRetry' ? 'retry' : 'wait';
  }
  return !account.emailVerified ? 'verify' : !account.termsAccepted ? 'terms' : null;
}

function Disc({ icon }: { icon: IconName }) {
  const theme = useTheme();
  return (
    <View style={[styles.disc, { backgroundColor: theme.accentSoft }]}>
      <Icon name={icon} size={50} tone="accent" weight={1.3} />
    </View>
  );
}

/** One step at a time: sign in, finish the setup, confirm the email, or accept the terms. */
export function ContributeStep({ step, heading = 1 }: { step: Step; heading?: 1 | 2 }) {
  const c = useCopy();
  const { language } = useLocalization();
  const navigation = useNavigation<RootNavigation>();
  const { user, refreshAccount, setAccount } = useAuth();
  const [isBusy, setIsBusy] = React.useState(false);
  const [message, setMessage] = React.useState<{ tone: 'good' | 'bad'; text: string } | null>(null);

  const run = async (work: () => Promise<void>) => {
    setIsBusy(true);
    setMessage(null);
    try {
      await work();
    } catch (error) {
      setMessage({ tone: 'bad', text: getFailureMessage(error, language) });
    } finally {
      setIsBusy(false);
    }
  };
  const note = message ? <Notice tone={message.tone}>{message.text}</Notice> : null;

  switch (step) {
    case 'signIn':
      return (
        <Centre picture={<Mark size={132} />} title={c('post.signIn')} body={c('post.signInHint')} heading={heading}>
          <Button label={c('auth.signIn')} to={PATHS.signIn} onPress={() => navigation.navigate('Login')} />
          <Button label={c('auth.create')} tone="text" height={44} to={PATHS.register} onPress={() => navigation.navigate('Register')} />
        </Centre>
      );
    case 'wait':
      return <Centre picture={<Mark size={132} />} title={c('common.loading')} heading={heading} />;
    case 'retry':
      return (
        <Centre picture={<Disc icon="warning" />} title={c('setup.retryTitle')} body={c('setup.retryBody')} heading={heading}>
          {note}
          <Button label={c('common.tryAgain')} loading={isBusy} onPress={() => void run(refreshAccount)} />
        </Centre>
      );
    case 'verify':
      return (
        <Centre picture={<Disc icon="mail" />} title={c('setup.verifyTitle')} body={c('setup.verifyBody', { email: user?.email ?? '' })} heading={heading}>
          {note}
          <Button
            label={c('setup.verifyDone')}
            loading={isBusy}
            onPress={() =>
              void run(async () => {
                if (await checkEmailVerified()) {
                  await refreshAccount();
                } else {
                  setMessage({ tone: 'bad', text: c('setup.verifyStill') });
                }
              })
            }
          />
          <Button
            label={c('setup.verifyResend')}
            tone="text"
            height={44}
            disabled={isBusy}
            onPress={() =>
              void run(async () => {
                await resendVerificationEmail();
                setMessage({ tone: 'good', text: c('setup.verifySent') });
              })
            }
          />
        </Centre>
      );
    default:
      return (
        <Centre picture={<Disc icon="shield" />} title={c('setup.termsTitle')} body={c('setup.termsBody')} heading={heading}>
          {note}
          <Button label={c('setup.termsAccept')} loading={isBusy} onPress={() => void run(async () => setAccount(await acceptTerms()))} />
          <Button
            label={c('setup.termsRead')}
            tone="text"
            height={44}
            accessibilityRole="link"
            onPress={() => void Linking.openURL(`${env.webOrigin}${PATHS.terms}#${language}`).catch(() => undefined)}
          />
        </Centre>
      );
  }
}

const styles = StyleSheet.create({
  disc: { alignItems: 'center', borderRadius: 52, height: 104, justifyContent: 'center', width: 104 },
});
