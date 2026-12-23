import React from 'react';
import { StyleSheet, View } from 'react-native';

import { useAuth } from '../../context/AuthContext';
import { useCopy } from '../../i18n/copy';
import { LIMITS } from '../../shared';
import { Button } from '../../ui/Button';
import { Field } from '../../ui/Field';
import { toast } from '../../ui/messages';
import { Page, useGoBack } from '../../ui/Page';
import { ContributeStep, useContributeStep } from './ContributeStep';
import { useOwnProfile } from './useOwnProfile';

/** The name and the few words other people see. */
export function DetailsScreen() {
  const c = useCopy();
  const { user } = useAuth();
  const step = useContributeStep();
  const goBack = useGoBack();
  const { profile, save } = useOwnProfile();
  const [name, setName] = React.useState<string | null>(null);
  const [bio, setBio] = React.useState<string | null>(null);
  const [isBusy, setIsBusy] = React.useState(false);

  if (!user || !profile) {
    return (
      <Page title={c('settings.details')}>
        <ContributeStep step={step === 'signIn' ? 'signIn' : 'wait'} heading={2} />
      </Page>
    );
  }

  const nextName = name ?? profile.username;
  const nextBio = bio ?? profile.bio;
  const isChanged = nextName !== profile.username || nextBio !== profile.bio;

  const submit = async () => {
    setIsBusy(true);
    const isSaved = await save({
      ...(nextName === profile.username ? {} : { username: nextName }),
      ...(nextBio === profile.bio ? {} : { bio: nextBio }),
    });
    setIsBusy(false);
    if (isSaved) {
      toast(c('common.saved'));
      goBack();
    }
  };

  return (
    <Page title={c('settings.details')}>
      <View style={styles.form}>
        <Field label={c('settings.name')} icon="person" value={nextName} onChangeText={setName} maxLength={LIMITS.username} autoComplete="nickname" />
        <Field label={c('settings.bio')} value={nextBio} onChangeText={setBio} maxLength={LIMITS.bio} multiline hint={c('post.count', { count: nextBio.length, limit: LIMITS.bio })} />
        <Button label={c('common.save')} disabled={!isChanged || nextName.trim().length < LIMITS.usernameMin} loading={isBusy} onPress={() => void submit()} />
      </View>
    </Page>
  );
}

const styles = StyleSheet.create({ form: { gap: 20 } });
