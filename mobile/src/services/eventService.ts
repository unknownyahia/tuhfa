import { collection, limit, onSnapshot, orderBy, query, where, type Timestamp } from 'firebase/firestore';

import { db } from '../firebase/firebase';
import { callApi } from '../repositories/apiClient';
import type { ApiRequest } from '../shared';

export async function saveEvent(request: ApiRequest<'saveEvent'>) {
  return callApi('saveEvent', request);
}

export async function cancelEvent(eventId: string) {
  return callApi('cancelEvent', { eventId });
}

/** The organizer's own copy, with what the form needs to change it. */
export type OrganizerEvent = {
  id: string;
  version: number;
  title: string;
  titleAr: string;
  description: string;
  descriptionAr: string;
  linkUrl: string;
  placeId: string | null;
  placeName: { en: string; ar: string } | null;
  areaId: string;
  startsAt: number;
  endsAt: number;
  eventStatus: 'scheduled' | 'cancelled';
  isPromoted: boolean;
  imageUrl: string | null;
  imageRatio: number | null;
};

/** An organization's own events, latest end first. */
export function observeOrganizerEvents(
  organizationId: string,
  onEvents: (events: OrganizerEvent[]) => void,
  onError?: (error: Error) => void
) {
  return onSnapshot(
    query(
      collection(db, 'events'),
      where('organizationId', '==', organizationId),
      orderBy('endsAt', 'desc'),
      limit(50)
    ),
    (snapshot) =>
      onEvents(
        snapshot.docs.map((entry) => {
          const data = entry.data();
          return {
            id: entry.id,
            version: data.version as number,
            title: data.title as string,
            titleAr: (data.titleAr as string | null) ?? '',
            description: data.description as string,
            descriptionAr: (data.descriptionAr as string | null) ?? '',
            linkUrl: (data.linkUrl as string | null) ?? '',
            placeId: (data.placeId as string | null) ?? null,
            placeName: (data.placeName as OrganizerEvent['placeName']) ?? null,
            areaId: data.areaId as string,
            startsAt: (data.startsAt as Timestamp).toMillis(),
            endsAt: (data.endsAt as Timestamp).toMillis(),
            eventStatus: data.eventStatus as OrganizerEvent['eventStatus'],
            isPromoted: data.isPromoted === true,
            imageUrl: (data.imageUrl as string | null) ?? null,
            imageRatio: (data.imageRatio as number | null) ?? null,
          };
        })
      ),
    onError
  );
}
