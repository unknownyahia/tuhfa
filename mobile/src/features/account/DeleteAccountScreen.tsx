import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';

import { useAuth } from '../../context/AuthContext';
import { useLocalization } from '../../context/LocalizationContext';
import { useCopy } from '../../i18n/copy';
import type { RootNavigation } from '../../navigation/types';
import { deleteAccount, getAuthErrorMessage } from '../../services/authService';
import { Button } from '../../ui/Button';
import { Field } from '../../ui/Field';
import { toast } from '../../ui/messages';
import { Notice } from '../../ui/Notice';
import { Page, useGoBack } from '../../ui/Page';
import { T } from '../../ui/T';

/** Both stores ask for a way to delete the account inside the app. The password proves whose it is. */
export function DeleteAccountScreen() {
  const c = useCopy();
  const { user } = useAuth();
  const { language } = useLocalization();
  const navigation = useNavigation<RootNavigation>();
  const goBack = useGoBack();
  const [password, setPassword] = React.useState('');
  const [isBusy, setIsBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const run = async () => {
    setIsBusy(true);
    setError(null);
    try {
      await deleteAccount(password);
      navigation.reset({ index: 0, routes: [{ name: 'Main' }] });
      toast(c('settings.deleteStarted'));
    } catch (caught) {
      setError(getAuthErrorMessage(caught, language));
      setIsBusy(false);
    }
  };

  return (
    <Page
      title={c('settings.delete')}
      footer={
        user ? (
          <View style={styles.buttons}>
            <Button label={c('settings.delete')} tone="danger" loading={isBusy} disabled={!password} onPress={() => void run()} />
            <Button label={c('settings.keep')} tone="quiet" onPress={goBack} />
          </View>
        ) : null
      }
    >
      <View style={styles.stack}>
        <T kind="lead" tone="ink2">
          {c('settings.deleteWarning')}
        </T>
        {user ? (
          <Field label={c('settings.deletePassword')} icon="lock" dir="ltr" value={password} onChangeText={setPassword} secureTextEntry autoCapitalize="none" autoComplete="current-password" />
        ) : (
          <Button label={c('auth.signIn')} onPress={() => navigation.navigate('Login')} />
        )}
        {error ? <Notice tone="bad">{error}</Notice> : null}
      </View>
    </Page>
  );
}

const styles = StyleSheet.create({ stack: { gap: 20 }, buttons: { gap: 10 } });
