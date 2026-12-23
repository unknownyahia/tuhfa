import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';

import { useAuth } from '../../context/AuthContext';
import { useLocalization } from '../../context/LocalizationContext';
import { say, useCopy } from '../../i18n/copy';
import { formatAgo } from '../../i18n/format';
import { publicPath } from '../../navigation/linking';
import { openItem, type RootNavigation } from '../../navigation/types';
import { markUserNotificationRead } from '../../services/notificationService';
import { describeEventTime, getAreaName } from '../../shared';
import type { AppNotification, Decision } from '../../types/notification';
import type { AppLanguage } from '../../types/profile';
import { Icon } from '../../ui/Icon';
import type { IconName } from '../../ui/icons';
import { Press } from '../../ui/Press';
import { SectionTitle } from '../../ui/SectionTitle';
import { useTheme } from '../../ui/theme';
import { T, type Tone } from '../../ui/T';
import { useNow } from '../../utils/useNow';
import { joinWords } from '../discovery/itemText';
import { DecisionSheet } from './DecisionSheet';
import { useInbox } from './useInbox';

const FIRST = 12;

type Look = { icon: IconName; tone: Tone; back: 'accentSoft' | 'seaSoft' | 'karakSoft' | 'sidraSoft' };
const LOOK: Record<AppNotification['type'], Look> = {
  comment_on_post: { icon: 'comment', tone: 'sea', back: 'seaSoft' },
  like_on_post: { icon: 'heart', tone: 'accent', back: 'accentSoft' },
  content_hidden: { icon: 'shield', tone: 'karak', back: 'karakSoft' },
  content_restored: { icon: 'check', tone: 'sidra', back: 'sidraSoft' },
  account_suspended: { icon: 'shield', tone: 'karak', back: 'karakSoft' },
  account_restored: { icon: 'check', tone: 'sidra', back: 'sidraSoft' },
  report_closed: { icon: 'flag', tone: 'sidra', back: 'sidraSoft' },
  event_changed: { icon: 'calendar', tone: 'sea', back: 'seaSoft' },
  event_cancelled: { icon: 'calendar', tone: 'karak', back: 'karakSoft' },
};

/** The stored facts as a sentence. */
function describe(entry: AppNotification, nowMs: number, language: AppLanguage): string {
  const title = (language === 'ar' && entry.itemTitleAr) || entry.itemTitle;
  switch (entry.type) {
    case 'comment_on_post':
    case 'like_on_post':
      return say(entry.type === 'like_on_post' ? 'inbox.like' : 'inbox.comment', language, { name: entry.actorName ?? say('common.member', language), title });
    case 'content_hidden':
      return say(entry.targetType === 'comment' || entry.targetType === 'event' ? `inbox.hidden.${entry.targetType}` : 'inbox.hidden.post', language, { title });
    case 'content_restored':
      return say('inbox.restored', language, { title });
    case 'account_suspended':
      return say('inbox.suspended', language);
    case 'account_restored':
      return say('inbox.unsuspended', language);
    case 'report_closed':
      if (entry.isSecondLook) {
        return say(entry.targetType === 'user' ? 'inbox.secondLookPerson' : 'inbox.secondLook', language, { title });
      }
      return entry.targetType === 'user'
        ? say(entry.outcome === 'action_taken' ? 'inbox.answerPerson.action_taken' : 'inbox.answerPerson.dismissed', language, { title })
        : say(`inbox.answer.${entry.outcome}`, language, { title });
    case 'event_changed': {
      const { day, time } = describeEventTime(entry, nowMs, language);
      return say('inbox.eventChanged', language, { title, when: joinWords([day, time], language), where: getAreaName(entry.areaId)[language] });
    }
    case 'event_cancelled':
      return say('inbox.eventCancelled', language, { title });
  }
}

const isDecision = (entry: AppNotification): entry is Decision => entry.type === 'content_hidden' || entry.type === 'account_suspended';

/** Replies, what became of a report, changes to saved events, and decisions about what this person shared. */
export function Inbox() {
  const c = useCopy();
  const { user } = useAuth();
  const navigation = useNavigation<RootNavigation>();
  const entries = useInbox().slice(0, FIRST);
  const nowMs = useNow();
  const [openId, setOpenId] = React.useState<string | null>(null);
  const opened = entries.find((entry) => entry.id === openId);

  const open = (entry: AppNotification) => {
    if (!entry.isRead) {
      void markUserNotificationRead(user?.id, entry.id).catch(() => undefined);
    }
    if (isDecision(entry)) {
      setOpenId(entry.id);
    } else if (entry.itemId) {
      openItem(navigation, entry.itemId);
    }
  };

  return (
    <View>
      <SectionTitle>{c('inbox.title')}</SectionTitle>
      {entries.length === 0 ? (
        <T tone="ink2" style={styles.none}>
          {c('inbox.none')}
        </T>
      ) : null}
      <View style={styles.entries}>
        {entries.map((entry, index) => (
          <Entry key={entry.id} entry={entry} nowMs={nowMs} isLast={index === entries.length - 1} onOpen={() => open(entry)} />
        ))}
      </View>
      <DecisionSheet decision={opened && isDecision(opened) ? opened : null} onClose={() => setOpenId(null)} />
    </View>
  );
}

function Entry({ entry, nowMs, isLast, onOpen }: { entry: AppNotification; nowMs: number; isLast: boolean; onOpen: () => void }) {
  const theme = useTheme();
  const c = useCopy();
  const { language } = useLocalization();
  const { icon, tone, back } = LOOK[entry.type];

  return (
    <Press to={entry.itemId ? publicPath(entry.itemId) : undefined} onPress={onOpen} style={[styles.entry, isLast ? null : { borderBottomColor: theme.line, borderBottomWidth: 1 }]}>
      <View style={[styles.disc, { backgroundColor: theme[back] }]}>
        <Icon name={icon} size={21} tone={tone} filled={icon === 'heart'} />
      </View>
      <View style={styles.words}>
        <T kind={entry.isRead ? 'body' : 'label'}>{describe(entry, nowMs, language)}</T>
        <T kind="caption" tone="ink3">
          {formatAgo(entry.createdAt, nowMs, language)}
        </T>
      </View>
      {entry.isRead ? null : <View accessible accessibilityLabel={c('inbox.new')} style={[styles.new, { backgroundColor: theme.accent }]} />}
    </Press>
  );
}

const styles = StyleSheet.create({
  none: { paddingTop: 10 },
  entries: { paddingTop: 6 },
  entry: { alignItems: 'center', flexDirection: 'row', gap: 14, paddingVertical: 13 },
  disc: { alignItems: 'center', borderRadius: 22, height: 44, justifyContent: 'center', width: 44 },
  words: { flex: 1, minWidth: 0 },
  new: { borderRadius: 5, height: 10, width: 10 },
});
