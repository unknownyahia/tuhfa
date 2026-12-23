import React from 'react';
import { type TextInput } from 'react-native';
import { useNavigation } from '@react-navigation/native';

import { useLocalization } from '../../context/LocalizationContext';
import { useCopy } from '../../i18n/copy';
import { PATHS } from '../../navigation/linking';
import type { RootNavigation } from '../../navigation/types';
import { getAuthErrorMessage, loginUser, requestPasswordReset } from '../../services/authService';
import { Button, TextButton } from '../../ui/Button';
import { Field } from '../../ui/Field';
import { Notice } from '../../ui/Notice';
import { AuthFrame } from './AuthFrame';

export function LoginScreen() {
  const c = useCopy();
  const { language } = useLocalization();
  const navigation = useNavigation<RootNavigation>();
  const passwordBox = React.useRef<TextInput>(null);
  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [isBusy, setIsBusy] = React.useState(false);
  const [message, setMessage] = React.useState<{ tone: 'good' | 'bad'; text: string } | null>(null);

  const run = async (work: () => Promise<void>) => {
    setIsBusy(true);
    setMessage(null);
    try {
      await work();
    } catch (error) {
      setMessage({ tone: 'bad', text: getAuthErrorMessage(error, language) });
    } finally {
      setIsBusy(false);
    }
  };

  const signIn = () => {
    if (!email.trim() || !password) {
      setMessage({ tone: 'bad', text: c('auth.fillAll') });
      return;
    }
    void run(() => loginUser({ email, password }));
  };

  const reset = () => {
    if (!email.trim()) {
      setMessage({ tone: 'bad', text: c('auth.resetNeedsEmail') });
      return;
    }
    void run(async () => {
      await requestPasswordReset(email);
      setMessage({ tone: 'good', text: c('auth.resetSent') });
    });
  };

  return (
    <AuthFrame
      title={c('auth.welcome')}
      actions={
        <>
          <Button label={c('auth.signIn')} loading={isBusy} onPress={signIn} />
          <Button label={c('auth.create')} tone="text" height={44} to={PATHS.register} onPress={() => navigation.navigate('Register')} />
        </>
      }
    >
      <Field
        label={c('auth.email')}
        icon="mail"
        dir="ltr"
        value={email}
        onChangeText={setEmail}
        onSubmitEditing={() => passwordBox.current?.focus()}
        autoCapitalize="none"
        autoComplete="email"
        autoCorrect={false}
        inputMode="email"
        returnKeyType="next"
      />
      <Field
        ref={passwordBox}
        label={c('auth.password')}
        icon="lock"
        dir="ltr"
        value={password}
        onChangeText={setPassword}
        onSubmitEditing={signIn}
        autoCapitalize="none"
        autoComplete="current-password"
        returnKeyType="go"
        secureTextEntry
      />
      <TextButton label={c('auth.forgot')} disabled={isBusy} onPress={reset} style={{ alignSelf: 'flex-start', marginVertical: -8 }} />
      {message ? <Notice tone={message.tone}>{message.text}</Notice> : null}
    </AuthFrame>
  );
}
