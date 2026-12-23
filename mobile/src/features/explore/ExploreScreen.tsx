import React from 'react';
import { FlatList, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useIsFocused, useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useLocalization } from '../../context/LocalizationContext';
import { say, sayCount, useCopy } from '../../i18n/copy';
import { formatDistance, formatMoment } from '../../i18n/format';
import { itemPath, PATHS } from '../../navigation/linking';
import { openItem, type RootNavigation } from '../../navigation/types';
import { CATEGORY_IDS, getAreaName, isAreaId, NEAR_ME, publicItemId, type Bounds, type SortMode } from '../../shared';
import { Button, IconButton, TextButton } from '../../ui/Button';
import { Chip } from '../../ui/Chip';
import { RadioList } from '../../ui/Choice';
import { FACES } from '../../ui/fonts';
import { Icon } from '../../ui/Icon';
import { INSIDE_BOX, useInputDirection } from '../../ui/Field';
import { EmptyShell } from '../../ui/Mark';
import { Notice } from '../../ui/Notice';
import { WITH_KEYBOARD } from '../../ui/Page';
import { Press } from '../../ui/Press';
import { Sheet } from '../../ui/Sheet';
import { Shelf } from '../../ui/Shelf';
import { CardBone, Centre, RowBones } from '../../ui/States';
import { StatusStyle } from '../../ui/StatusStyle';
import { EDGE, floating, TOUCH, useLayout, useTheme } from '../../ui/theme';
import { T } from '../../ui/T';
import type { AppLanguage } from '../../types/profile';
import { useNow } from '../../utils/useNow';
import { writeToUs } from '../../utils/writeToUs';
import { useFlags } from '../config/PublicConfigContext';
import { AreaSheet } from '../discovery/AreaSheet';
import { EventFeature, PlaceCard, UpdateRow, WideRow } from '../discovery/cards';
import type { ItemView } from '../discovery/discoveryRepository';
import { getArea, getItemPlace, getItemTitle, joinWords } from '../discovery/itemText';
import { NothingYet } from '../discovery/NothingYet';
import { Scene } from '../discovery/Scene';
import { toPins, type ResultsMapHandle } from '../map/model';
import { ResultsMap } from '../map/ResultsMap';
import { SaveButton } from '../saved/SaveButton';
import { AreaSummary } from './AreaSummary';
import { SORTS, useExplore } from './useExplore';

const idOf = (item: ItemView) => publicItemId(item.kind, item.itemId);

/** Search by words, by what they mean, by area or by map. Side by side when there is room. */
export function ExploreScreen() {
  const { isWide } = useLayout();
  const explore = useExplore();
  const [selectedId, setSelectedId] = React.useState<string | null>(null);
  const isMap = !isWide && explore.view === 'map';

  // A chosen pin that is no longer among the results would leave a card about nothing.
  const selected = explore.feed.items.find((item) => idOf(item) === selectedId) ?? null;

  if (isWide) {
    return <Wide explore={explore} selected={selected} onSelect={setSelectedId} />;
  }
  return isMap ? <PhoneMap explore={explore} selected={selected} onSelect={setSelectedId} /> : <PhoneList explore={explore} />;
}

type Explore = ReturnType<typeof useExplore>;
type SplitProps = { explore: Explore; selected: ItemView | null; onSelect: (id: string | null) => void };

// ---- Phone -------------------------------------------------------------------------------------

function PhoneList({ explore }: { explore: Explore }) {
  const theme = useTheme();
  const c = useCopy();
  const insets = useSafeAreaInsets();
  const { language } = useLocalization();
  const nowMs = useNow();
  const { width } = useLayout();
  const { feed } = explore;
  const isLoading = feed.status === 'loading';
  // On a tablet a card as low as on a phone would show a thin strip of its picture.
  const stretch = Math.max(1, width / 560);

  return (
    <View style={[styles.fill, { backgroundColor: theme.ground }]}>
      <StatusStyle />
      <View style={[styles.header, { borderBottomColor: theme.line, paddingTop: insets.top + 10 }]}>
        <View style={styles.inset}>
          <SearchBox explore={explore} />
        </View>
        <Filters explore={explore} height={40} />
      </View>
      <FlatList
        data={isLoading ? [] : feed.items}
        keyExtractor={idOf}
        initialNumToRender={5}
        windowSize={7}
        {...WITH_KEYBOARD}
        contentContainerStyle={styles.list}
        onRefresh={feed.retry}
        refreshing={false}
        ListHeaderComponent={
          <View style={styles.listHead}>
            <ResultsLine explore={explore} />
            <Messages explore={explore} nowMs={nowMs} />
          </View>
        }
        ListEmptyComponent={
          isLoading ? (
            <View style={[styles.inset, styles.bones]}>
              <CardBone height={232} />
              <RowBones label={c('common.loading')} />
            </View>
          ) : (
            <Nothing explore={explore} />
          )
        }
        ListFooterComponent={<End explore={explore} />}
        renderItem={({ item, index }) => (
          <View style={styles.inset}>
            {item.kind === 'place' ? (
              <PlaceCard item={item} origin={feed.origin} height={Math.round(232 * stretch)} size={19} corner={24} showsBody style={styles.result} />
            ) : item.kind === 'event' ? (
              <EventFeature item={item} nowMs={nowMs} height={Math.round(150 * stretch * stretch)} style={styles.result} />
            ) : (
              <UpdateRow item={item} nowMs={nowMs} isLast={feed.items[index + 1]?.kind !== 'update'} />
            )}
          </View>
        )}
      />
      {feed.items.length > 0 ? (
        <View pointerEvents="box-none" style={styles.switchPlace}>
          <ViewSwitch label={c('explore.map')} icon="map" onPress={() => explore.chooseView('map')} accessibilityLabel={`${c('explore.map')}, ${sayCount('results', feed.items.length, language)}`} />
        </View>
      ) : null}
    </View>
  );
}

function PhoneMap({ explore, selected, onSelect }: SplitProps) {
  const theme = useTheme();
  const c = useCopy();
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.fill, { backgroundColor: theme.water }]}>
      <StatusStyle />
      <MapPart explore={explore} selected={selected} onSelect={onSelect} padding={{ top: insets.top + 130, bottom: 256, side: 44 }}>
        {(searchHere, locate) => (
          <>
            <View pointerEvents="box-none" style={[styles.mapTop, { top: insets.top + 10 }]}>
              <SearchBox explore={explore} isFloating />
              {searchHere}
            </View>
            <View pointerEvents="box-none" style={styles.mapBottom}>
              <View pointerEvents="box-none" style={styles.mapButtons}>
                <ViewSwitch label={c('explore.list')} icon="list" onPress={() => explore.chooseView('list')} />
                {locate}
              </View>
              {selected ? <MapCard item={selected} explore={explore} /> : null}
            </View>
          </>
        )}
      </MapPart>
    </View>
  );
}

/** What the chosen pin is. */
function MapCard({ item, explore }: { item: ItemView; explore: Explore }) {
  const theme = useTheme();
  const { language } = useLocalization();
  const c = useCopy();
  const navigation = useNavigation<RootNavigation>();
  const id = idOf(item);
  const isArabic = language === 'ar';
  const title = getItemTitle(item, language);
  const other = isArabic ? item.title : item.titleAr;

  return (
    <View>
      <Press to={itemPath(item.kind, item.itemId)} onPress={() => openItem(navigation, id)} style={[styles.mapCard, floating(theme), { backgroundColor: theme.ground }]}>
        <Scene id={item.itemId} categoryId={item.categoryId} imageUrl={item.imageUrl} style={styles.mapPicture} />
        <View style={styles.mapWords}>
          <T kind="name" size={18} dir="name" numberOfLines={2} style={styles.besideButton}>
            {title}
          </T>
          {other && other !== title ? (
            <T kind="name" size={16} tone="ink3" dir={isArabic ? 'ltr' : 'rtl'} align={isArabic ? 'end' : 'end'} numberOfLines={1}>
              {other}
            </T>
          ) : null}
          <T tone="ink2">{joinWords([c(`category.${item.categoryId}`), item.kind === 'place' ? getArea(item, language) : getItemPlace(item, language)], language)}</T>
          <T kind="caption" tone="ink3" style={styles.last}>
            {formatDistance(item.point, explore.feed.origin, language)}
          </T>
        </View>
      </Press>
      <SaveButton itemId={id} name={title} look="shell" style={styles.mapSave} />
    </View>
  );
}

// ---- Wide --------------------------------------------------------------------------------------

function Wide({ explore, selected, onSelect }: SplitProps) {
  const theme = useTheme();
  const c = useCopy();
  const { language } = useLocalization();
  const { width } = useLayout();
  const nowMs = useNow();
  const { feed } = explore;
  const isLoading = feed.status === 'loading';

  return (
    <View style={[styles.split, { backgroundColor: theme.ground }]}>
      <ScrollView style={{ flexGrow: 0, flexShrink: 0, width: Math.min(640, width * 0.46) }} contentContainerStyle={styles.panel} keyboardShouldPersistTaps="handled">
        <T kind="page" heading={1} style={styles.hidden}>
          {c('nav.explore')}
        </T>
        <SearchBox explore={explore} />
        <Filters explore={explore} height={44} />
        <T kind="heading" size={22} heading={2} accessibilityLiveRegion="polite" style={styles.count}>
          {isLoading ? c('common.loading') : sayCount('results', feed.items.length, language)}
        </T>
        <Messages explore={explore} nowMs={nowMs} />
        {isLoading ? <RowBones count={4} label={c('common.loading')} /> : null}
        {!isLoading && feed.items.length === 0 ? <Nothing explore={explore} /> : null}
        <View style={styles.rows}>
          {feed.items.map((item, index) =>
            item.kind === 'update' ? (
              <View key={idOf(item)} style={styles.rowInset}>
                <UpdateRow item={item} nowMs={nowMs} isLast={feed.items[index + 1]?.kind !== 'update'} />
              </View>
            ) : (
              <WideRow key={idOf(item)} item={item} origin={feed.origin} isSelected={item === selected} onHover={() => onSelect(idOf(item))} />
            )
          )}
        </View>
        <End explore={explore} />
      </ScrollView>
      <View style={[styles.fill, { backgroundColor: theme.water }]}>
        <MapPart explore={explore} selected={selected} onSelect={onSelect} padding={{ top: 100, bottom: 60, side: 70 }} hasZoom>
          {(searchHere, controls) => (
            <>
              <View pointerEvents="box-none" style={styles.wideTop}>
                {searchHere}
              </View>
              <View pointerEvents="box-none" style={styles.wideControls}>
                {controls}
              </View>
            </>
          )}
        </MapPart>
      </View>
    </View>
  );
}

// ---- Parts of both -----------------------------------------------------------------------------

type MapPartProps = SplitProps & {
  padding: { top: number; bottom: number; side: number };
  hasZoom?: boolean;
  children: (searchHere: React.ReactNode, controls: React.ReactNode) => React.ReactNode;
};

function MapPart({ explore, selected, onSelect, padding, hasZoom = false, children }: MapPartProps) {
  const theme = useTheme();
  const c = useCopy();
  const { language } = useLocalization();
  const isFocused = useIsFocused();
  const nowMs = useNow(5 * 60_000);
  const map = React.useRef<ResultsMapHandle>(null);
  const [moved, setMoved] = React.useState<Bounds | null>(null);
  const { feed } = explore;
  const pins = React.useMemo(() => toPins(feed.items, nowMs, language), [feed.items, language, nowMs]);

  // Only a tap moves the map there. A position that loads by itself must not pull it away.
  const wantsOrigin = React.useRef(false);
  const locate = async () => {
    if (feed.origin) {
      map.current?.goTo(feed.origin);
      return;
    }
    wantsOrigin.current = (await explore.locate()) === 'on';
  };
  React.useEffect(() => {
    if (feed.origin && wantsOrigin.current) {
      wantsOrigin.current = false;
      map.current?.goTo(feed.origin);
    }
  });

  return (
    <>
      <View style={StyleSheet.absoluteFill} pointerEvents={isFocused ? 'auto' : 'none'}>
        <ResultsMap
          ref={map}
          pins={pins}
          selectedId={selected ? idOf(selected) : null}
          onSelect={onSelect}
          origin={feed.origin}
          onMove={setMoved}
          isFollowing={explore.bounds === null}
          padding={padding}
        />
      </View>
      {children(
        moved ? (
          <Button
            label={c('explore.searchHere')}
            icon="search"
            tone="light"
            full={false}
            height={46}
            onPress={() => {
              explore.searchHere(moved);
              setMoved(null);
            }}
            style={styles.searchHere}
          />
        ) : null,
        <>
          <IconButton icon="locate" label={c('location.use')} look="float" tone="sea" size={48} disabled={explore.isLocating} onPress={() => void locate()} />
          {hasZoom ? (
            <View style={[styles.zoom, floating(theme), { backgroundColor: theme.float }]}>
              <IconButton icon="plus" label={c('map.zoomIn')} look="plain" size={48} onPress={() => map.current?.zoomBy(1)} />
              <IconButton icon="minus" label={c('map.zoomOut')} look="plain" size={48} onPress={() => map.current?.zoomBy(-1)} />
            </View>
          ) : null}
        </>
      )}
    </>
  );
}

function SearchBox({ explore, isFloating = false }: { explore: Explore; isFloating?: boolean }) {
  const theme = useTheme();
  const c = useCopy();
  const { isWide } = useLayout();
  const box = React.useRef<TextInput>(null);
  const [isFocused, setIsFocused] = React.useState(false);
  const { draft, keyboardOpened, setDraft, wantsKeyboard } = explore;
  const direction = useInputDirection(draft);

  React.useEffect(() => {
    if (wantsKeyboard) {
      box.current?.focus();
      keyboardOpened();
    }
  }, [keyboardOpened, wantsKeyboard]);

  return (
    <View
      style={[
        styles.search,
        isWide ? styles.searchWide : null,
        { backgroundColor: isFloating ? theme.float : theme.shell, borderColor: isFocused ? theme.sea : 'transparent' },
        isFloating ? floating(theme) : null,
      ]}
    >
      <Icon name="search" size={isWide ? 23 : 22} tone="ink3" weight={1.9} />
      <TextInput
        ref={box}
        accessibilityLabel={c('common.search')}
        autoCorrect={false}
        enterKeyHint="search"
        inputMode="search"
        onBlur={() => setIsFocused(false)}
        onChangeText={setDraft}
        onFocus={() => setIsFocused(true)}
        placeholder={c('home.searchExample')}
        placeholderTextColor={theme.ink3}
        returnKeyType="search"
        selectionColor={theme.accent}
        value={draft}
        {...INSIDE_BOX}
        {...direction.web}
        style={[styles.searchInput, FACES.text, { color: theme.ink }, direction.style]}
      />
      {draft ? <IconButton icon="close" label={c('explore.clear')} look="plain" tone="ink3" onPress={explore.clear} style={styles.clear} /> : null}
    </View>
  );
}

/** What was understood, each part ready to be taken away, then what else there is to choose. */
function Filters({ explore, height }: { explore: Explore; height: number }) {
  const c = useCopy();
  const { isWide } = useLayout();
  const [open, setOpen] = React.useState<'where' | 'sort' | null>(null);
  const { where } = explore;

  const chips = (
    <>
      {explore.understood.map((part) => (
        <Chip key={part.key} label={part.label} icon={part.icon} isOn end="remove" height={height} accessibilityLabel={c('explore.remove', { name: part.label })} onPress={part.remove} />
      ))}
      <Chip
        label={where.label}
        icon={where.icon}
        isOn={where.remove !== null}
        end={where.remove ? 'remove' : 'open'}
        height={height}
        accessibilityLabel={where.remove ? c('explore.remove', { name: where.label }) : `${c('explore.where')} ${where.label}`}
        onPress={where.remove ?? (() => setOpen('where'))}
      />
      {isWide ? <Chip label={c(`sort.${explore.sort}`)} icon="sort" end="open" height={height} accessibilityLabel={`${c('sort.title')}: ${c(`sort.${explore.sort}`)}`} onPress={() => setOpen('sort')} /> : null}
      {explore.understood.some((part) => part.key.startsWith('category'))
        ? null
        : CATEGORY_IDS.map((id) => <Chip key={id} label={c(`category.${id}`)} icon={id} height={height} onPress={() => explore.chooseCategory(id)} />)}
    </>
  );

  return (
    <>
      {isWide ? (
        <View accessibilityLabel={c('explore.understood')} style={styles.chipsWide}>
          {chips}
        </View>
      ) : (
        <Shelf accessibilityLabel={c('explore.understood')} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.chips}>
          {chips}
        </Shelf>
      )}
      <AreaSheet isOpen={open === 'where'} onClose={() => setOpen(null)} onChoose={explore.chooseArea} />
      <SortSheet isOpen={open === 'sort'} onClose={() => setOpen(null)} explore={explore} />
    </>
  );
}

function SortSheet({ isOpen, onClose, explore }: { isOpen: boolean; onClose: () => void; explore: Explore }) {
  const c = useCopy();
  const navigation = useNavigation<RootNavigation>();
  return (
    <Sheet title={c('sort.title')} isOpen={isOpen} onClose={onClose}>
      <RadioList<SortMode>
        label={c('sort.title')}
        options={SORTS.map((id) => ({ id, label: c(`sort.${id}`) }))}
        value={explore.sort}
        onChange={(mode) => {
          onClose();
          void explore.chooseSort(mode);
        }}
      />
      <TextButton
        label={c('sort.how')}
        icon="info"
        tone="sea"
        accessibilityRole="link"
        to={PATHS.howItWorks}
        onPress={() => {
          onClose();
          navigation.navigate('HowItWorks');
        }}
        style={styles.why}
      />
    </Sheet>
  );
}

function ResultsLine({ explore }: { explore: Explore }) {
  const c = useCopy();
  const { language } = useLocalization();
  const [isSorting, setIsSorting] = React.useState(false);
  const { feed } = explore;
  return (
    <View style={[styles.inset, styles.resultsLine]}>
      <T kind="heading" size={20} heading={1} accessibilityLiveRegion="polite" style={styles.resultsCount}>
        {feed.status === 'loading' ? c('common.loading') : sayCount('results', feed.items.length, language)}
      </T>
      {feed.status === 'loading' || feed.items.length > 1 ? (
        <Press accessibilityLabel={`${c('sort.title')}: ${c(`sort.${explore.sort}`)}`} onPress={() => setIsSorting(true)} style={styles.sort}>
          <Icon name="sort" size={20} tone="ink3" />
          <T kind="label">{c(`sort.${explore.sort}`)}</T>
          <Icon name="down" size={16} tone="ink3" />
        </Press>
      ) : null}
      <SortSheet isOpen={isSorting} onClose={() => setIsSorting(false)} explore={explore} />
    </View>
  );
}

/** The connection, the position and the summary: whatever needs saying before the results. */
function Messages({ explore, nowMs }: { explore: Explore; nowMs: number }) {
  const c = useCopy();
  const { language } = useLocalization();
  const { isWide } = useLayout();
  const flags = useFlags();
  const { feed } = explore;
  const issue =
    feed.staleSince !== null
      ? c('feed.offline', { time: formatMoment(feed.staleSince, nowMs, language) })
      : feed.status === 'offline'
        ? feed.items.length > 0
          ? c('feed.offlineNow')
          : `${c('feed.unreachable')}. ${c('feed.unreachableHint')}`
        : null;
  const hasSummary = flags.summaries && isAreaId(feed.parsed.areaId) && feed.items.length > 0;
  const instead = describeInstead(feed.instead, language);

  if (!issue && !instead && !explore.needsLocation && !hasSummary) {
    return null;
  }
  return (
    <View style={[styles.messages, isWide ? null : styles.inset]}>
      {issue ? (
        <Notice tone="time" icon="offline">
          {issue}
        </Notice>
      ) : null}
      {feed.status === 'offline' ? <TextButton label={c('common.tryAgain')} onPress={feed.retry} /> : null}
      {instead ? (
        <Notice tone="place" icon="search">
          {instead}
        </Notice>
      ) : null}
      {explore.needsLocation ? <Button label={c('location.use')} icon="locate" tone="quiet" height={48} loading={explore.isLocating} onPress={() => void explore.locate()} /> : null}
      {hasSummary && feed.parsed.areaId ? <AreaSummary key={feed.parsed.areaId} areaId={feed.parsed.areaId} categoryId={feed.parsed.categories[0] ?? null} /> : null}
    </View>
  );
}

/** What was looked for in place of what was typed, and why. Null when nothing had to be changed. */
function describeInstead(second: Explore['feed']['instead'], language: AppLanguage): string | null {
  if (!second) {
    return null;
  }
  const changes = second.instead.map(({ typed, word, categoryId }) =>
    word !== undefined
      ? say('instead.word', language, { typed, word })
      : categoryId !== undefined
        ? say('instead.kind', language, { typed, kind: say(`category.${categoryId}`, language) })
        : say('instead.without', language, { typed })
  );
  const beyond =
    second.beyond === NEAR_ME
      ? [say('instead.beyondMe', language)]
      : second.beyond !== null
        ? [say('instead.beyond', language, { place: getAreaName(second.beyond)[language] })]
        : [];
  const later = second.later ? [say(`instead.later.${second.later}`, language)] : [];
  const sentences = [...changes, ...beyond, ...later];
  return sentences.length > 0 ? sentences.join(' ') : null;
}

function Nothing({ explore }: { explore: Explore }) {
  const c = useCopy();
  if (explore.feed.status === 'offline') {
    return null;
  }
  if (!explore.isNarrowed) {
    return <NothingYet />;
  }
  return (
    <Centre picture={<EmptyShell />} title={c('explore.none')} body={c('explore.noneHint')} heading={2}>
      <Button label={c('explore.startOver')} onPress={explore.startOver} />
      <TellUs />
    </Centre>
  );
}

/** After the last result: that there is more, or a way to say that something is not here. */
function End({ explore }: { explore: Explore }) {
  const c = useCopy();
  const { feed } = explore;
  if (feed.items.length === 0) {
    return null;
  }
  return (
    <View style={styles.end}>
      {feed.isTruncated ? (
        <T tone="ink3" align="center">
          {c('feed.truncated')}
        </T>
      ) : (
        <TellUs />
      )}
    </View>
  );
}

function TellUs() {
  const c = useCopy();
  const { language } = useLocalization();
  return (
    <TextButton
      label={c('explore.missing')}
      icon="mail"
      tone="sea"
      accessibilityRole="link"
      onPress={() => writeToUs(language, c('explore.missingSubject'))}
      style={styles.tellUs}
    />
  );
}

function ViewSwitch({ label, icon, onPress, accessibilityLabel }: { label: string; icon: 'map' | 'list'; onPress: () => void; accessibilityLabel?: string }) {
  const theme = useTheme();
  return (
    <Press accessibilityLabel={accessibilityLabel ?? label} onPress={onPress} style={[styles.switch, floating(theme), { backgroundColor: theme.ink }]}>
      <Icon name={icon} size={21} tone="ground" />
      <T kind="strong" tone="ground">
        {label}
      </T>
    </Press>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  inset: { paddingHorizontal: 20 },
  header: { borderBottomWidth: 1, gap: 12, paddingBottom: 14 },
  chips: { gap: 8, paddingHorizontal: 20 },
  chipsWide: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  list: { flexGrow: 1, paddingBottom: 96 },
  listHead: { gap: 4, paddingBottom: 14 },
  bones: { gap: 20 },
  result: { marginBottom: 24, marginTop: 4 },
  // As high with one result, which needs no sorting, as with many. In two rows for people who read with large letters.
  resultsLine: { alignItems: 'center', columnGap: 12, flexDirection: 'row', flexWrap: 'wrap', minHeight: TOUCH + 12, paddingTop: 12 },
  resultsCount: { flexGrow: 1 },
  sort: { alignItems: 'center', flexDirection: 'row', gap: 6, minHeight: 44 },
  why: { alignSelf: 'flex-start' },
  messages: { gap: 10 },
  end: { alignItems: 'center', paddingHorizontal: 32, paddingVertical: 12 },
  tellUs: { alignSelf: 'center' },
  switchPlace: { alignItems: 'center', bottom: 16, end: 0, position: 'absolute', start: 0 },
  switch: { alignItems: 'center', borderColor: EDGE, borderRadius: 24, borderWidth: 1, flexDirection: 'row', gap: 9, minHeight: 48, paddingHorizontal: 20 },
  search: { alignItems: 'center', borderRadius: 27, borderWidth: 2, flexDirection: 'row', gap: 10, height: 54, paddingHorizontal: 14 },
  searchWide: { borderRadius: 29, gap: 12, height: 58, paddingHorizontal: 18 },
  searchInput: { flex: 1, fontSize: 16, height: '100%', minWidth: 0, padding: 0 },
  clear: { marginEnd: -8 },
  searchHere: { alignSelf: 'center' },
  mapTop: { end: 16, gap: 10, position: 'absolute', start: 16 },
  // Above the line that credits the map data. Its licence asks that people can read it.
  mapBottom: { bottom: 44, end: 16, gap: 12, position: 'absolute', start: 16 },
  mapButtons: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' },
  mapCard: { borderRadius: 26, flexDirection: 'row', gap: 14, padding: 12 },
  mapPicture: { borderRadius: 16, height: 116, width: 108 },
  mapWords: { flex: 1, gap: 2, minWidth: 0, paddingVertical: 2 },
  besideButton: { paddingEnd: 44 },
  mapSave: { end: 10, position: 'absolute', top: 10 },
  last: { marginTop: 'auto' },
  split: { flex: 1, flexDirection: 'row' },
  panel: { paddingBottom: 40, paddingHorizontal: 24, paddingTop: 22, rowGap: 14 },
  hidden: { height: 1, opacity: 0, overflow: 'hidden', position: 'absolute', width: 1 },
  count: { marginTop: 10 },
  rows: { gap: 4, marginHorizontal: -14 },
  rowInset: { paddingHorizontal: 14 },
  wideTop: { alignItems: 'center', end: 0, position: 'absolute', start: 0, top: 20 },
  wideControls: { bottom: 24, end: 20, gap: 10, position: 'absolute' },
  zoom: { borderRadius: 24 },
});
