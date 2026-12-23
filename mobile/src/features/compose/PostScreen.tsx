import React from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAuth } from '../../context/AuthContext';
import { useLocalization } from '../../context/LocalizationContext';
import { FAILURE_COPY, fill, useCopy } from '../../i18n/copy';
import { itemPath } from '../../navigation/linking';
import type { MainTabParamList, RootNavigation } from '../../navigation/types';
import { CATEGORY_IDS, LIMITS } from '../../shared';
import { Button } from '../../ui/Button';
import { Chip } from '../../ui/Chip';
import { nameOnce, useInputDirection } from '../../ui/Field';
import { FACES } from '../../ui/fonts';
import { Mark, ShutShell } from '../../ui/Mark';
import { Notice } from '../../ui/Notice';
import { Column, Frame } from '../../ui/Page';
import { Centre } from '../../ui/States';
import { useLayout, useTheme } from '../../ui/theme';
import { T } from '../../ui/T';
import { ContributeStep, useContributeStep } from '../account/ContributeStep';
import { useOwnProfile } from '../account/useOwnProfile';
import { useFlags } from '../config/PublicConfigContext';
import { FreshRing } from '../people/Avatar';
import { Photo } from '../discovery/Photo';
import { PhotoField } from './PhotoField';
import { PlacePicker, PlacePromise } from './PlacePicker';
import { useComposer, type Published } from './useComposer';

/** Two lines about what you found. The page looks like the update it will become. */
export function PostScreen() {
  const { params } = useRoute<RouteProp<MainTabParamList, 'Post'>>();
  const step = useContributeStep();
  const { posting } = useFlags();
  const { language } = useLocalization();
  const composer = useComposer(params?.placeId);

  if (!posting) {
    return (
      <Middle>
        <Centre picture={<ShutShell />} title={fill(FAILURE_COPY.feature_disabled[language], language)} />
      </Middle>
    );
  }
  if (step) {
    return (
      <Middle>
        <ContributeStep step={step} />
      </Middle>
    );
  }
  return composer.published ? <Done published={composer.published} onAnother={composer.startAnother} /> : <Form composer={composer} />;
}

function Middle({ children }: React.PropsWithChildren) {
  return (
    <Frame>
      {children}
    </Frame>
  );
}

function Form({ composer }: { composer: ReturnType<typeof useComposer> }) {
  const theme = useTheme();
  const c = useCopy();
  const { user } = useAuth();
  const { publicName } = useOwnProfile();
  const { isWide } = useLayout();
  const insets = useSafeAreaInsets();
  const { change, notice, photo, place, text, title } = composer;
  const words = React.useRef<TextInput>(null);
  const titleSide = useInputDirection(title);
  const textSide = useInputDirection(text);
  const nowMs = Date.now();

  return (
    <Frame
      footer={
        <View style={styles.footer}>
          {place.location && !place.hint ? <PlacePromise message={place.message} /> : null}
          <Button label={c('post.publish')} loading={composer.isPublishing} onPress={() => void composer.publish()} />
        </View>
      }
    >
      <Column width={680} style={[styles.page, { paddingTop: insets.top + (isWide ? 40 : 16) }]}>
        <T kind="page" heading={1}>
          {c('post.title')}
        </T>
        {notice ? <Notice tone={notice.tone}>{notice.text}</Notice> : null}
        <View style={styles.update}>
          <FreshRing name={publicName} seed={user?.id ?? null} sharedAt={nowMs} nowMs={nowMs} />
          <View style={[styles.words, { borderBottomColor: theme.line }]}>
            <TextInput
              accessibilityLabel={c('post.heading')}
              maxLength={LIMITS.title}
              onChangeText={(next) => change({ title: next })}
              onSubmitEditing={() => words.current?.focus()}
              placeholder={c('post.headingExample')}
              placeholderTextColor={theme.ink3}
              returnKeyType="next"
              selectionColor={theme.accent}
              value={title}
              {...titleSide.web}
              style={[styles.title, FACES.name, { color: theme.ink }, titleSide.style]}
            />
            <TextInput
              ref={words}
              accessibilityLabel={nameOnce(c('post.words'), text)}
              maxLength={LIMITS.updateText}
              multiline
              onChangeText={(next) => change({ text: next })}
              placeholder={c('post.words')}
              placeholderTextColor={theme.ink3}
              selectionColor={theme.accent}
              value={text}
              {...textSide.web}
              style={[styles.text, FACES.text, { color: theme.ink2 }, textSide.style]}
            />
            <T kind="caption" tone="ink3" align="end">
              {c('post.count', { count: text.length, limit: LIMITS.updateText })}
            </T>
            <PhotoField photo={photo} disabled={composer.isPublishing} />
          </View>
        </View>
        <PlacePicker place={place} label={c('post.where')} />
        <View accessibilityRole="radiogroup" accessibilityLabel={c('post.kind')} style={styles.kinds}>
          <T kind="label">{c('post.kind')}</T>
          <View style={styles.chips}>
            {CATEGORY_IDS.map((id) => (
              <Chip
                key={id}
                label={c(`category.${id}`)}
                icon={id}
                isOn={id === composer.categoryId}
                accessibilityRole="radio"
                accessibilityState={{ checked: id === composer.categoryId }}
                onPress={() => composer.chooseKind(id)}
              />
            ))}
          </View>
        </View>
      </Column>
    </Frame>
  );
}

function Done({ published, onAnother }: { published: Published; onAnother: () => void }) {
  const theme = useTheme();
  const c = useCopy();
  const { user } = useAuth();
  const { publicName } = useOwnProfile();
  const navigation = useNavigation<RootNavigation>();
  const nowMs = Date.now();

  return (
    <Middle>
      <Centre picture={<Mark size={132} />} title={c('post.done')} body={c('post.doneHint', { place: published.place })}>
        <View style={[styles.preview, { backgroundColor: theme.shell }]}>
          <FreshRing name={publicName} seed={user?.id ?? null} sharedAt={nowMs} nowMs={nowMs} />
          <View style={styles.previewWords}>
            <T kind="name" dir="own">
              {published.title}
            </T>
            <T tone="ink2" dir="own" numberOfLines={3}>
              {published.text}
            </T>
            {published.photo ? <Photo url={published.photo.uri} ratio={published.photo.ratio} maxHeight={180} /> : null}
            <T kind="caption" tone="ink3">
              {c('time.justNow')}
            </T>
          </View>
        </View>
        <Button
          label={c('post.see')}
          to={itemPath('update', published.itemId)}
          onPress={() => {
            onAnother();
            navigation.navigate('Update', { id: published.itemId });
          }}
        />
        <Button label={c('post.another')} tone="text" height={44} onPress={onAnother} />
      </Centre>
    </Middle>
  );
}

const styles = StyleSheet.create({
  page: { gap: 22, paddingBottom: 28 },
  footer: { gap: 10 },
  update: { flexDirection: 'row', gap: 14 },
  words: { borderBottomWidth: 1, flex: 1, gap: 6, minWidth: 0, paddingBottom: 12 },
  title: { fontSize: 20, minHeight: 40, padding: 0 },
  text: { fontSize: 17, lineHeight: 27, minHeight: 86, padding: 0, textAlignVertical: 'top' },
  kinds: { gap: 10 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  preview: { borderRadius: 24, flexDirection: 'row', gap: 14, marginBottom: 10, paddingHorizontal: 18, paddingVertical: 16 },
  previewWords: { flex: 1, gap: 3, minWidth: 0 },
});
