import React from 'react';

import { useAuth } from '../../context/AuthContext';
import { useLocalization } from '../../context/LocalizationContext';
import { say } from '../../i18n/copy';
import { createRequestId } from '../../repositories/apiClient';
import { saveEvent, type OrganizerEvent } from '../../services/eventService';
import { defaultEventWindow, getAreaName, msToWallTime, wallTimeToMs } from '../../shared';
import { getFailureMessage } from '../../utils/failureMessage';
import { usePhoto } from '../compose/usePhoto';
import { usePlaceField, type PlaceChoice } from '../compose/usePlaceField';

const DAY = 24 * 60 * 60_000;

export type EventForm = {
  requestId: string;
  /** Set while an existing event is being changed. */
  editing: { id: string; version: number; photo: { uri: string; ratio: number | null } | null } | null;
  titleEn: string;
  titleAr: string;
  wordsEn: string;
  wordsAr: string;
  place: PlaceChoice;
  /** Qatar time, like everything else about an event. */
  startDay: string;
  startTime: string;
  /** Null while it is on one day. An end before the start then means after midnight. */
  endDay: string | null;
  endTime: string;
  linkUrl: string;
  /** Shown higher and marked as sponsored. Takes one of the plan's slots. */
  isPromoted: boolean;
};

function newForm(): EventForm {
  const { startsAt, endsAt } = defaultEventWindow(Date.now());
  const [start, end] = [msToWallTime(startsAt), msToWallTime(endsAt)];
  return {
    requestId: createRequestId(),
    editing: null,
    titleEn: '',
    titleAr: '',
    wordsEn: '',
    wordsAr: '',
    place: { text: '', areaId: null, placeId: null },
    startDay: start.date,
    startTime: start.time,
    endDay: null,
    endTime: end.time,
    linkUrl: '',
    isPromoted: true,
  };
}

export function getEventTimes(form: Pick<EventForm, 'startDay' | 'startTime' | 'endDay' | 'endTime'>): { startsAt: number; endsAt: number } | null {
  const startsAt = wallTimeToMs({ date: form.startDay, time: form.startTime });
  const end = wallTimeToMs({ date: form.endDay ?? form.startDay, time: form.endTime });
  if (startsAt === null || end === null) {
    return null;
  }
  const endsAt = form.endDay === null && end <= startsAt ? end + DAY : end;
  return endsAt > startsAt ? { startsAt, endsAt } : null;
}

/** One language is enough. With both, each reader gets their own. */
function pickWords(english: string, arabic: string) {
  const [en, ar] = [english.trim(), arabic.trim()];
  return en ? { main: en, arabic: ar || undefined } : { main: ar, arabic: undefined };
}

export function useEventForm() {
  const { refreshAccount } = useAuth();
  const { language } = useLocalization();
  const [form, setForm] = React.useState(newForm);
  const [error, setError] = React.useState<string | null>(null);
  const [isBusy, setIsBusy] = React.useState(false);
  const photo = usePhoto(form.editing?.photo ?? null);

  const change = React.useCallback((part: Partial<EventForm>) => {
    setError(null);
    setForm((current) => ({ ...current, ...part }));
  }, []);
  const changePlace = React.useCallback((place: PlaceChoice) => change({ place }), [change]);
  const place = usePlaceField(form.place, changePlace);

  const edit = (event: OrganizerEvent) => {
    const [start, end] = [msToWallTime(event.startsAt), msToWallTime(event.endsAt)];
    const isOneDay = event.endsAt - event.startsAt < DAY;
    // An event in Arabic only keeps its words in the main field.
    const isArabicOnly = !event.titleAr && /[\u0600-\u06FF]/.test(event.title);
    const area = getAreaName(event.areaId)[language];
    setError(null);
    photo.startOver();
    setForm({
      requestId: createRequestId(),
      editing: { id: event.id, version: event.version, photo: event.imageUrl ? { uri: event.imageUrl, ratio: event.imageRatio } : null },
      titleEn: isArabicOnly ? '' : event.title,
      titleAr: isArabicOnly ? event.title : event.titleAr,
      wordsEn: isArabicOnly ? '' : event.description,
      wordsAr: isArabicOnly ? event.description : event.descriptionAr,
      place: { text: event.placeName ? event.placeName[language] || event.placeName.en : area, areaId: event.areaId, placeId: event.placeId },
      startDay: start.date,
      startTime: start.time,
      endDay: isOneDay ? null : end.date,
      endTime: end.time,
      linkUrl: event.linkUrl,
      isPromoted: event.isPromoted,
    });
  };

  const startOver = () => {
    photo.startOver();
    setForm(newForm());
  };

  /** True when it went out. */
  const publish = async (isPromoted: boolean): Promise<boolean> => {
    const title = pickWords(form.titleEn, form.titleAr);
    const words = pickWords(form.wordsEn, form.wordsAr);
    const times = getEventTimes(form);
    const isSameLanguage = Boolean(form.titleEn.trim()) === Boolean(form.wordsEn.trim());
    const problem = !title.main || !words.main || !isSameLanguage ? say('organizer.needsWords', language) : !times ? say('organizer.badTimes', language) : !place.location ? place.message : null;
    if (problem || !times || !place.location) {
      setError(problem);
      return false;
    }

    setIsBusy(true);
    setError(null);
    try {
      const photoId = await photo.send({ kind: 'event', ...(form.editing ? { eventId: form.editing.id } : { requestId: form.requestId }) });
      await saveEvent({
        requestId: form.requestId,
        ...(form.editing ? { eventId: form.editing.id, version: form.editing.version } : {}),
        title: title.main,
        titleAr: title.arabic,
        description: words.main,
        descriptionAr: words.arabic,
        categoryId: 'events',
        location: place.location,
        startsAt: new Date(times.startsAt).toISOString(),
        endsAt: new Date(times.endsAt).toISOString(),
        linkUrl: form.linkUrl.trim() || undefined,
        promoted: isPromoted,
        photoId,
      });
      startOver();
      await refreshAccount();
      return true;
    } catch (caught) {
      setError(getFailureMessage(caught, language));
      return false;
    } finally {
      setIsBusy(false);
    }
  };

  return { form, change, place, photo, error, isBusy, edit, publish, startOver };
}
