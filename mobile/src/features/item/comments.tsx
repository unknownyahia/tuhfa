import React from 'react';
import { Platform, StyleSheet, TextInput, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';

import { useAuth } from '../../context/AuthContext';
import { useLocalization } from '../../context/LocalizationContext';
import { useCopy } from '../../i18n/copy';
import { formatAgo } from '../../i18n/format';
import { PATHS } from '../../navigation/linking';
import type { RootNavigation } from '../../navigation/types';
import { createRequestId } from '../../repositories/apiClient';
import { addComment, deleteComment, observeComments, type CommentView } from '../../services/commentService';
import { LIMITS } from '../../shared';
import { Button, IconButton } from '../../ui/Button';
import { nameOnce, useInputDirection } from '../../ui/Field';
import { FACES } from '../../ui/fonts';
import { toast } from '../../ui/messages';
import { Sheet } from '../../ui/Sheet';
import { useTheme } from '../../ui/theme';
import { T } from '../../ui/T';
import { getFailureMessage } from '../../utils/failureMessage';
import { ContributeStep, useContributeStep } from '../account/ContributeStep';
import { Avatar } from '../people/Avatar';
import { useBlockedIds } from '../people/useBlockedIds';
import { ReportSheet } from './ReportSheet';

/** Browsers start a text box two rows tall. This one starts with one and grows. */
const ONE_ROW = Platform.OS === 'web' ? ({ rows: 1 } as object) : null;

export function useComments(postId: string) {
  const blocked = useBlockedIds();
  const [comments, setComments] = React.useState<CommentView[]>([]);
  React.useEffect(() => observeComments(postId, setComments, () => undefined), [postId]);
  return { visible: comments.filter((comment) => !blocked.has(comment.authorId)) };
}

export function CommentList({ postId, comments, nowMs }: { postId: string; comments: readonly CommentView[]; nowMs: number }) {
  const theme = useTheme();
  const c = useCopy();
  const { user } = useAuth();
  const { language } = useLocalization();
  const [reported, setReported] = React.useState<CommentView | null>(null);

  const remove = (comment: CommentView) =>
    deleteComment(postId, comment.commentId)
      .then(() => toast(c('update.deleted')))
      .catch((error) => toast(getFailureMessage(error, language), 'bad'));

  return (
    <View role="list">
      {comments.map((comment, index) => (
        <View key={comment.commentId} role="listitem" style={[styles.comment, index > 0 ? { borderTopColor: theme.line, borderTopWidth: 1 } : null]}>
          <Avatar name={comment.authorName} seed={comment.authorId} size={36} />
          <View style={styles.grow}>
            <View style={styles.who}>
              <T kind="strong" size={13} dir="name" style={styles.grow}>
                {comment.authorName ?? c('common.member')}
              </T>
              <T kind="caption" tone="ink3">
                {formatAgo(comment.createdAt, nowMs, language)}
              </T>
            </View>
            <T kind="body" size={16} dir="own">
              {comment.text}
            </T>
          </View>
          {comment.authorId === user?.id ? (
            <IconButton icon="trash" label={`${c('comments.delete')}: ${comment.text}`} look="plain" tone="ink3" onPress={() => void remove(comment)} style={styles.action} />
          ) : (
            <IconButton icon="flag" label={`${c('comments.report')}: ${comment.text}`} look="plain" tone="ink3" onPress={() => setReported(comment)} style={styles.action} />
          )}
        </View>
      ))}
      <ReportSheet
        target={{ targetType: 'comment', targetId: reported?.commentId ?? '', postId }}
        authorId={reported?.authorId}
        isOpen={reported !== null}
        onClose={() => setReported(null)}
      />
    </View>
  );
}

/** Says something back. People who may not yet are shown the one step that is missing. */
export function CommentBox({ postId }: { postId: string }) {
  const theme = useTheme();
  const c = useCopy();
  const { language } = useLocalization();
  const navigation = useNavigation<RootNavigation>();
  const step = useContributeStep();
  const [text, setText] = React.useState('');
  const [requestId, setRequestId] = React.useState(createRequestId);
  const [isSending, setIsSending] = React.useState(false);
  const [showsStep, setShowsStep] = React.useState(false);
  const direction = useInputDirection(text);

  React.useEffect(() => {
    if (step === null) {
      setShowsStep(false);
    }
  }, [step]);

  if (step === 'signIn') {
    return <Button label={c('comments.signIn')} tone="quiet" to={PATHS.signIn} onPress={() => navigation.navigate('Login')} />;
  }
  if (step !== null) {
    return (
      <>
        <Button label={c('comments.write')} tone="quiet" icon="comment" onPress={() => setShowsStep(true)} />
        <Sheet title={c('comments.write')} isOpen={showsStep} onClose={() => setShowsStep(false)}>
          <ContributeStep step={step} heading={2} />
        </Sheet>
      </>
    );
  }

  const send = async () => {
    if (!text.trim() || isSending) {
      return;
    }
    setIsSending(true);
    try {
      await addComment({ requestId, postId, text });
      setText('');
      setRequestId(createRequestId());
    } catch (error) {
      // The text and its requestId stay, so pressing Send again cannot post it twice.
      toast(getFailureMessage(error, language), 'bad');
    } finally {
      setIsSending(false);
    }
  };

  return (
    <View style={styles.box}>
      <TextInput
        accessibilityLabel={nameOnce(c('comments.write'), text)}
        maxLength={LIMITS.commentText}
        multiline
        onChangeText={setText}
        placeholder={c('comments.write')}
        placeholderTextColor={theme.ink3}
        selectionColor={theme.accent}
        value={text}
        {...direction.web}
        {...ONE_ROW}
        style={[styles.input, FACES.text, { backgroundColor: theme.shell, color: theme.ink }, direction.style]}
      />
      <IconButton icon="send" label={c('comments.send')} look="primary" size={48} disabled={!text.trim() || isSending} onPress={() => void send()} />
    </View>
  );
}

const styles = StyleSheet.create({
  comment: { flexDirection: 'row', gap: 12, paddingVertical: 14 },
  grow: { flex: 1, minWidth: 0 },
  who: { flexDirection: 'row', gap: 12 },
  action: { marginEnd: -10, marginVertical: -4 },
  box: { alignItems: 'flex-end', flexDirection: 'row', gap: 10 },
  input: { borderRadius: 24, flex: 1, fontSize: 16, lineHeight: 22, maxHeight: 132, minHeight: 48, minWidth: 0, paddingBottom: 12, paddingHorizontal: 20, paddingTop: 12 },
});
