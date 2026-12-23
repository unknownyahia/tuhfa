import React from 'react';
import { ScrollView, StyleSheet, useWindowDimensions, View, type StyleProp, type ViewStyle } from 'react-native';
import { useNavigation } from '@react-navigation/native';

import { env } from '../../config/env';
import { useAuth } from '../../context/AuthContext';
import { useLocalization } from '../../context/LocalizationContext';
import { COPY, useCopy } from '../../i18n/copy';
import { FOLDER } from '../../navigation/folder';
import { explorePath, PATHS } from '../../navigation/linking';
import type { ExploreParams, RootNavigation } from '../../navigation/types';
import { BRAND, type CategoryId, type LocalizedText } from '../../shared';
import { Button } from '../../ui/Button';
import { Chip } from '../../ui/Chip';
import { Icon } from '../../ui/Icon';
import type { IconName } from '../../ui/icons';
import { Brand } from '../../ui/Mark';
import { Press } from '../../ui/Press';
import { floating, PAGE_MAX, useTheme } from '../../ui/theme';
import { T } from '../../ui/T';
import { useNow } from '../../utils/useNow';
import { UpdateRow } from '../discovery/cards';
import { Names } from '../discovery/Names';
import { Scene } from '../discovery/Scene';
import { useDiscoveryFeed } from '../discovery/useDiscoveryFeed';
import { Bay } from '../home/Bay';
import { FreshRing } from '../people/Avatar';

/** Text that only this page uses. Everything else is in i18n/copy.ts. */
const WORDS = {
  intro: {
    en: 'Cafes, reading halls, beaches, camps and this week’s events, in English and Arabic.',
    ar: 'مقاهٍ وقاعات قراءة وشواطئ ومخيمات وفعاليات هذا الأسبوع، بالعربية والإنجليزية.',
  },
  mood: { en: 'What are you in the mood for?', ar: 'ما الذي يناسب مزاجك؟' },
  news: { en: 'News from people who are there', ar: 'أخبار ممن هم في المكان الآن' },
  newsBody: {
    en: 'Short updates, straight from the place. The ring around a name empties over a day, so you can see at a glance how fresh it is.',
    ar: 'تحديثات قصيرة من المكان نفسه. تفرغ الحلقة حول الاسم خلال يوم واحد، فتعرف بنظرة كم مضى على الخبر.',
  },
  now: { en: 'Just now', ar: 'الآن' },
  eight: { en: '8 hours', ar: '8 ساعات' },
  seventeen: { en: '17 hours', ar: '17 ساعة' },
  search: { en: 'Search the way you talk', ar: 'ابحث كما تتكلم' },
  searchBody: {
    en: 'English, Arabic, or a bit of both. {app} picks out what you mean, and you can take any part away.',
    ar: 'بالعربية أو الإنجليزية أو بمزيج منهما. تلتقط {app} ما تقصده، ويمكنك إزالة أي جزء.',
  },
  privacy: { en: 'Your exact position stays on your phone', ar: 'موقعك الدقيق يبقى في هاتفك' },
  join: { en: 'Look around first. Join when you have something to share.', ar: 'تصفّح أولًا، وانضم عندما يكون لديك ما تشاركه.' },
  start: { en: 'Start exploring', ar: 'ابدأ الاستكشاف' },
  legal: { en: 'Legal', ar: 'روابط قانونية' },
} as const satisfies Record<string, LocalizedText>;

const PROMISES: ReadonlyArray<{ icon: IconName; title: LocalizedText; body: LocalizedText }> = [
  {
    icon: 'locate',
    title: { en: 'Distances are worked out on your device', ar: 'المسافات تُحسب على جهازك' },
    body: {
      en: 'When you share, people see the place or the area. Never where you are standing.',
      ar: 'عندما تشارك، يرى الناس المكان أو المنطقة، ولا يرون أبدًا أين تقف.',
    },
  },
  {
    icon: 'person',
    title: { en: 'Hide your name when you like', ar: 'أخفِ اسمك متى شئت' },
    body: {
      en: 'One switch turns your name into “{app} member” on everything you share.',
      ar: 'مفتاح واحد يحوّل اسمك إلى «عضو في {app}» على كل ما تشاركه.',
    },
  },
  {
    icon: 'download',
    title: { en: 'Take your data, or delete it', ar: 'خذ بياناتك أو احذفها' },
    body: { en: 'Both are in the settings, ready when you are.', ar: 'كلاهما في الإعدادات، متى احتجت إليهما.' },
  },
];

const ORDER: readonly CategoryId[] = ['coffee', 'food', 'study', 'outdoors', 'fishing', 'camping', 'events', 'family', 'sights'];

/** Two searches people really type, and what each turns into. */
const SEARCHES: ReadonlyArray<{ text: string; dir: 'ltr' | 'rtl'; parts: ReadonlyArray<{ label: LocalizedText; icon?: IconName }> }> = [
  {
    text: 'مقهى هادئ في لوسيل',
    dir: 'rtl',
    parts: [
      { label: { en: 'Coffee', ar: 'قهوة' }, icon: 'coffee' },
      { label: { en: 'Quiet', ar: 'هادئ' } },
      { label: { en: 'Lusail', ar: 'لوسيل' }, icon: 'pin' },
    ],
  },
  {
    text: 'sunset fishing al wakrah',
    dir: 'ltr',
    parts: [
      { label: { en: 'Fishing', ar: 'الصيد' }, icon: 'fishing' },
      { label: { en: 'Sunset', ar: 'غروب' } },
      { label: { en: 'Al Wakrah', ar: 'الوكرة' }, icon: 'pin' },
    ],
  },
];

const DARK = '#08242F';

/** The page at "/": what this is, with a way in from everywhere. */
function Landing() {
  const theme = useTheme();
  const c = useCopy();
  const { width } = useWindowDimensions();
  const { language, setLanguagePreference } = useLocalization();
  const { isAuthenticated } = useAuth();
  const navigation = useNavigation<RootNavigation>();
  const w = (key: keyof typeof WORDS) => WORDS[key][language].replaceAll('{app}', BRAND.name[language]);
  const other = language === 'ar' ? ({ id: 'en', name: 'English' } as const) : ({ id: 'ar', name: 'العربية' } as const);
  const isArabic = language === 'ar';
  const isWide = width >= 900;
  const gutter = isWide ? 24 : 20;
  const wrap: StyleProp<ViewStyle> = { alignSelf: 'center', maxWidth: PAGE_MAX, paddingHorizontal: gutter, width: '100%' };
  const big = isWide ? Math.min(isArabic ? 66 : 74, width * (isArabic ? 0.047 : 0.052)) : Math.min(44, width * 0.1);
  const title = isWide ? 40 : 30;
  const explore = (params: ExploreParams = {}) => navigation.navigate('Main', { screen: 'Explore', params });

  React.useEffect(() => {
    if (isAuthenticated) {
      navigation.replace('Main');
    }
  }, [isAuthenticated, navigation]);

  const signIn = <Button label={c('auth.signIn')} tone="light" full={false} height={44} to={PATHS.signIn} onPress={() => navigation.navigate('Login')} />;

  return (
    <ScrollView style={{ backgroundColor: theme.ground, flex: 1 }}>
      <View style={[styles.hero, { minHeight: isWide ? 720 : 640 }]}>
        <Bay light="dusk" isWide={width >= 600} at={isWide ? [62, 100] : [50, 100]} shade={isWide ? 0.25 : 0.8} style={StyleSheet.absoluteFill} />
        <View role="banner" style={[wrap, styles.top]}>
          <Brand size={isWide ? 38 : 34} tone="white" />
          <View role="navigation" accessibilityLabel={c('nav.main')} style={styles.nav}>
            {isWide ? (
              <Press to={PATHS.explore} onPress={() => explore()} style={styles.navLink}>
                <T kind="label" size={16} tone="white">
                  {c('nav.explore')}
                </T>
              </Press>
            ) : null}
            <Press accessibilityLabel={other.name} onPress={() => void setLanguagePreference(other.id)} style={[styles.navLink, isWide ? null : styles.navLinkClose]}>
              <T kind="label" size={16} tone="white" dir={other.id === 'ar' ? 'rtl' : 'ltr'}>
                {other.name}
              </T>
            </Press>
            {signIn}
          </View>
        </View>
        <View style={[wrap, styles.heroWords, { gap: isWide ? 24 : 18, paddingTop: isWide ? 40 : 8 }]}>
          <T kind="display" heading={1} size={big} tone="white" style={{ maxWidth: isArabic ? 780 : 840 }}>
            {BRAND.tagline[language]}
          </T>
          <T kind="lead" size={isWide ? 20 : 17} tone="white" style={{ maxWidth: isArabic ? 640 : 520 }}>
            {w('intro')}
          </T>
          <Press
            to={PATHS.explore}
            onPress={() => explore({ focus: true })}
            style={[styles.search, floating(theme), { backgroundColor: theme.float }]}
          >
            <View style={styles.grow}>
              <T kind="label" size={isWide ? 18 : 16}>
                {c('home.searchExample')}
              </T>
              <T kind="caption" size={14} tone="ink3">
                {c('home.searchHint')}
              </T>
            </View>
            <View style={[styles.searchDisc, { backgroundColor: theme.fill }]}>
              <Icon name="search" size={24} tone="white" weight={2} />
            </View>
          </Press>
        </View>
      </View>

      <View style={[wrap, { paddingTop: isWide ? 88 : 56 }]}>
        <T kind="title" size={title} heading={2}>
          {w('mood')}
        </T>
        <View style={styles.scenes}>
          {ORDER.map((id) => (
            <Press key={id} to={explorePath({ categoryId: id })} onPress={() => explore({ categoryId: id })} style={[styles.scene, { width: width >= 1000 ? '33.333%' : width >= 620 ? '50%' : '100%' }]}>
              <Scene id={id} categoryId={id} isWhole style={{ borderRadius: 28, height: isWide ? 372 : 260 }} />
              <Names {...COPY[`category.${id}`]} size={20} />
            </Press>
          ))}
        </View>
      </View>

      <View style={[wrap, isWide ? styles.two : styles.one, { paddingTop: isWide ? 104 : 64 }]}>
        <View style={[styles.explain, isWide ? styles.half : null]}>
          <T kind="title" size={title} heading={2}>
            {w('news')}
          </T>
          <T kind="lead" size={18} tone="ink2" style={styles.reading}>
            {w('newsBody')}
          </T>
          <Rings labels={[w('now'), w('eight'), w('seventeen')]} />
        </View>
        <View style={isWide ? styles.half : null}>
          <LatestNews />
        </View>
      </View>

      <View style={{ backgroundColor: theme.shell, marginTop: isWide ? 104 : 64 }}>
        <View style={[wrap, isWide ? styles.two : styles.one, { alignItems: isWide ? 'center' : undefined, paddingVertical: isWide ? 80 : 56 }]}>
          <View style={[styles.explain, isWide ? styles.half : null]}>
            <T kind="title" size={title} heading={2}>
              {w('search')}
            </T>
            <T kind="lead" size={18} tone="ink2" style={styles.reading}>
              {w('searchBody')}
            </T>
          </View>
          <View style={[styles.examples, isWide ? styles.half : null]}>
            {SEARCHES.map((example) => (
              <View key={example.text} style={styles.example}>
                <Press
                  to={explorePath({ text: example.text })}
                  onPress={() => explore({ text: example.text })}
                  accessibilityLabel={`${c('common.search')}: ${example.text}`}
                  style={[styles.exampleBox, { backgroundColor: theme.float, flexDirection: (example.dir === 'rtl') === isArabic ? 'row' : 'row-reverse' }]}
                >
                  <Icon name="search" size={22} tone="ink3" />
                  <T kind="lead" size={18} dir={example.dir} style={styles.grow}>
                    {example.text}
                  </T>
                </Press>
                <View accessibilityElementsHidden aria-hidden pointerEvents="none" style={styles.exampleParts}>
                  {example.parts.map((part) => (
                    <Chip key={part.label.en} label={part.label[language]} icon={part.icon} isOn end="remove" tabIndex={-1} />
                  ))}
                </View>
              </View>
            ))}
          </View>
        </View>
      </View>

      <View style={[wrap, { paddingVertical: isWide ? 96 : 64 }]}>
        <T kind="title" size={title} heading={2}>
          {w('privacy')}
        </T>
        <View style={[isWide ? styles.two : styles.one, styles.promises]}>
          {PROMISES.map((promise) => (
            <View key={promise.icon} style={[styles.promise, isWide ? styles.half : null]}>
              <Icon name={promise.icon} size={34} tone="sea" weight={1.5} />
              <T kind="name" size={21} heading={3}>
                {promise.title[language]}
              </T>
              <T kind="lead" tone="ink2">
                {promise.body[language].replaceAll('{app}', BRAND.name[language])}
              </T>
            </View>
          ))}
        </View>
      </View>

      <View style={styles.join}>
        {/* On a phone the calm side of the picture, so that the moon is not behind the words. */}
        <Bay light="night" isWide at={[width >= 600 ? 60 : 20, 80]} isFirst={false} style={StyleSheet.absoluteFill} />
        <View style={[wrap, styles.joinWords, { paddingVertical: isWide ? 130 : 90 }]}>
          <T kind="title" size={isWide ? 48 : 32} heading={2} tone="white" style={{ maxWidth: isWide ? 560 : 340 }}>
            {w('join')}
          </T>
          <View style={styles.joinButtons}>
            <Button label={w('start')} full={false} height={56} to={PATHS.home} onPress={() => navigation.navigate('Main', { screen: 'Home' })} />
            <Button label={c('auth.create')} tone="light" full={false} height={56} to={PATHS.register} onPress={() => navigation.navigate('Register')} />
          </View>
        </View>
      </View>

      <View role="contentinfo" style={styles.foot}>
        <View style={[wrap, styles.footRow]}>
          <Brand size={34} tone="white" />
          <View role="navigation" accessibilityLabel={w('legal')} style={styles.footLinks}>
            <FootLink label={c('settings.how')} href={FOLDER + PATHS.howItWorks} />
            <FootLink label={c('settings.terms')} href={`${FOLDER}${PATHS.terms}#${language}`} />
            <FootLink label={c('settings.privacy')} href={`${FOLDER}${PATHS.privacy}#${language}`} />
            <FootLink label={c('settings.delete')} href={`${FOLDER}/legal/delete-account.html#${language}`} />
            <FootLink label={c('settings.support')} href={`mailto:${env.supportEmail}`} />
          </View>
        </View>
      </View>
    </ScrollView>
  );
}

function LatestNews() {
  const c = useCopy();
  const nowMs = useNow();
  const { items } = useDiscoveryFeed({ sort: 'recent' });
  const updates = items.filter((item) => item.kind === 'update').slice(0, 3);
  return updates.length > 0 ? (
    <>
      {updates.map((item, index) => (
        <UpdateRow key={item.itemId} item={item} nowMs={nowMs} isLast={index === updates.length - 1} />
      ))}
    </>
  ) : (
    <T kind="lead" tone="ink2">
      {c('home.freshEmpty')}
    </T>
  );
}

const HOURS = [0.2, 8, 17];

function Rings({ labels }: { labels: string[] }) {
  const { language } = useLocalization();
  const name = language === 'ar' ? 'نور' : 'Noor';
  const nowMs = 100 * 3_600_000;
  return (
    <View style={styles.rings}>
      {labels.map((label, index) => (
        <View key={label} style={styles.ring}>
          <FreshRing name={name} seed="noor" sharedAt={nowMs - HOURS[index] * 3_600_000} nowMs={nowMs} size={72} />
          <T kind="caption" size={14} tone="ink3">
            {label}
          </T>
        </View>
      ))}
    </View>
  );
}

function FootLink({ label, href }: { label: string; href: string }) {
  return (
    <T kind="body" style={styles.footLink} {...({ href } as object)}>
      {label}
    </T>
  );
}

export const LandingScreen: React.ComponentType | null = Landing;

const styles = StyleSheet.create({
  grow: { flex: 1, minWidth: 0 },
  hero: { backgroundColor: '#0F424D', overflow: 'hidden' },
  top: { alignItems: 'center', flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'space-between', paddingVertical: 26 },
  nav: { alignItems: 'center', flexDirection: 'row', gap: 8 },
  navLink: { justifyContent: 'center', minHeight: 44, paddingHorizontal: 14 },
  navLinkClose: { paddingHorizontal: 8 },
  heroWords: { alignItems: 'flex-start' },
  search: { alignItems: 'center', borderRadius: 36, flexDirection: 'row', gap: 14, maxWidth: 600, minHeight: 72, paddingEnd: 10, paddingStart: 28, width: '100%' },
  searchDisc: { alignItems: 'center', borderRadius: 26, height: 52, justifyContent: 'center', width: 52 },
  scenes: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -12, paddingTop: 32, rowGap: 32 },
  scene: { gap: 14, paddingHorizontal: 12 },
  two: { alignItems: 'flex-start', flexDirection: 'row', gap: 88 },
  one: { gap: 32 },
  half: { flex: 1, minWidth: 0 },
  explain: { gap: 18 },
  reading: { maxWidth: 460 },
  rings: { flexDirection: 'row', gap: 22, paddingTop: 10 },
  ring: { alignItems: 'center', gap: 8 },
  examples: { gap: 28 },
  example: { gap: 12 },
  exampleBox: { alignItems: 'center', borderRadius: 30, gap: 12, minHeight: 60, paddingHorizontal: 24 },
  exampleParts: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  promises: { gap: 48, paddingTop: 36 },
  promise: { gap: 12 },
  join: { backgroundColor: DARK, overflow: 'hidden' },
  joinWords: { alignItems: 'flex-start', gap: 26 },
  joinButtons: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  foot: { backgroundColor: DARK },
  footRow: { alignItems: 'center', flexDirection: 'row', flexWrap: 'wrap', gap: 18, justifyContent: 'space-between', paddingBottom: 38, paddingTop: 30 },
  footLinks: { columnGap: 26, flexDirection: 'row', flexShrink: 1, flexWrap: 'wrap' },
  footLink: { color: '#C6D8D6', paddingVertical: 11 },
});
