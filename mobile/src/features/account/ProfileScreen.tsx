import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAuth } from '../../context/AuthContext';
import { useLocalization } from '../../context/LocalizationContext';
import { useCopy } from '../../i18n/copy';
import { itemPath, PATHS } from '../../navigation/linking';
import { openItem, type RootNavigation } from '../../navigation/types';
import { publicItemId } from '../../shared';
import { Button, IconButton } from '../../ui/Button';
import { Icon } from '../../ui/Icon';
import type { IconName } from '../../ui/icons';
import { EmptyShell, Mark } from '../../ui/Mark';
import { Notice } from '../../ui/Notice';
import { Column, Frame } from '../../ui/Page';
import { Press } from '../../ui/Press';
import { SectionTitle } from '../../ui/SectionTitle';
import { Centre, RowBones } from '../../ui/States';
import { useLayout, useTheme } from '../../ui/theme';
import { T } from '../../ui/T';
import { useFlags } from '../config/PublicConfigContext';
import type { ItemView } from '../discovery/discoveryRepository';
import { getArea, getItemPlace, getItemTitle } from '../discovery/itemText';
import { Scene } from '../discovery/Scene';
import { Avatar } from '../people/Avatar';
import { useSavedItems } from '../saved/useSavedItems';
import { Inbox } from './Inbox';
import { Leaderboard } from './Leaderboard';
import { useOwnProfile } from './useOwnProfile';

const FIRST_SAVED = 4;

/** What this person kept, and who answered them. */
export function ProfileScreen() {
  const { user } = useAuth();
  return user ? <Member /> : <Guest />;
}

function Guest() {
  const c = useCopy();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<RootNavigation>();
  return (
    <Frame>
      <Column style={[styles.top, { paddingTop: insets.top + 9 }]}>
        <IconButton icon="settings" label={c('settings.title')} to={PATHS.settings} onPress={() => navigation.navigate('Settings')} />
      </Column>
      <Centre picture={<Mark size={132} />} title={c('profile.guest')} body={c('profile.guestHint')}>
        <Button label={c('auth.signIn')} to={PATHS.signIn} onPress={() => navigation.navigate('Login')} />
        <Button label={c('auth.create')} tone="text" height={44} to={PATHS.register} onPress={() => navigation.navigate('Register')} />
      </Centre>
    </Frame>
  );
}

function Member() {
  const c = useCopy();
  const { isWide } = useLayout();
  const insets = useSafeAreaInsets();
  const { user, account, accountState, refreshAccount } = useAuth();
  const { profile } = useOwnProfile();
  const flags = useFlags();
  const navigation = useNavigation<RootNavigation>();
  const name = profile?.username ?? account?.username ?? '';
  const isStaff = account?.role === 'moderator' || account?.role === 'admin';

  const head = (
    <View style={styles.head}>
      <Avatar name={name || null} seed={user?.id ?? null} size={88} />
      <View style={styles.grow}>
        <T kind="page" size={28} heading={1} dir="name">
          {name}
        </T>
        {profile?.bio ? (
          <T tone="ink2" dir="own">
            {profile.bio}
          </T>
        ) : null}
      </View>
    </View>
  );

  return (
    <Frame>
      <Column width={isWide ? 1100 : undefined} style={[styles.page, { paddingTop: insets.top + (isWide ? 40 : 9) }]}>
        <View style={isWide ? styles.headWide : null}>
          <View style={isWide ? styles.settingsWide : styles.top}>
            <IconButton icon="settings" label={c('settings.title')} to={PATHS.settings} onPress={() => navigation.navigate('Settings')} />
          </View>
          {head}
        </View>
        {accountState === 'needsRetry' ? (
          <View style={styles.retry}>
            <Notice tone="bad">{c('setup.retryBody')}</Notice>
            <Button label={c('common.tryAgain')} tone="quiet" onPress={() => void refreshAccount()} />
          </View>
        ) : null}
        {account?.organization ? (
          <WorkLink
            icon="building"
            title={account.organization.name}
            hint={c('organizer.slots', { used: account.organization.slotsUsed, limit: account.organization.slotLimit })}
            onPress={() => navigation.navigate('Organizer')}
          />
        ) : null}
        {isStaff ? <WorkLink icon="shield" title={c('staff.title')} hint={c('staff.order')} onPress={() => navigation.navigate('Staff')} /> : null}
        <View style={isWide ? styles.columns : styles.stack}>
          <View style={isWide ? styles.main : null}>
            <Saved />
          </View>
          <View style={[styles.stack, isWide ? styles.side : null]}>
            <Inbox />
            {flags.leaderboard ? <Leaderboard /> : null}
          </View>
        </View>
      </Column>
    </Frame>
  );
}

/** The way to an organizer's events or the staff's reports, for the people who have them. */
function WorkLink({ icon, title, hint, onPress }: { icon: IconName; title: string; hint: string; onPress: () => void }) {
  const theme = useTheme();
  return (
    <Press onPress={onPress} accessibilityRole="link" style={[styles.work, { backgroundColor: theme.karakSoft }]}>
      <Icon name={icon} size={26} tone="karak" />
      <View style={styles.grow}>
        <T kind="strong" dir="name">
          {title}
        </T>
        <T kind="caption" tone="ink2">
          {hint}
        </T>
      </View>
      <Icon name="next" size={20} tone="ink3" />
    </Press>
  );
}

function Saved() {
  const c = useCopy();
  const { isWide } = useLayout();
  const navigation = useNavigation<RootNavigation>();
  const [showsAll, setShowsAll] = React.useState(false);
  const { items, total, isLoading } = useSavedItems(showsAll ? 60 : isWide ? 6 : FIRST_SAVED);

  if (total === 0) {
    return (
      <Centre picture={<EmptyShell />} title={c('profile.savedNone')} body={c('profile.savedNoneHint')} heading={2}>
        <Button label={c('profile.find')} to={PATHS.explore} onPress={() => navigation.navigate('Main', { screen: 'Explore' })} />
      </Centre>
    );
  }
  return (
    <View>
      <SectionTitle action={!showsAll && total > items.length && !isLoading ? c('common.seeAllCount', { count: total }) : undefined} onAction={() => setShowsAll(true)}>
        {c('profile.saved')}
      </SectionTitle>
      {isLoading ? <RowBones label={c('common.loading')} /> : null}
      <View style={styles.grid}>
        {items.map((item) => (
          <SavedCard key={publicItemId(item.kind, item.itemId)} item={item} />
        ))}
      </View>
    </View>
  );
}

function SavedCard({ item }: { item: ItemView }) {
  const { language } = useLocalization();
  const { isWide } = useLayout();
  const navigation = useNavigation<RootNavigation>();
  return (
    <Press to={itemPath(item.kind, item.itemId)} onPress={() => openItem(navigation, publicItemId(item.kind, item.itemId))} style={isWide ? styles.third : styles.half}>
      <Scene id={item.itemId} categoryId={item.categoryId} imageUrl={item.imageUrl} isFaded={item.eventStatus === 'cancelled'} style={[styles.savedPicture, isWide ? { height: 210 } : null]} />
      <View>
        <T kind="name" size={16} dir="name">
          {getItemTitle(item, language)}
        </T>
        <T kind="caption" tone="ink3">
          {item.kind === 'place' ? getArea(item, language) : getItemPlace(item, language)}
        </T>
      </View>
    </Press>
  );
}

const styles = StyleSheet.create({
  page: { gap: 26, paddingBottom: 40 },
  top: { alignItems: 'flex-end' },
  headWide: { alignItems: 'center', flexDirection: 'row-reverse' },
  settingsWide: { marginStart: 'auto' },
  head: { alignItems: 'center', flexDirection: 'row', gap: 18 },
  grow: { flex: 1, minWidth: 0 },
  retry: { gap: 10 },
  work: { alignItems: 'center', borderRadius: 24, flexDirection: 'row', gap: 14, minHeight: 68, paddingHorizontal: 18, paddingVertical: 12 },
  stack: { gap: 28 },
  columns: { alignItems: 'flex-start', flexDirection: 'row', gap: 64, paddingTop: 16 },
  main: { flex: 1.5, minWidth: 0 },
  side: { flex: 1, minWidth: 0 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -7, paddingTop: 16, rowGap: 18 },
  half: { gap: 8, paddingHorizontal: 7, width: '50%' },
  third: { gap: 10, paddingHorizontal: 7, width: '33.333%' },
  savedPicture: { borderRadius: 20, height: 168 },
});
