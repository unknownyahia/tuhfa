import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';

import { useAuth } from '../../context/AuthContext';
import { useLocalization } from '../../context/LocalizationContext';
import { FAILURE_COPY, fill, useCopy } from '../../i18n/copy';
import { itemPath } from '../../navigation/linking';
import type { RootNavigation } from '../../navigation/types';
import { cancelEvent, observeOrganizerEvents, type OrganizerEvent } from '../../services/eventService';
import { describeEventTime, getDayTile, LIMITS } from '../../shared';
import { Button, IconButton } from '../../ui/Button';
import { Toggle } from '../../ui/Choice';
import { Field } from '../../ui/Field';
import { ShutShell } from '../../ui/Mark';
import { confirm, toast } from '../../ui/messages';
import { Notice } from '../../ui/Notice';
import { Page } from '../../ui/Page';
import { Press } from '../../ui/Press';
import { Row } from '../../ui/Row';
import { SectionTitle } from '../../ui/SectionTitle';
import { Centre } from '../../ui/States';
import { useTheme } from '../../ui/theme';
import { T } from '../../ui/T';
import { getFailureMessage } from '../../utils/failureMessage';
import { useNow } from '../../utils/useNow';
import { PhotoField } from '../compose/PhotoField';
import { PlacePicker, PlacePromise } from '../compose/PlacePicker';
import { DayTile } from '../discovery/cards';
import { joinWords } from '../discovery/itemText';
import { useEventForm } from './useEventForm';
import { WhenPicker } from './WhenPicker';

/** An organization's events: what is coming, how many more there may be, and a form for the next one. */
export function OrganizerScreen() {
  const c = useCopy();
  const { account, refreshAccount } = useAuth();
  const { language } = useLocalization();
  const nowMs = useNow();
  const eventForm = useEventForm();
  const organization = account?.organization ?? null;
  const organizationId = organization?.organizationId;
  const [events, setEvents] = React.useState<OrganizerEvent[]>([]);
  const [busyId, setBusyId] = React.useState<string | null>(null);

  React.useEffect(() => (organizationId ? observeOrganizerEvents(organizationId, setEvents, () => undefined) : undefined), [organizationId]);

  if (!organization) {
    return (
      <Page title={c('organizer.yourEvents')}>
        <Centre picture={<ShutShell />} title={fill(FAILURE_COPY.not_allowed[language], language)} heading={2} />
      </Page>
    );
  }

  const upcoming = events.filter((event) => event.endsAt > nowMs).sort((a, b) => a.startsAt - b.startsAt);
  const { editing, isPromoted } = eventForm.form;
  const hasSlot = organization.slotLimit > organization.slotsUsed || (editing !== null && events.some((event) => event.id === editing.id && event.isPromoted));
  // Organizers we checked may also publish without promoting. Everyone else needs a free slot.
  const canPublish = organization.verified || hasSlot;
  const promotes = hasSlot && (isPromoted || !organization.verified);

  const cancel = async (event: OrganizerEvent) => {
    const isSure = await confirm({
      title: c('organizer.cancelTitle', { title: event.title }),
      body: c('organizer.cancelBody'),
      confirm: c('organizer.cancel'),
      cancel: c('organizer.keep'),
    });
    if (!isSure) {
      return;
    }
    setBusyId(event.id);
    try {
      await cancelEvent(event.id);
      await refreshAccount();
      toast(c('event.cancelled'));
    } catch (error) {
      toast(getFailureMessage(error, language), 'bad');
    } finally {
      setBusyId(null);
    }
  };

  const publish = async () => {
    if (await eventForm.publish(promotes)) {
      toast(c('organizer.published'));
    }
  };

  return (
    <Page title={organization.name} footer={canPublish ? <Button label={c(editing ? 'common.save' : 'organizer.publish')} loading={eventForm.isBusy} onPress={() => void publish()} /> : null}>
      <Slots used={organization.slotsUsed} limit={organization.slotLimit} />
      <View style={styles.section}>
        <SectionTitle>{c('organizer.yourEvents')}</SectionTitle>
        {upcoming.length === 0 ? (
          <T tone="ink2" style={styles.none}>
            {c('organizer.noEvents')}
          </T>
        ) : null}
        {upcoming.map((event, index) => (
          <OwnEvent
            key={event.id}
            event={event}
            nowMs={nowMs}
            isLast={index === upcoming.length - 1}
            isBusy={busyId === event.id}
            onEdit={() => eventForm.edit(event)}
            onCancel={() => void cancel(event)}
          />
        ))}
      </View>
      {canPublish ? (
        <EventFields eventForm={eventForm} promotes={promotes} canChoose={hasSlot && organization.verified} />
      ) : (
        <View style={styles.section}>
          <Notice tone="time">{fill(FAILURE_COPY[organization.slotLimit === 0 ? 'plan_inactive' : 'no_event_slots'][language], language)}</Notice>
        </View>
      )}
    </Page>
  );
}

/** A pearl for each promoted event the plan allows. Filled ones are in use. */
function Slots({ used, limit }: { used: number; limit: number }) {
  const theme = useTheme();
  const c = useCopy();
  return (
    <View accessible accessibilityLabel={c('organizer.slots', { used, limit })} style={[styles.slots, { backgroundColor: theme.karakSoft }]}>
      <View style={styles.pearls}>
        {Array.from({ length: limit }, (_, index) => (
          <View key={index} style={[styles.pearl, { borderColor: theme.karak }, index < used ? { backgroundColor: theme.karak } : null]} />
        ))}
      </View>
      <T kind="label" size={16}>
        {c('organizer.slots', { used, limit })}
      </T>
    </View>
  );
}

type OwnEventProps = { event: OrganizerEvent; nowMs: number; isLast: boolean; isBusy: boolean; onEdit: () => void; onCancel: () => void };

function OwnEvent({ event, nowMs, isLast, isBusy, onEdit, onCancel }: OwnEventProps) {
  const theme = useTheme();
  const c = useCopy();
  const { language } = useLocalization();
  const navigation = useNavigation<RootNavigation>();
  const tile = getDayTile(event.startsAt, language);
  const when = describeEventTime(event, nowMs, language);
  const title = (language === 'ar' && event.titleAr) || event.title;
  const isOff = event.eventStatus === 'cancelled';

  return (
    <View style={[styles.event, isLast ? null : { borderBottomColor: theme.line, borderBottomWidth: 1 }]}>
      <Press to={itemPath('event', event.id)} onPress={() => navigation.navigate('Event', { id: event.id })} style={[styles.eventLink, isOff ? styles.off : null]}>
        <DayTile weekday={tile.weekday} day={tile.day} />
        <View style={styles.grow}>
          <T kind="name" dir="name">
            {title}
          </T>
          <T kind="caption" tone={isOff ? 'danger' : 'ink3'}>
            {isOff ? c('event.cancelled') : joinWords([when.day, when.time], language)}
          </T>
        </View>
      </Press>
      {isOff ? null : (
        <>
          <IconButton icon="edit" label={`${c('organizer.edit')}: ${title}`} look="plain" tone="ink3" disabled={isBusy} onPress={onEdit} />
          <IconButton icon="close" label={`${c('organizer.cancel')}: ${title}`} look="plain" tone="ink3" disabled={isBusy} onPress={onCancel} />
        </>
      )}
    </View>
  );
}

function EventFields({ eventForm, promotes, canChoose }: { eventForm: ReturnType<typeof useEventForm>; promotes: boolean; canChoose: boolean }) {
  const c = useCopy();
  const { language } = useLocalization();
  const { form, change, place, photo, error, isBusy, startOver } = eventForm;
  const english = (
    <React.Fragment key="en">
      <Field label={c('organizer.titleEn')} value={form.titleEn} onChangeText={(titleEn) => change({ titleEn })} maxLength={LIMITS.title} dir="ltr" />
      <Field label={c('organizer.wordsEn')} value={form.wordsEn} onChangeText={(wordsEn) => change({ wordsEn })} maxLength={LIMITS.eventDescription} dir="ltr" multiline />
    </React.Fragment>
  );
  const arabic = (
    <React.Fragment key="ar">
      <Field label={c('organizer.titleAr')} value={form.titleAr} onChangeText={(titleAr) => change({ titleAr })} maxLength={LIMITS.title} dir="rtl" />
      <Field label={c('organizer.wordsAr')} value={form.wordsAr} onChangeText={(wordsAr) => change({ wordsAr })} maxLength={LIMITS.eventDescription} dir="rtl" multiline />
    </React.Fragment>
  );

  return (
    <View style={[styles.section, styles.form]}>
      <SectionTitle action={form.editing ? c('common.cancel') : undefined} onAction={startOver}>
        {c(form.editing ? 'organizer.edit' : 'organizer.new')}
      </SectionTitle>
      {language === 'ar' ? [arabic, english] : [english, arabic]}
      <T kind="caption" tone="ink3">
        {c('organizer.oneLanguage')}
      </T>
      <PhotoField photo={photo} disabled={isBusy} />
      <WhenPicker value={form} onChange={change} />
      <PlacePicker place={place} label={c('organizer.where')} />
      {place.location ? <PlacePromise message={place.message} /> : null}
      <Field label={c('organizer.link')} icon="globe" dir="ltr" value={form.linkUrl} onChangeText={(linkUrl) => change({ linkUrl })} maxLength={LIMITS.url} placeholder="https://" autoCapitalize="none" autoCorrect={false} inputMode="url" />
      <Row
        label={c('organizer.promote')}
        hint={c('organizer.promoteHint')}
        isLast
        end={<Toggle label={c('organizer.promote')} value={promotes} disabled={!canChoose} onChange={(isPromoted) => change({ isPromoted })} />}
      />
      {error ? <Notice tone="bad">{error}</Notice> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { paddingTop: 28 },
  none: { paddingTop: 8 },
  slots: { borderRadius: 24, gap: 12, paddingHorizontal: 20, paddingVertical: 18 },
  pearls: { flexDirection: 'row', gap: 10 },
  pearl: { borderRadius: 11, borderWidth: 2.5, height: 22, width: 22 },
  event: { alignItems: 'center', flexDirection: 'row', paddingVertical: 10 },
  eventLink: { alignItems: 'center', flex: 1, flexDirection: 'row', gap: 14, minHeight: 60 },
  off: { opacity: 0.7 },
  grow: { flex: 1, minWidth: 0 },
  form: { gap: 18 },
});
