import React from 'react';
import { StyleSheet, View } from 'react-native';

import { useLocalization } from '../../context/LocalizationContext';
import { useCopy } from '../../i18n/copy';
import { createRequestId } from '../../repositories/apiClient';
import { loadOwnPost, updatePost } from '../../services/postService';
import { CATEGORY_IDS, LIMITS, type CategoryId } from '../../shared';
import { Button } from '../../ui/Button';
import { Chip } from '../../ui/Chip';
import { Field } from '../../ui/Field';
import { toast } from '../../ui/messages';
import { Notice } from '../../ui/Notice';
import { Sheet } from '../../ui/Sheet';
import { T } from '../../ui/T';
import { getFailureMessage } from '../../utils/failureMessage';
import { PhotoField } from '../compose/PhotoField';
import { usePhoto } from '../compose/usePhoto';
import type { ItemView } from '../discovery/discoveryRepository';

/** Corrects one's own update. Where it was cannot change: that would be another update. */
export function EditUpdateSheet({ item, isOpen, onClose }: { item: ItemView; isOpen: boolean; onClose: () => void }) {
  const c = useCopy();
  const { language } = useLocalization();
  const [title, setTitle] = React.useState(item.title);
  const [text, setText] = React.useState(item.body);
  const [categoryId, setCategoryId] = React.useState<CategoryId>(item.categoryId);
  const [version, setVersion] = React.useState<number | null>(null);
  const [isBusy, setIsBusy] = React.useState(false);
  const [error, setError] = React.useState<unknown>(null);
  const photo = usePhoto(item.imageUrl ? { uri: item.imageUrl, ratio: item.imageRatio } : null);
  const { startOver: keepStoredPhoto } = photo;

  // Starts from what is stored each time it opens, not while someone is typing.
  React.useEffect(() => {
    if (!isOpen) {
      return undefined;
    }
    let isCurrent = true;
    setVersion(null);
    setError(null);
    keepStoredPhoto();
    loadOwnPost(item.itemId)
      .then((post) => {
        if (isCurrent) {
          setTitle(post.title);
          setText(post.text);
          setCategoryId(post.categoryId);
          setVersion(post.version);
        }
      })
      .catch((caught) => isCurrent && setError(caught));
    return () => {
      isCurrent = false;
    };
  }, [isOpen, item.itemId, keepStoredPhoto]);

  const save = async () => {
    if (version === null) {
      return;
    }
    setIsBusy(true);
    setError(null);
    try {
      const photoId = await photo.send({ kind: 'update', postId: item.itemId });
      await updatePost({ requestId: createRequestId(), postId: item.itemId, version, title, text, categoryId, photoId });
      onClose();
      toast(c('common.saved'));
    } catch (caught) {
      setError(caught);
    } finally {
      setIsBusy(false);
    }
  };

  // What is typed before the stored update arrives would be overwritten by it.
  const isReady = version !== null;

  return (
    <Sheet title={c('update.edit')} isOpen={isOpen} onClose={onClose}>
      <Field label={c('post.heading')} value={title} onChangeText={setTitle} maxLength={LIMITS.title} editable={isReady} />
      <Field label={c('post.words')} value={text} onChangeText={setText} maxLength={LIMITS.updateText} multiline editable={isReady} />
      <PhotoField photo={photo} disabled={!isReady || isBusy} />
      <View style={styles.kinds}>
        <T kind="label">{c('post.kind')}</T>
        <View style={styles.chips}>
          {CATEGORY_IDS.map((id) => (
            <Chip key={id} label={c(`category.${id}`)} icon={id} isOn={id === categoryId} accessibilityRole="radio" accessibilityState={{ checked: id === categoryId }} onPress={() => setCategoryId(id)} />
          ))}
        </View>
      </View>
      {error ? <Notice tone="bad">{getFailureMessage(error, language)}</Notice> : null}
      <Button label={c('common.save')} disabled={!isReady || !title.trim() || !text.trim()} loading={isBusy} onPress={() => void save()} />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  kinds: { gap: 10 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
