import React from 'react';
import { Linking, Text } from 'react-native';
import { useNavigation } from '@react-navigation/native';

import { env } from '../../config/env';
import { useLocalization } from '../../context/LocalizationContext';
import { COPY, useCopy } from '../../i18n/copy';
import { PATHS } from '../../navigation/linking';
import type { RootNavigation } from '../../navigation/types';
import { getAuthErrorMessage, registerUser } from '../../services/authService';
import { LIMITS } from '../../shared';
import { Button } from '../../ui/Button';
import { Checkbox } from '../../ui/Choice';
import { Field } from '../../ui/Field';
import { Notice } from '../../ui/Notice';
import { useTheme } from '../../ui/theme';
import { T } from '../../ui/T';
import { AuthFrame } from './AuthFrame';

export function RegisterScreen() {
  const c = useCopy();
  const { language } = useLocalization();
  const navigation = useNavigation<RootNavigation>();
  const [name, setName] = React.useState('');
  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [hasAgreed, setHasAgreed] = React.useState(false);
  const [isBusy, setIsBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const register = async () => {
    if (!name.trim() || !email.trim() || !password) {
      setError(c('auth.fillAll'));
      return;
    }
    if (!hasAgreed) {
      setError(c('auth.agreeFirst'));
      return;
    }
    setIsBusy(true);
    setError(null);
    try {
      await registerUser({ email, password, username: name });
    } catch (caught) {
      setError(getAuthErrorMessage(caught, language));
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <AuthFrame
      title={c('auth.create')}
      isLong
      actions={
        <>
          <Button label={c('auth.create')} loading={isBusy} onPress={() => void register()} />
          <Button label={c('auth.haveOne')} tone="text" height={44} to={PATHS.signIn} onPress={() => navigation.navigate('Login')} />
        </>
      }
    >
      <Field label={c('settings.name')} icon="person" value={name} onChangeText={setName} maxLength={LIMITS.username} autoComplete="nickname" />
      <Field label={c('auth.email')} icon="mail" dir="ltr" value={email} onChangeText={setEmail} autoCapitalize="none" autoComplete="email" autoCorrect={false} inputMode="email" />
      <Field
        label={c('auth.password')}
        icon="lock"
        dir="ltr"
        value={password}
        onChangeText={setPassword}
        autoCapitalize="none"
        autoComplete="new-password"
        hint={c('auth.passwordHint')}
        secureTextEntry
      />
      <Checkbox label={c('auth.agree', { terms: c('auth.agreeTerms'), privacy: c('auth.agreePrivacy') })} value={hasAgreed} onChange={setHasAgreed}>
        <Agreement />
      </Checkbox>
      {error ? <Notice tone="bad">{error}</Notice> : null}
    </AuthFrame>
  );
}

/** "I agree to the terms and the privacy policy", with both of them one tap away. */
function Agreement() {
  const theme = useTheme();
  const c = useCopy();
  const { language } = useLocalization();
  const link = (label: string, path: string) => (
    <Text
      key={path}
      accessibilityRole="link"
      onPress={() => void Linking.openURL(`${env.webOrigin}${path}#${language}`).catch(() => undefined)}
      style={{ color: theme.accent, textDecorationLine: 'underline' }}
    >
      {label}
    </Text>
  );

  return (
    <T kind="body" size={16}>
      {COPY['auth.agree'][language].split(/(\{\w+\})/).map((part) =>
        part === '{terms}' ? link(c('auth.agreeTerms'), PATHS.terms) : part === '{privacy}' ? link(c('auth.agreePrivacy'), PATHS.privacy) : part
      )}
    </T>
  );
}
