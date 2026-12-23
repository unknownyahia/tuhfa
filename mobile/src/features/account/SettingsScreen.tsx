import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';

import { env } from '../../config/env';
import { useAuth } from '../../context/AuthContext';
import { useLocalization } from '../../context/LocalizationContext';
import { sayCount, useCopy } from '../../i18n/copy';
import { asLtr } from '../../i18n/format';
import { PATHS } from '../../navigation/linking';
import type { RootNavigation } from '../../navigation/types';
import { exportAccountData, logoutUser } from '../../services/authService';
import type { AppLanguage } from '../../types/profile';
import { Button } from '../../ui/Button';
import { Segments, Toggle } from '../../ui/Choice';
import { toast } from '../../ui/messages';
import { Page } from '../../ui/Page';
import { Row } from '../../ui/Row';
import { T } from '../../ui/T';
import { getFailureMessage } from '../../utils/failureMessage';
import { saveTextFile } from '../../utils/saveTextFile';
import { useFlags } from '../config/PublicConfigContext';
import { useBlockedIds } from '../people/useBlockedIds';
import { useOwnProfile } from './useOwnProfile';

/** Each language in its own words, so people can find theirs whatever is showing now. */
const LANGUAGES: ReadonlyArray<{ id: AppLanguage; label: string }> = [
  { id: 'en', label: 'English' },
  { id: 'ar', label: 'العربية' },
];

export function SettingsScreen() {
  const c = useCopy();
  const { user } = useAuth();
  const { language, setLanguagePreference } = useLocalization();
  const { profile, save } = useOwnProfile();
  const navigation = useNavigation<RootNavigation>();

  const chooseLanguage = (next: AppLanguage) => {
    void setLanguagePreference(next);
    if (profile) {
      void save({ language: next });
    }
  };

  return (
    <Page title={c('settings.title')}>
      <Segments label={c('settings.language')} options={LANGUAGES} value={language} onChange={chooseLanguage} />
      {user ? (
        <MemberSettings />
      ) : (
        <View style={styles.rows}>
          <Row label={c('settings.help')} onPress={() => navigation.navigate('Help')} isLink isLast />
          <View style={styles.buttons}>
            <Button label={c('auth.signIn')} to={PATHS.signIn} onPress={() => navigation.navigate('Login')} />
          </View>
        </View>
      )}
      <T kind="caption" tone="ink3" align="center" style={styles.version}>
        {c('settings.version', { version: asLtr(env.release) })}
      </T>
    </Page>
  );
}

function MemberSettings() {
  const c = useCopy();
  const { language } = useLocalization();
  const navigation = useNavigation<RootNavigation>();
  const flags = useFlags();
  const blocked = useBlockedIds().size;
  const { profile, save } = useOwnProfile();
  const [isExporting, setIsExporting] = React.useState(false);
  const [isLeaving, setIsLeaving] = React.useState(false);

  const download = async () => {
    setIsExporting(true);
    try {
      await saveTextFile('my-data.json', await exportAccountData());
    } catch (error) {
      toast(getFailureMessage(error, language), 'bad');
    } finally {
      setIsExporting(false);
    }
  };

  const signOut = async () => {
    setIsLeaving(true);
    try {
      await logoutUser();
      navigation.navigate('Main', { screen: 'Home' });
    } catch (error) {
      toast(getFailureMessage(error, language), 'bad');
      setIsLeaving(false);
    }
  };

  return (
    <>
      <View style={styles.rows}>
        <Row label={c('settings.details')} hint={c('settings.detailsHint')} onPress={() => navigation.navigate('Details')} isLink />
        <Row
          label={c('settings.hideName')}
          hint={c('settings.hideNameHint')}
          end={<Switch label={c('settings.hideName')} value={profile?.privacyMode ?? false} isReady={profile !== null} onSave={(privacyMode) => save({ privacyMode })} />}
        />
        {flags.leaderboard ? (
          <Row
            label={c('settings.leaderboard')}
            end={<Switch label={c('settings.leaderboard')} value={profile?.leaderboardOptIn ?? false} isReady={profile !== null} onSave={(leaderboardOptIn) => save({ leaderboardOptIn })} />}
          />
        ) : null}
        <Row label={c('settings.blocked')} hint={blocked > 0 ? sayCount('people', blocked, language) : undefined} onPress={() => navigation.navigate('Blocked')} isLink />
        <Row label={c('settings.export')} hint={c('settings.exportHint')} icon="download" isBusy={isExporting} onPress={() => void download()} />
        <Row label={c('settings.help')} onPress={() => navigation.navigate('Help')} isLink isLast />
      </View>
      <View style={styles.buttons}>
        <Button label={c('settings.signOut')} tone="quiet" loading={isLeaving} onPress={() => void signOut()} />
        <Button label={c('settings.delete')} tone="danger" onPress={() => navigation.navigate('DeleteAccount')} />
      </View>
    </>
  );
}

/** Moves at once and moves back if it could not be saved. */
function Switch({ label, value, isReady, onSave }: { label: string; value: boolean; isReady: boolean; onSave: (next: boolean) => Promise<boolean> }) {
  const [wanted, setWanted] = React.useState<boolean | null>(null);
  const change = async (next: boolean) => {
    setWanted(next);
    if (!(await onSave(next))) {
      setWanted(null);
    }
  };
  React.useEffect(() => {
    if (wanted === value) {
      setWanted(null);
    }
  }, [value, wanted]);
  return <Toggle label={label} value={wanted ?? value} disabled={!isReady} onChange={(next) => void change(next)} />;
}

const styles = StyleSheet.create({
  rows: { paddingTop: 14 },
  buttons: { gap: 10, paddingTop: 18 },
  version: { paddingTop: 24 },
});
