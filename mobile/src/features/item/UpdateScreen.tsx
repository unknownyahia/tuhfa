import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAuth } from '../../context/AuthContext';
import { useLocalization } from '../../context/LocalizationContext';
import { sayCount, useCopy } from '../../i18n/copy';
import { formatAgo } from '../../i18n/format';
import type { RootNavigation, RootStackParamList } from '../../navigation/types';
import { deletePost } from '../../services/postService';
import { observeOwnLike, setPostLiked } from '../../services/reactionService';
import { publicItemId } from '../../shared';
import { IconButton } from '../../ui/Button';
import { Icon } from '../../ui/Icon';
import { confirm, toast } from '../../ui/messages';
import { Notice } from '../../ui/Notice';
import { Column, Frame, useGoBack } from '../../ui/Page';
import { Press } from '../../ui/Press';
import { useLayout, useTheme } from '../../ui/theme';
import { T } from '../../ui/T';
import { getFailureMessage } from '../../utils/failureMessage';
import { useNow } from '../../utils/useNow';
import type { ItemView } from '../discovery/discoveryRepository';
import { Photo } from '../discovery/Photo';
import { FreshRing } from '../people/Avatar';
import { SaveButton } from '../saved/SaveButton';
import { CommentBox, CommentList, useComments } from './comments';
import { EditUpdateSheet } from './EditUpdateSheet';
import { ItemWaiting } from './ItemFrame';
import { PlaceLink } from './PlaceLink';
import { ReportSheet } from './ReportSheet';
import { useItem, useItemActions } from './useItem';

export function UpdateScreen() {
  const { params } = useRoute<RouteProp<RootStackParamList, 'Update'>>();
  const state = useItem('update', params.id);
  return state.item ? <Update key={params.id} item={state.item} isStale={state.isStale} /> : <ItemWaiting state={state} />;
}

/** What someone saw, large, then where it was and what people say about it. */
function Update({ item, isStale }: { item: ItemView; isStale: boolean }) {
  const theme = useTheme();
  const c = useCopy();
  const { language } = useLocalization();
  const { user } = useAuth();
  const { isWide } = useLayout();
  const insets = useSafeAreaInsets();
  const nowMs = useNow();
  const goBack = useGoBack();
  const { share } = useItemActions(item);
  const comments = useComments(item.itemId);
  const [sheet, setSheet] = React.useState<'report' | 'edit' | null>(null);
  const isOwn = item.authorId !== null && item.authorId === user?.id;

  const remove = async () => {
    const isSure = await confirm({ title: c('update.deleteTitle'), body: c('update.deleteBody'), confirm: c('update.delete'), cancel: c('common.cancel') });
    if (!isSure) {
      return;
    }
    try {
      await deletePost(item.itemId);
      toast(c('update.deleted'));
      goBack();
    } catch (error) {
      toast(getFailureMessage(error, language), 'bad');
    }
  };

  return (
    <Frame footer={<CommentBox postId={item.itemId} />}>
      <Column width={680} style={{ paddingBottom: 24, paddingTop: insets.top + (isWide ? 28 : 9) }}>
        <View style={styles.bar}>
          <IconButton icon="back" label={c('common.back')} onPress={goBack} />
          <View style={styles.barEnd}>
            <IconButton icon="share" label={c('item.share')} onPress={() => void share()} />
            <SaveButton itemId={publicItemId('update', item.itemId)} name={item.title} look="shell" />
            {isOwn ? (
              <>
                <IconButton icon="edit" label={c('update.edit')} onPress={() => setSheet('edit')} />
                <IconButton icon="trash" label={c('update.delete')} onPress={() => void remove()} />
              </>
            ) : (
              <IconButton icon="more" label={c('update.report')} onPress={() => setSheet('report')} />
            )}
          </View>
        </View>

        {isStale ? (
          <Notice tone="time" icon="offline">
            {c('feed.offlineNow')}
          </Notice>
        ) : null}

        <View style={styles.author}>
          <FreshRing name={item.authorName} seed={item.authorId} sharedAt={item.activityAt} nowMs={nowMs} size={60} />
          <View style={styles.grow}>
            <T kind="strong" size={17} dir="name">
              {item.authorName ?? c('common.member')}
            </T>
            <T kind="label" tone="accent">
              {formatAgo(item.activityAt, nowMs, language)}
            </T>
            {item.changedAt !== null ? (
              <T kind="caption" tone="ink3">
                {c('update.edited', { time: formatAgo(item.changedAt, nowMs, language) })}
              </T>
            ) : null}
          </View>
        </View>
        <T kind="title" size={32} heading={1} dir="own" style={styles.title}>
          {item.title}
        </T>
        {item.body ? (
          <T kind="lead" size={19} tone="ink2" dir="own" style={styles.words}>
            {item.body}
          </T>
        ) : null}
        {item.imageUrl ? (
          <View style={styles.photo}>
            <Photo url={item.imageUrl} ratio={item.imageRatio} label={c('photo.label')} />
          </View>
        ) : null}
        <View style={styles.place}>
          <PlaceLink item={item} size={72} isCard />
        </View>
        <View style={styles.reactions}>
          <LikeButton postId={item.itemId} likeCount={item.likeCount} />
          <T kind="label" tone="ink3" heading={2}>
            {comments.visible.length > 0 ? sayCount('comments', comments.visible.length, language) : c('comments.none')}
          </T>
        </View>
        <View style={{ borderTopColor: theme.line, borderTopWidth: 1 }}>
          <CommentList postId={item.itemId} comments={comments.visible} nowMs={nowMs} />
        </View>
      </Column>
      <ReportSheet
        target={{ targetType: 'post', targetId: item.itemId }}
        authorId={isOwn ? null : item.authorId}
        isOpen={sheet === 'report'}
        onClose={() => setSheet(null)}
        onBlocked={goBack}
      />
      {isOwn ? <EditUpdateSheet item={item} isOpen={sheet === 'edit'} onClose={() => setSheet(null)} /> : null}
    </Frame>
  );
}

function LikeButton({ postId, likeCount }: { postId: string; likeCount: number }) {
  const theme = useTheme();
  const c = useCopy();
  const { language } = useLocalization();
  const { user } = useAuth();
  const userId = user?.id;
  const navigation = useNavigation<RootNavigation>();
  const [isLiked, setIsLiked] = React.useState(false);

  React.useEffect(() => (userId ? observeOwnLike(postId, userId, setIsLiked) : setIsLiked(false)), [postId, userId]);

  const toggle = async () => {
    if (!user) {
      navigation.navigate('Login');
      return;
    }
    const wanted = !isLiked;
    setIsLiked(wanted);
    try {
      await setPostLiked(postId, wanted);
    } catch (error) {
      setIsLiked(!wanted);
      toast(getFailureMessage(error, language), 'bad');
    }
  };

  const count = sayCount('likes', likeCount, language);
  return (
    <Press
      accessibilityLabel={`${c(isLiked ? 'update.unlike' : 'update.like')}. ${count}`}
      onPress={() => void toggle()}
      style={[styles.like, { backgroundColor: isLiked ? theme.accentSoft : theme.shell }]}
    >
      <Icon name="heart" size={21} tone={isLiked ? 'accent' : 'ink'} filled={isLiked} />
      <T kind="strong" tone={isLiked ? 'accent' : 'ink'}>
        {likeCount > 0 ? count : c('update.like')}
      </T>
    </Press>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 20, marginHorizontal: -4 },
  barEnd: { flexDirection: 'row', gap: 10 },
  author: { alignItems: 'center', flexDirection: 'row', gap: 14 },
  grow: { flex: 1, minWidth: 0 },
  title: { marginTop: 20 },
  words: { marginTop: 10 },
  photo: { marginTop: 18 },
  place: { marginTop: 22 },
  reactions: { alignItems: 'center', flexDirection: 'row', gap: 10, justifyContent: 'space-between', paddingBottom: 14, paddingTop: 20 },
  like: { alignItems: 'center', borderRadius: 22, flexDirection: 'row', gap: 8, minHeight: 44, paddingHorizontal: 16 },
});
